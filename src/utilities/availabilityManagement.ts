import type { Payload } from 'payload'
import type { Order, Availability } from '@/payload-types'

/**
 * Check if a date range conflicts with existing confirmed bookings or manual availability blocks
 */
export async function checkBookingConflict(
  payload: Payload,
  productId: string,
  startDate: string,
  endDate: string,
  excludeOrderId?: string
): Promise<{ hasConflict: boolean; conflictingOrder?: Order; conflictingDates?: string[] }> {
  const start = new Date(startDate)
  start.setHours(0, 0, 0, 0)
  const end = new Date(endDate)
  end.setHours(23, 59, 59, 999)

  // Check availability records for manually blocked dates
  const dateRange = generateDateRange(startDate, endDate)
  const availabilityRecords = await payload.find({
    collection: 'availability',
    where: {
      and: [
        {
          product: {
            equals: productId,
          },
        },
        {
          date: {
            greater_than_equal: startDate,
            less_than_equal: endDate,
          },
        },
        {
          isAvailable: {
            equals: false,
          },
        },
      ],
    },
    limit: 1000,
  })

  // Check if any dates in range are manually blocked
  const blockedDates = availabilityRecords.docs
    .map((record) => record.date)
    .filter((date) => dateRange.includes(typeof date === 'string' ? date : date.toISOString().split('T')[0]))

  if (blockedDates.length > 0) {
    return {
      hasConflict: true,
      conflictingDates: blockedDates,
    }
  }

  // Find existing confirmed orders for this product
  // Note: We can't query paymentStatus directly (it's a custom field), so we query all orders
  // for this product and filter by status/paymentStatus in code
  const existingOrders = await payload.find({
    collection: 'orders',
    where: {
      and: [
        {
          items: {
            some: {
              product: {
                equals: productId,
              },
            },
          },
        },
        ...(excludeOrderId
          ? [
              {
                id: {
                  not_equals: excludeOrderId,
                },
              },
            ]
          : []),
      ],
    },
    limit: 1000,
  })

  // Filter to only include orders that are confirmed/completed or have paymentStatus 'paid'
  const confirmedOrders = existingOrders.docs.filter((order: any) => {
    const isConfirmedStatus = order.status === 'confirmed' || order.status === 'completed'
    const isPaid = order.paymentStatus === 'paid'
    return isConfirmedStatus || isPaid
  })

  // Check for date overlaps with existing bookings
  for (const order of confirmedOrders) {
    if (!order.startDate || !order.endDate) continue

    const orderStart = new Date(order.startDate)
    orderStart.setHours(0, 0, 0, 0)
    const orderEnd = new Date(order.endDate)
    orderEnd.setHours(23, 59, 59, 999)

    // Check if date ranges overlap
    if (start <= orderEnd && end >= orderStart) {
      return {
        hasConflict: true,
        conflictingOrder: order as Order,
      }
    }
  }

  return { hasConflict: false }
}

/**
 * Generate all dates in a range (inclusive)
 */
export function generateDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = []
  const start = new Date(startDate)
  start.setHours(0, 0, 0, 0)
  const end = new Date(endDate)
  end.setHours(0, 0, 0, 0)

  const current = new Date(start)
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0])
    current.setDate(current.getDate() + 1)
  }

  return dates
}

/**
 * Block dates for a product by creating/updating availability records
 */
export async function blockDatesForProduct(
  payload: Payload,
  productId: string,
  startDate: string,
  endDate: string
): Promise<void> {
  const dates = generateDateRange(startDate, endDate)

  for (const dateStr of dates) {
    // Check if availability record already exists
    const existing = await payload.find({
      collection: 'availability',
      where: {
        and: [
          {
            product: {
              equals: productId,
            },
          },
          {
            date: {
              equals: dateStr,
            },
          },
        ],
      },
      limit: 1,
    })

    if (existing.docs.length > 0) {
      // Update existing record to mark as unavailable
      await payload.update({
        collection: 'availability',
        id: existing.docs[0].id,
        data: {
          isAvailable: false,
        },
      })
    } else {
      // Create new availability record
      await payload.create({
        collection: 'availability',
        data: {
          product: productId,
          date: dateStr,
          isAvailable: false,
        },
      })
    }
  }
}

/**
 * Unblock dates for a product (mark as available)
 */
export async function unblockDatesForProduct(
  payload: Payload,
  productId: string,
  startDate: string,
  endDate: string
): Promise<void> {
  const dates = generateDateRange(startDate, endDate)

  for (const dateStr of dates) {
    // Find existing availability records
    const existing = await payload.find({
      collection: 'availability',
      where: {
        and: [
          {
            product: {
              equals: productId,
            },
          },
          {
            date: {
              equals: dateStr,
            },
          },
        ],
      },
      limit: 1,
    })

    if (existing.docs.length > 0) {
      // Check if there are other confirmed bookings for this date
      const start = new Date(dateStr)
      start.setHours(0, 0, 0, 0)
      const end = new Date(dateStr)
      end.setHours(23, 59, 59, 999)

      // Find orders that might conflict by date range, then filter by status/paymentStatus
      // Note: We can't query paymentStatus directly, so we fetch all orders with overlapping dates
      // and filter by status/paymentStatus in code
      const potentialConflictingOrders = await payload.find({
        collection: 'orders',
        where: {
          and: [
            {
              items: {
                some: {
                  product: {
                    equals: productId,
                  },
                },
              },
            },
            {
              startDate: {
                less_than_equal: end.toISOString(),
              },
            },
            {
              endDate: {
                greater_than_equal: start.toISOString(),
              },
            },
          ],
        },
        limit: 100,
      })

      // Filter to only include orders that are confirmed/completed or have paymentStatus 'paid'
      const conflictingOrders = {
        docs: potentialConflictingOrders.docs.filter((order: any) => {
          const isConfirmedStatus = order.status === 'confirmed' || order.status === 'completed'
          const isPaid = order.paymentStatus === 'paid'
          return isConfirmedStatus || isPaid
        }),
      }

      // Only unblock if no other bookings exist
      if (conflictingOrders.docs.length === 0) {
        // Delete the availability record (since default is available)
        await payload.delete({
          collection: 'availability',
          id: existing.docs[0].id,
        })
      }
    }
  }
}

/**
 * Block dates for all products (for holidays/maintenance)
 */
export async function blockDatesForAllProducts(
  payload: Payload,
  startDate: string,
  endDate: string
): Promise<void> {
  // Get all active products
  const products = await payload.find({
    collection: 'products',
    where: {
      // @ts-ignore - custom field
      isActive: {
        equals: true,
      },
    },
    limit: 1000,
  })

  // Block dates for each product
  for (const product of products.docs) {
    await blockDatesForProduct(payload, product.id.toString(), startDate, endDate)
  }
}

