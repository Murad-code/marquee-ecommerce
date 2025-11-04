import { redirect } from 'next/navigation'

interface SearchPageProps {
  searchParams: Promise<{
    from?: string
    to?: string
  }>
}

// Redirect /search to /shop with the same query params
export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { from, to } = await searchParams

  const params = new URLSearchParams()
  if (from) params.set('from', from)
  if (to) params.set('to', to)

  redirect(`/shop?${params.toString()}`)
}

