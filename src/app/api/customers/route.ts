import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const payload = await getPayload({ config: configPromise })

    // Parse the where clause from query parameters
    const whereParam = searchParams.get('where')
    let where = {}

    if (whereParam) {
      try {
        where = JSON.parse(whereParam)
      } catch (error) {
        return NextResponse.json({ error: 'Invalid where clause' }, { status: 400 })
      }
    }

    // Find customers
    const customers = await payload.find({
      collection: 'customers',
      where,
      limit: 100, // Reasonable limit for customer search
    })

    return NextResponse.json(customers)
  } catch (error) {
    console.error('Error fetching customers:', error)
    return NextResponse.json({ error: 'Failed to fetch customers' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const payload = await getPayload({ config: configPromise })

    // Create the customer
    const customer = await payload.create({
      collection: 'customers',
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email.toLowerCase(), // Ensure email is lowercase
        phone: data.phone,
        company: data.company || '',
        address: data.address,
        notes: '',
        isActive: true,
      },
    })

    return NextResponse.json({
      success: true,
      doc: customer,
    })
  } catch (error) {
    console.error('Error creating customer:', error)
    return NextResponse.json({ error: 'Failed to create customer' }, { status: 500 })
  }
}


