import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { checkBookingConflict } from '@/utilities/availabilityManagement'

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const payload = await getPayload({ config: configPromise })

    // Convert booking data to order format for ecommerce plugin
    // First, ensure we have a customer
    let customerId = data.customer
    
    // If customer is a string ID, use it directly
    // Otherwise, we need to find/create customer
    if (typeof customerId !== 'string') {
      // Customer object provided, create or find customer
      try {
        const findCustomerResponse = await fetch(`${request.nextUrl.origin}/api/customers?where[email][equals]=${encodeURIComponent(data.customer.email)}`)
        if (findCustomerResponse.ok) {
          const findCustomerData = await findCustomerResponse.json()
          if (findCustomerData.docs && findCustomerData.docs.length > 0) {
            customerId = findCustomerData.docs[0].id
          } else {
            // Create customer
            const createCustomerResponse = await fetch(`${request.nextUrl.origin}/api/customers`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data.customer),
            })
            if (createCustomerResponse.ok) {
              const customerData = await createCustomerResponse.json()
              customerId = customerData.doc.id
            } else {
              throw new Error('Failed to create customer')
            }
          }
        }
      } catch (error) {
        console.error('Error with customer:', error)
        // Try to get customer from users collection (ecommerce plugin uses users as customers)
        const users = await payload.find({
          collection: 'users',
          where: {
            email: {
              equals: data.customer.email,
            },
          },
          limit: 1,
        })
        if (users.docs.length > 0) {
          customerId = users.docs[0].id.toString()
        } else {
          throw new Error('Customer not found and could not be created')
        }
      }
    }

    // Get the product/marquee
    const productId = data.marquee || data.productId
    const product = await payload.findByID({
      collection: 'products',
      id: productId,
    })

    // Check for booking conflicts before creating
    if (data.startDate && data.endDate) {
      const conflictCheck = await checkBookingConflict(
        payload,
        productId,
        data.startDate,
        data.endDate
      )

      if (conflictCheck.hasConflict) {
        return NextResponse.json(
          {
            error: 'Booking conflict',
            message: `These dates are already booked. The marquee is not available from ${new Date(data.startDate).toLocaleDateString()} to ${new Date(data.endDate).toLocaleDateString()}.`,
            conflictingBooking: conflictCheck.conflictingOrder?.bookingNumber || conflictCheck.conflictingOrder?.id,
          },
          { status: 409 }
        )
      }
    }

    // Create order in the format expected by ecommerce plugin
    const order = await payload.create({
      collection: 'orders',
      data: {
        customer: customerId,
        customerEmail: typeof data.customer === 'object' ? data.customer.email : undefined,
        items: [
          {
            product: data.marquee || data.productId,
            quantity: 1,
          },
        ],
        amount: data.pricing?.totalPrice || 0,
        currency: 'USD',
        status: 'pending',
        // Add booking-specific fields
        startDate: data.startDate,
        endDate: data.endDate,
        setupTime: data.setupTime,
        teardownTime: data.teardownTime,
        pricing: {
          dailyRate: data.pricing?.dailyRate || (product.pricePerDay as number) || 0,
          numberOfDays: data.pricing?.numberOfDays || 1,
          subtotal: data.pricing?.subtotal || (product.pricePerDay as number) || 0,
          discount: data.pricing?.discount || 0,
          totalPrice: data.pricing?.totalPrice || (product.pricePerDay as number) || 0,
        },
        paymentStatus: 'pending',
        specialRequirements: data.specialRequirements || '',
        eventDetails: {
          eventType: data.eventDetails?.eventType || '',
          guestCount: data.eventDetails?.guestCount || 0,
          location: data.eventDetails?.location || '',
        },
        adminNotes: data.adminNotes || '',
      },
    })

    return NextResponse.json({
      success: true,
      bookingId: order.id,
      bookingNumber: order.bookingNumber || order.id,
      orderId: order.id, // Also return as orderId for compatibility
    })
  } catch (error) {
    console.error('Error creating booking:', error)
    return NextResponse.json(
      { error: 'Failed to create booking', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const whereParam = searchParams.get('where')

    if (!whereParam) {
      return NextResponse.json({ error: 'No where clause provided' }, { status: 400 })
    }

    const where = JSON.parse(whereParam)
    const payload = await getPayload({ config: configPromise })

    // Handle single ID or multiple IDs
    let ids: string[] = []
    if (where.and && where.and[0] && where.and[0].id && where.and[0].id.in) {
      ids = where.and[0].id.in
    } else if (where.id && where.id.in) {
      ids = where.id.in
    } else if (where.id && typeof where.id === 'string') {
      ids = [where.id]
    }

    if (ids.length === 0) {
      return NextResponse.json({ error: 'No valid IDs found in where clause' }, { status: 400 })
    }

    // Delete orders
    const deletedOrders = await payload.delete({
      collection: 'orders',
      where: {
        id: {
          in: ids,
        },
      },
    })

    return NextResponse.json({
      success: true,
      deletedCount: deletedOrders.docs.length,
    })
  } catch (error) {
    console.error('Error deleting bookings:', error)
    return NextResponse.json({ error: 'Failed to delete bookings' }, { status: 500 })
  }
}

