import type { Product } from '@/payload-types'
import { getMediaUrl } from '@/utilities/getMediaUrl'
import Link from 'next/link'

interface MarqueeCardProps {
  marquee: Product // Use Product type from ecommerce plugin
}

export function MarqueeCard({ marquee }: MarqueeCardProps) {
  // Get image from gallery (ecommerce plugin uses gallery array)
  const mainImage = marquee.gallery?.[0]?.image
  const imageUrl =
    mainImage && typeof mainImage === 'object' && 'url' in mainImage
      ? getMediaUrl(mainImage.url)
      : '/placeholder-marquee.jpg'

  return (
    <div className="bg-background-card rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
      {/* Image */}
      <div className="relative h-48 overflow-hidden">
        <img
          src={imageUrl}
          alt={marquee.gallery?.[0]?.image?.alt || marquee.title || 'Marquee'}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-4 right-4 bg-semantic-success text-text-inverse px-3 py-1 rounded-full text-sm font-semibold">
          Available
        </div>
        {marquee.gallery && marquee.gallery.length > 1 && (
          <div className="absolute bottom-2 right-2 bg-neutral-900/50 text-text-inverse px-2 py-1 rounded-full text-xs">
            {marquee.gallery.length} photos
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-6">
        <h3 className="text-xl font-bold text-text mb-2">{marquee.title || 'Marquee'}</h3>

        <p className="text-text-secondary mb-4 line-clamp-3">
          {typeof marquee.description === 'object'
            ? 'Premium marquee for your event'
            : marquee.description || 'Premium marquee for your event'}
        </p>

        {/* Key Details */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-brand-primary">
              {(marquee.capacity as number) || 'N/A'}
            </div>
            <div className="text-sm text-text-muted">Guests</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-brand-secondary">
              £{(marquee.pricePerDay as number) || 0}
            </div>
            <div className="text-sm text-text-muted">per day</div>
          </div>
        </div>

        {/* Dimensions */}
        {marquee.dimensions && (
          <div className="mb-4 p-3 bg-background-muted rounded-lg">
            <div className="text-sm text-text-secondary mb-1">Dimensions:</div>
            <div className="text-sm font-medium">
              {marquee.dimensions.width}m × {marquee.dimensions.length}m ×{' '}
              {marquee.dimensions.height}m
            </div>
          </div>
        )}

        {/* Features */}
        {marquee.features && marquee.features.length > 0 && (
          <div className="mb-4">
            <div className="text-sm text-text-secondary mb-2">Features:</div>
            <div className="flex flex-wrap gap-1">
              {marquee.features.slice(0, 3).map((feature, index) => (
                <span
                  key={index}
                  className="bg-semantic-info-light text-semantic-info-foreground text-xs px-2 py-1 rounded-full"
                >
                  {typeof feature === 'object' ? feature.feature : feature}
                </span>
              ))}
              {marquee.features.length > 3 && (
                <span className="text-xs text-text-muted">+{marquee.features.length - 3} more</span>
              )}
            </div>
          </div>
        )}

        {/* Setup Time */}
        {marquee.setupTime && (
          <div className="mb-4 text-sm text-text-secondary">
            <span className="font-medium">Setup time:</span> {marquee.setupTime} hours
          </div>
        )}

        {/* CTA Button */}
        <Link
          href={`/products/${marquee.slug}`}
          className="block w-full bg-brand-primary text-brand-primary-foreground text-center py-3 px-4 rounded-lg font-semibold hover:bg-brand-primary-light transition-colors duration-200"
        >
          View Details & Book
        </Link>
      </div>
    </div>
  )
}
