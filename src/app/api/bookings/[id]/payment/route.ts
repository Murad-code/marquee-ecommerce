import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { EmailService } from '@/emails/emailService'

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { stripePaymentIntentId, paymentStatus } = await request.json()
    const { id } = await params

    if (!id) {
      return NextResponse.json({ error: 'Booking/Order ID is required' }, { status: 400 })
    }

    const payload = await getPayload({ config: configPromise })

    // Update the order with payment information
    // Note: In the ecommerce plugin, payments are handled through transactions
    // but we'll update the order status and payment status
    const updatedOrder = await payload.update({
      collection: 'orders',
      id,
      data: {
        status: paymentStatus === 'paid' ? 'completed' : 'pending',
        // Store payment intent ID in metadata or a custom field
        // The ecommerce plugin uses transactions, but we'll adapt
        paymentStatus: paymentStatus || 'paid',
      },
    })

    // If the order has custom booking fields, update them
    if (updatedOrder && 'payments' in updatedOrder) {
      await payload.update({
        collection: 'orders',
        id,
        data: {
          // @ts-ignore - custom fields
          payments: {
            // @ts-ignore
            ...updatedOrder.payments,
            stripePaymentIntentId,
          },
        },
      })
    }

    // Send payment confirmation email
    try {
      const emailService = new EmailService(payload)
      await emailService.sendPaymentConfirmation(id)
      console.log('Payment confirmation email sent')
    } catch (emailError) {
      console.error('Error sending payment confirmation email:', emailError)
      // Don't fail the payment update if email fails
    }

    return NextResponse.json({
      success: true,
      booking: updatedOrder,
      orderId: updatedOrder.id,
    })
  } catch (error) {
    console.error('Error updating booking payment:', error)
    return NextResponse.json(
      { error: 'Failed to update booking payment', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}


