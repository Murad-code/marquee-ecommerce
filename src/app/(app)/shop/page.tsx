import { MarqueeCard } from '@/components/MarqueeCard'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'

export const metadata = {
  description: 'Search for products in the store.',
  title: 'Shop',
}

type SearchParams = { [key: string]: string | string[] | undefined }

type Props = {
  searchParams: Promise<SearchParams>
}

export default async function ShopPage({ searchParams }: Props) {
  const { q: searchValue, sort, category, from, to } = await searchParams
  const payload = await getPayload({ config: configPromise })

  // Get all products first (will filter by availability if dates are provided)
  let products = await payload.find({
    collection: 'products',
    draft: false,
    overrideAccess: false,
    select: {
      title: true,
      slug: true,
      gallery: true,
      categories: true,
      pricePerDay: true,
      capacity: true,
      dimensions: true,
      features: true,
      setupTime: true,
      description: true,
      id: true,
    },
    where: {
      and: [
        {
          _status: {
            equals: 'published',
          },
        },
        // @ts-ignore - custom field
        {
          isActive: {
            equals: true,
          },
        },
        ...(searchValue
          ? [
              {
                or: [
                  {
                    title: {
                      like: searchValue as string,
                    },
                  },
                  {
                    description: {
                      like: searchValue as string,
                    },
                  },
                ],
              },
            ]
          : []),
        ...(category
          ? [
              {
                categories: {
                  contains: category as string,
                },
              },
            ]
          : []),
      ],
    },
    ...(sort ? { sort } : { sort: 'title' }),
  })

  // If dates are provided, filter by availability
  let availableProducts = products.docs
  let dateFilterInfo = null

  if (from && to && typeof from === 'string' && typeof to === 'string') {
    const fromDate = new Date(from)
    const toDate = new Date(to)

    // Check availability for each product
    const availabilityChecks = await Promise.all(
      products.docs.map(async (product) => {
        // Generate date range
        const dateRange: string[] = []
        const currentDate = new Date(fromDate)
        while (currentDate <= toDate) {
          dateRange.push(currentDate.toISOString().split('T')[0])
          currentDate.setDate(currentDate.getDate() + 1)
        }

        // Check availability records
        const availabilityResult = await payload.find({
          collection: 'availability',
          where: {
            and: [
              {
                product: {
                  equals: product.id,
                },
              },
              {
                date: {
                  greater_than_equal: from,
                  less_than_equal: to,
                },
              },
            ],
          },
        })

        // Check if any date in range is unavailable
        const availabilityRecords = availabilityResult.docs
        const unavailableDates = dateRange.filter((date) => {
          const record = availabilityRecords.find((a) => a.date === date)
          return record && !record.isAvailable
        })

        return {
          product,
          isAvailable: unavailableDates.length === 0,
          unavailableDates,
        }
      }),
    )

    availableProducts = availabilityChecks
      .filter((item) => item.isAvailable)
      .map((item) => item.product)

    dateFilterInfo = {
      from: fromDate.toLocaleDateString('en-GB'),
      to: toDate.toLocaleDateString('en-GB'),
      count: availableProducts.length,
    }
  }

  const resultsText = availableProducts.length > 1 ? 'results' : 'result'

  return (
    <div>
      {/* Date filter info */}
      {dateFilterInfo && (
        <div className="mb-6 p-4 bg-semantic-info-light rounded-lg">
          <p className="text-sm text-text-secondary">
            Showing <strong>{dateFilterInfo.count}</strong> marquee
            {dateFilterInfo.count !== 1 ? 's' : ''} available from{' '}
            <strong>{dateFilterInfo.from}</strong> to <strong>{dateFilterInfo.to}</strong>
          </p>
        </div>
      )}

      {/* Search value info */}
      {searchValue && (
        <p className="mb-4 text-text">
          {availableProducts?.length === 0
            ? 'There are no marquees that match '
            : `Showing ${availableProducts.length} ${resultsText} for `}
          <span className="font-bold">&quot;{searchValue}&quot;</span>
        </p>
      )}

      {/* No results message */}
      {!searchValue && !dateFilterInfo && availableProducts.length === 0 && (
        <p className="mb-4 text-text">No marquees found. Please try different filters.</p>
      )}

      {dateFilterInfo && availableProducts.length === 0 && (
        <div className="text-center py-16">
          <div className="text-neutral-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-semibold text-text mb-2">No Marquees Available</h2>
          <p className="text-text-secondary mb-6">
            Unfortunately, no marquees are available for your selected dates.
          </p>
          <p className="text-sm text-text-muted">
            Try selecting different dates or contact us for alternative options.
          </p>
        </div>
      )}

      {/* Product grid */}
      {availableProducts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {availableProducts.map((product) => {
            return <MarqueeCard key={product.id} marquee={product} />
          })}
        </div>
      )}
    </div>
  )
}
