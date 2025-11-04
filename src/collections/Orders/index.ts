import { CollectionOverride } from '@payloadcms/plugin-ecommerce/types'
import {
  blockDatesForProduct,
  unblockDatesForProduct,
} from '@/utilities/availabilityManagement'
import type { PayloadRequest } from 'payload'

// Override Orders collection to add booking-specific fields
export const OrdersCollection: CollectionOverride = ({ defaultCollection }) => {
  if (!defaultCollection) return defaultCollection

  // Get existing fields
  const existingFields = defaultCollection.fields || []

  return {
    ...defaultCollection,
    admin: {
      ...defaultCollection.admin,
      defaultColumns: [
        'orderNumber',
        'customer',
        'product',
        'startDate',
        'endDate',
        'status',
        'amount',
        'updatedAt',
      ],
      useAsTitle: 'orderNumber',
    },
    fields: [
      ...existingFields,
      // Add booking number (similar to order number but for bookings)
      {
        name: 'bookingNumber',
        type: 'text',
        label: 'Booking Number',
        admin: {
          description: 'Auto-generated booking reference',
          readOnly: true,
          position: 'sidebar',
        },
      },
      // Add booking-specific date fields
      {
        name: 'startDate',
        type: 'date',
        required: true,
        label: 'Event Start Date',
        admin: {
          date: {
            pickerAppearance: 'dayAndTime',
          },
        },
      },
      {
        name: 'endDate',
        type: 'date',
        required: true,
        label: 'Event End Date',
        admin: {
          date: {
            pickerAppearance: 'dayAndTime',
          },
        },
      },
      {
        name: 'setupTime',
        type: 'date',
        label: 'Setup Time',
        admin: {
          date: {
            pickerAppearance: 'dayAndTime',
          },
          position: 'sidebar',
        },
      },
      {
        name: 'teardownTime',
        type: 'date',
        label: 'Teardown Time',
        admin: {
          date: {
            pickerAppearance: 'dayAndTime',
          },
          position: 'sidebar',
        },
      },
      // Add event details
      {
        name: 'eventDetails',
        type: 'group',
        label: 'Event Details',
        fields: [
          {
            name: 'eventType',
            type: 'text',
            label: 'Event Type',
          },
          {
            name: 'guestCount',
            type: 'number',
            label: 'Expected Guest Count',
            min: 1,
          },
          {
            name: 'location',
            type: 'text',
            label: 'Event Location',
          },
        ],
      },
      // Add booking-specific fields
      {
        name: 'specialRequirements',
        type: 'textarea',
        label: 'Special Requirements',
      },
      {
        name: 'pricing',
        type: 'group',
        label: 'Pricing Details',
        fields: [
          {
            name: 'dailyRate',
            type: 'number',
            label: 'Daily Rate (£)',
            required: true,
          },
          {
            name: 'numberOfDays',
            type: 'number',
            label: 'Number of Days',
            required: true,
            min: 1,
          },
          {
            name: 'subtotal',
            type: 'number',
            label: 'Subtotal (£)',
            required: true,
          },
          {
            name: 'discount',
            type: 'number',
            label: 'Discount (£)',
            defaultValue: 0,
          },
          {
            name: 'totalPrice',
            type: 'number',
            label: 'Total Price (£)',
            required: true,
          },
        ],
      },
      {
        name: 'paymentStatus',
        type: 'select',
        required: true,
        label: 'Payment Status',
        defaultValue: 'pending',
        options: [
          {
            label: 'Pending',
            value: 'pending',
          },
          {
            label: 'Partial',
            value: 'partial',
          },
          {
            label: 'Paid',
            value: 'paid',
          },
          {
            label: 'Refunded',
            value: 'refunded',
          },
        ],
        admin: {
          position: 'sidebar',
        },
      },
      {
        name: 'adminNotes',
        type: 'textarea',
        label: 'Admin Notes',
        admin: {
          position: 'sidebar',
          description: 'Private notes for admin use only',
        },
      },
    ],
    hooks: {
      ...defaultCollection.hooks,
      beforeChange: [
        ...(defaultCollection.hooks?.beforeChange || []),
        ({ data, operation }) => {
          // Generate booking number for new bookings
          if (operation === 'create' && !data.bookingNumber) {
            const timestamp = Date.now().toString().slice(-6)
            const random = Math.floor(Math.random() * 1000)
              .toString()
              .padStart(3, '0')
            data.bookingNumber = `BK${timestamp}${random}`
          }

          // Calculate pricing if dailyRate and numberOfDays are provided
          if (data.pricing?.dailyRate && data.pricing?.numberOfDays) {
            const subtotal = data.pricing.dailyRate * data.pricing.numberOfDays
            const discount = data.pricing.discount || 0
            data.pricing.subtotal = subtotal
            data.pricing.totalPrice = subtotal - discount

            // Also update the main amount field for ecommerce plugin compatibility
            data.amount = subtotal - discount
          }

          return data
        },
      ],
      afterChange: [
        ...(defaultCollection.hooks?.afterChange || []),
        async ({ doc, previousDoc, operation, req }: { doc: any; previousDoc?: any; operation: string; req: PayloadRequest }) => {
          try {
            // Only manage availability if we have startDate, endDate, and product
            if (!doc.startDate || !doc.endDate || !doc.items?.[0]?.product) {
              return
            }

            const productId =
              typeof doc.items[0].product === 'string'
                ? doc.items[0].product
                : doc.items[0].product.id?.toString() || doc.items[0].product.id

            if (!productId) return

            const startDate = typeof doc.startDate === 'string' ? doc.startDate : doc.startDate.toISOString().split('T')[0]
            const endDate = typeof doc.endDate === 'string' ? doc.endDate : doc.endDate.toISOString().split('T')[0]

            const isConfirmed =
              doc.status === 'confirmed' ||
              doc.status === 'completed' ||
              doc.paymentStatus === 'paid'

            if (operation === 'create') {
              // On creation, only block if immediately confirmed/paid
              if (isConfirmed) {
                await blockDatesForProduct(req.payload, productId, startDate, endDate)
              }
            } else if (operation === 'update') {
              // On update, check if status changed
              const wasConfirmed =
                previousDoc?.status === 'confirmed' ||
                previousDoc?.status === 'completed' ||
                previousDoc?.paymentStatus === 'paid'

              // If status changed from unconfirmed to confirmed, block dates
              if (!wasConfirmed && isConfirmed) {
                await blockDatesForProduct(req.payload, productId, startDate, endDate)
              }

              // If status changed from confirmed to unconfirmed/cancelled, unblock dates
              if (wasConfirmed && !isConfirmed) {
                await unblockDatesForProduct(req.payload, productId, startDate, endDate)
              }

              // If dates changed, update availability accordingly
              if (
                previousDoc?.startDate &&
                previousDoc?.endDate &&
                (previousDoc.startDate !== doc.startDate || previousDoc.endDate !== doc.endDate)
              ) {
                const prevStartDate =
                  typeof previousDoc.startDate === 'string'
                    ? previousDoc.startDate
                    : previousDoc.startDate.toISOString().split('T')[0]
                const prevEndDate =
                  typeof previousDoc.endDate === 'string'
                    ? previousDoc.endDate
                    : previousDoc.endDate.toISOString().split('T')[0]

                // Unblock old dates
                if (wasConfirmed) {
                  await unblockDatesForProduct(req.payload, productId, prevStartDate, prevEndDate)
                }

                // Block new dates if confirmed
                if (isConfirmed) {
                  await blockDatesForProduct(req.payload, productId, startDate, endDate)
                }
              }
            }
          } catch (error) {
            console.error('Error managing availability in afterChange hook:', error)
            // Don't fail the operation if availability management fails
          }
        },
      ],
      afterDelete: [
        ...(defaultCollection.hooks?.afterDelete || []),
        async ({ doc, req }: { doc: any; req: PayloadRequest }) => {
          try {
            // When booking is deleted, unblock the dates
            if (!doc.startDate || !doc.endDate || !doc.items?.[0]?.product) {
              return
            }

            const productId =
              typeof doc.items[0].product === 'string'
                ? doc.items[0].product
                : doc.items[0].product.id?.toString() || doc.items[0].product.id

            if (!productId) return

            const startDate = typeof doc.startDate === 'string' ? doc.startDate : doc.startDate.toISOString().split('T')[0]
            const endDate = typeof doc.endDate === 'string' ? doc.endDate : doc.endDate.toISOString().split('T')[0]

            // Check if booking was confirmed before unblocking
            const wasConfirmed =
              doc.status === 'confirmed' ||
              doc.status === 'completed' ||
              doc.paymentStatus === 'paid'

            if (wasConfirmed) {
              await unblockDatesForProduct(req.payload, productId, startDate, endDate)
            }
          } catch (error) {
            console.error('Error managing availability in afterDelete hook:', error)
            // Don't fail the operation if availability management fails
          }
        },
      ],
    },
  }
}

