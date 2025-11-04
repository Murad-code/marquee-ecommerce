import { generatePreviewPath } from '@/utilities/generatePreviewPath'
import { CollectionOverride } from '@payloadcms/plugin-ecommerce/types'
import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import {
  FixedToolbarFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import { slugField } from 'payload'

export const MarqueesCollection: CollectionOverride = ({ defaultCollection }) => ({
  ...defaultCollection,
  admin: {
    ...defaultCollection?.admin,
    defaultColumns: ['title', 'capacity', 'pricePerDay', 'isActive', '_status'],
    useAsTitle: 'title',
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({
          slug: data?.slug,
          collection: 'products', // Keep as products for routing
          req,
        }),
    },
    preview: (data, { req }) =>
      generatePreviewPath({
        slug: data?.slug as string,
        collection: 'products',
        req,
      }),
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'Marquee Name',
      admin: {
        description: 'The name of the marquee (e.g., "Elegant 20x10m Marquee")',
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          fields: [
            {
              name: 'description',
              type: 'richText',
              editor: lexicalEditor({
                features: ({ rootFeatures }) => {
                  return [
                    ...rootFeatures,
                    HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
                    FixedToolbarFeature(),
                    InlineToolbarFeature(),
                    HorizontalRuleFeature(),
                  ]
                },
              }),
              label: 'Description (Optional)',
              required: false,
              admin: {
                description: 'Optional: Describe the marquee and its features',
              },
            },
            {
              name: 'gallery',
              type: 'array',
              label: 'Images',
              minRows: 1,
              admin: {
                description:
                  'Upload images of the marquee. The first image will be used as the main thumbnail.',
              },
              fields: [
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  required: true,
                  admin: {
                    description: 'Click to upload or select an existing image',
                  },
                },
                {
                  name: 'altText',
                  type: 'text',
                  label: 'Alt Text',
                  admin: {
                    description:
                      'Accessibility text describing the image (required for SEO and accessibility)',
                  },
                },
              ],
            },
            // Include all default collection fields (priceInUSD fields will be ignored in our UI)
            ...(defaultCollection?.fields || []),
            // Add GBP price per day field
            {
              name: 'pricePerDay',
              type: 'number',
              required: true,
              label: 'Price Per Day',
              min: 0,
              admin: {
                description: 'Base price per day in GBP',
                step: 0.01,
                placeholder: '0.00',
                components: {
                  Field: '@/fields/PricePerDay#PricePerDayField',
                },
              },
            },
            // Add marquee-specific fields
            {
              name: 'capacity',
              type: 'number',
              required: true,
              label: 'Capacity (number of people)',
              min: 1,
              admin: {
                description: 'Maximum number of guests this marquee can accommodate',
              },
            },
            {
              name: 'dimensions',
              type: 'group',
              label: 'Dimensions',
              admin: {
                description: 'The physical dimensions of the marquee in meters',
              },
              fields: [
                {
                  name: 'width',
                  type: 'number',
                  label: 'Width (meters)',
                  required: true,
                  min: 0,
                },
                {
                  name: 'length',
                  type: 'number',
                  label: 'Length (meters)',
                  required: true,
                  min: 0,
                },
                {
                  name: 'height',
                  type: 'number',
                  label: 'Height (meters)',
                  required: true,
                  min: 0,
                },
              ],
            },
            {
              name: 'setupTime',
              type: 'number',
              required: true,
              label: 'Setup Time (hours)',
              min: 1,
              admin: {
                description: 'How many hours before the event should setup begin',
              },
            },
            {
              name: 'features',
              type: 'array',
              label: 'Features & Amenities',
              admin: {
                description: 'List key features and amenities included with this marquee',
              },
              fields: [
                {
                  name: 'feature',
                  type: 'text',
                  required: true,
                  label: 'Feature',
                  admin: {
                    placeholder: 'e.g., Heating system, LED lighting, Flooring included',
                  },
                },
              ],
            },
            {
              name: 'isActive',
              type: 'checkbox',
              label: 'Active',
              defaultValue: true,
              admin: {
                position: 'sidebar',
                description: 'Only active marquees will appear on the website',
              },
            },
            {
              name: 'notes',
              type: 'textarea',
              label: 'Internal Notes',
              admin: {
                position: 'sidebar',
                description: 'Private notes for internal use only',
              },
            },
          ],
          label: 'Marquee Details',
        },
        {
          name: 'meta',
          label: 'SEO',
          fields: [
            OverviewField({
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
              imagePath: 'meta.image',
            }),
            MetaTitleField({
              hasGenerateFn: true,
            }),
            MetaImageField({
              relationTo: 'media',
            }),
            MetaDescriptionField({}),
            PreviewField({
              hasGenerateFn: true,
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
            }),
          ],
        },
      ],
    },
    {
      name: 'categories',
      type: 'relationship',
      admin: {
        position: 'sidebar',
        sortOptions: 'title',
      },
      hasMany: true,
      relationTo: 'categories',
    },
    slugField(),
  ],
})
