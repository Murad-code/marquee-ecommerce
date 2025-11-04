import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { blockDatesForAllProducts } from '@/utilities/availabilityManagement'

/**
 * Admin API endpoint for bulk blocking dates (for holidays/maintenance)
 * POST /api/admin/block-dates
 * Body: { startDate: string, endDate: string, productIds?: string[] }
 * If productIds is not provided, blocks dates for all active products
 */
export async function POST(request: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })

    // TODO: Add authentication check for admin users
    // For now, this is a basic implementation
    // You should add proper admin authentication

    const data = await request.json()
    const { startDate, endDate, productIds } = data

    if (!startDate || !endDate) {
      return NextResponse.json({ error: 'startDate and endDate are required' }, { status: 400 })
    }

    if (productIds && Array.isArray(productIds)) {
      // Block dates for specific products
      const { blockDatesForProduct } = await import('@/utilities/availabilityManagement')
      for (const productId of productIds) {
        await blockDatesForProduct(payload, productId, startDate, endDate)
      }
    } else {
      // Block dates for all active products
      await blockDatesForAllProducts(payload, startDate, endDate)
    }

    return NextResponse.json({
      success: true,
      message: `Dates blocked from ${startDate} to ${endDate}`,
    })
  } catch (error) {
    console.error('Error blocking dates:', error)
    return NextResponse.json(
      { error: 'Failed to block dates', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}


