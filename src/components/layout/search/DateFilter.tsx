'use client'

import { Calendar } from '@/components/ui/calendar'
import { Button } from '@/components/ui/button'
import { usePathname, useSearchParams, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { Calendar as CalendarIcon, X } from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import { createUrl } from '@/utilities/createUrl'

export function DateFilter() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [selectedRange, setSelectedRange] = useState<DateRange | undefined>(undefined)
  const [showCalendar, setShowCalendar] = useState(false)

  // Initialize from query params
  useEffect(() => {
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    if (from && to) {
      setSelectedRange({
        from: new Date(from),
        to: new Date(to),
      })
    } else {
      setSelectedRange(undefined)
    }
  }, [searchParams])

  const handleDateChange = (range: DateRange | undefined) => {
    setSelectedRange(range)
    if (range?.from && range?.to) {
      const newParams = new URLSearchParams(searchParams.toString())
      newParams.set('from', range.from.toISOString().split('T')[0])
      newParams.set('to', range.to.toISOString().split('T')[0])
      router.push(createUrl(pathname, newParams))
      setShowCalendar(false)
    } else if (!range?.from && !range?.to) {
      // Clear dates
      const newParams = new URLSearchParams(searchParams.toString())
      newParams.delete('from')
      newParams.delete('to')
      router.push(createUrl(pathname, newParams))
      setShowCalendar(false)
    }
  }

  const handleClear = () => {
    setSelectedRange(undefined)
    const newParams = new URLSearchParams(searchParams.toString())
    newParams.delete('from')
    newParams.delete('to')
    router.push(createUrl(pathname, newParams))
    setShowCalendar(false)
  }

  const formatDateRange = () => {
    if (!selectedRange?.from || !selectedRange?.to) {
      return 'Select dates'
    }
    return `${selectedRange.from.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    })} - ${selectedRange.to.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
  }

  const hasDates = selectedRange?.from && selectedRange?.to

  return (
    <div className="relative">
      <nav>
        <h3 className="text-xs mb-2 text-neutral-500 dark:text-neutral-400">Filter by Dates</h3>
        <div className="space-y-2">
          <div
            className="flex w-full items-center justify-between rounded border border-black/30 px-4 py-2 text-sm dark:border-white/30 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900"
            onClick={() => setShowCalendar(!showCalendar)}
          >
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4" />
              <span>{formatDateRange()}</span>
            </div>
            {hasDates && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleClear()
                }}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Clear dates"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {showCalendar && (
            <div className="absolute z-50 mt-2 bg-white dark:bg-black rounded-lg shadow-lg border border-gray-200 dark:border-gray-800 p-4 w-[320px] left-0">
              <Calendar
                mode="range"
                selected={selectedRange}
                onSelect={handleDateChange}
                className="w-full"
                showOutsideDays={true}
                fromDate={new Date()}
                toDate={new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000)} // 2 years from now
                captionLayout="dropdown"
                defaultMonth={selectedRange?.from || new Date()}
                formatters={{
                  formatMonthDropdown: (date) => date.toLocaleString('default', { month: 'long' }),
                  formatYearDropdown: (date) => date.toLocaleString('default', { year: 'numeric' }),
                }}
                fromYear={new Date().getFullYear()}
                toYear={new Date().getFullYear() + 2}
              />
              {hasDates && (
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                  <Button
                    onClick={handleClear}
                    variant="outline"
                    size="sm"
                    className="w-full"
                  >
                    Clear Dates
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* Overlay to close calendar when clicking outside */}
      {showCalendar && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowCalendar(false)}
        />
      )}
    </div>
  )
}


