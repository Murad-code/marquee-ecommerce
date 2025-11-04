'use client'

import type { Product } from '@/payload-types'
import { useState } from 'react'
import Link from 'next/link'
import { AvailabilityCalendar } from '@/components/AvailabilityCalendar'
import { BookingForm } from '@/components/BookingForm'
import { ImageCarousel } from '@/components/ImageCarousel'

interface MarqueeDetailProps {
  marquee: Product // Use Product type from ecommerce plugin
}

export function MarqueeDetail({ marquee }: MarqueeDetailProps) {
  const [selectedDates, setSelectedDates] = useState<{
    startDate: Date | null
    endDate: Date | null
  }>({
    startDate: null,
    endDate: null,
  })

  const [showBookingForm, setShowBookingForm] = useState(false)

  const handleDateSelection = (startDate: Date, endDate: Date) => {
    setSelectedDates({ startDate, endDate })
    setShowBookingForm(true)
  }

  // Convert gallery to ImageCarousel format
  const galleryImages =
    marquee.gallery?.map((item) => ({
      image: item.image,
      altText: item.image?.alt || marquee.title || 'Marquee',
    })) || []

  return (
    <div className="container mx-auto px-4">
      {/* Breadcrumb */}
      <nav className="mb-8">
        <ol className="flex items-center space-x-2 text-sm text-text-muted">
          <li>
            <Link href="/shop" className="hover:text-brand-primary">
              Shop
            </Link>
          </li>
          <li>/</li>
          <li className="text-text">{marquee.title || 'Marquee'}</li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Left Column - Images and Details */}
        <div>
          {/* Image Gallery */}
          <div className="mb-8">
            <ImageCarousel
              images={galleryImages}
              title={marquee.title || 'Marquee'}
              showAvailableBadge={true}
            />
          </div>

          {/* Marquee Details */}
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-text mb-4">
                {marquee.title || 'Marquee'}
              </h1>
              <p className="text-lg text-text-secondary leading-relaxed">
                {typeof marquee.description === 'object'
                  ? 'Premium marquee for your special event'
                  : marquee.description || 'Premium marquee for your special event'}
              </p>
            </div>

            {/* Key Stats */}
            <div className="grid grid-cols-3 gap-6 p-6 bg-background-muted rounded-lg">
              <div className="text-center">
                <div className="text-3xl font-bold text-brand-primary">
                  {(marquee.capacity as number) || 'N/A'}
                </div>
                <div className="text-sm text-text-secondary">Guests</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-brand-secondary">
                  £{(marquee.pricePerDay as number) || 0}
                </div>
                <div className="text-sm text-text-secondary">per day</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-semantic-warning">
                  {(marquee.setupTime as number) || 'TBD'}
                </div>
                <div className="text-sm text-text-secondary">hours setup</div>
              </div>
            </div>

            {/* Dimensions */}
            {marquee.dimensions && (
              <div className="p-6 bg-background-card border border-border rounded-lg">
                <h3 className="text-lg font-semibold text-text mb-3">Dimensions</h3>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-text">
                      {marquee.dimensions.width}m
                    </div>
                    <div className="text-sm text-text-secondary">Width</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-text">
                      {marquee.dimensions.length}m
                    </div>
                    <div className="text-sm text-text-secondary">Length</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-text">
                      {marquee.dimensions.height}m
                    </div>
                    <div className="text-sm text-text-secondary">Height</div>
                  </div>
                </div>
              </div>
            )}

            {/* Features */}
            {marquee.features && marquee.features.length > 0 && (
              <div className="p-6 bg-background-card border border-border rounded-lg">
                <h3 className="text-lg font-semibold text-text mb-3">Features & Amenities</h3>
                <div className="grid grid-cols-2 gap-2">
                  {marquee.features.map((feature, index) => (
                    <div key={index} className="flex items-center">
                      <svg
                        className="w-4 h-4 text-semantic-success mr-2"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="text-text">
                        {typeof feature === 'object' ? feature.feature : feature}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Availability and Booking */}
        <div>
          <div className="sticky top-24">
            <div className="bg-background-card border border-border rounded-lg p-6">
              <h2 className="text-2xl font-bold text-text mb-6">
                Check Availability & Book
              </h2>

              {!showBookingForm ? (
                <AvailabilityCalendar
                  marqueeId={marquee.id.toString()}
                  onDateSelection={handleDateSelection}
                  basePrice={(marquee.pricePerDay as number) || 0}
                />
              ) : (
                <BookingForm
                  marquee={marquee}
                  selectedDates={selectedDates}
                  onBack={() => setShowBookingForm(false)}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

