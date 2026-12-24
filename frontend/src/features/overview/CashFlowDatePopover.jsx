import { useEffect, useMemo, useRef, useState } from 'react'
import { NavIcon } from '../../components/layout/Icons'
import {
  FINANCIAL_YEAR,
  GRANULARITY_LABELS,
  getDaysBetween,
  suggestGranularity,
} from './overviewData'

const GRANULARITY_OPTIONS = [
  { id: 'day', label: 'Day', hint: 'Daily totals' },
  { id: 'week', label: 'Week', hint: 'Weekly totals' },
  { id: 'month', label: 'Month', hint: 'Monthly totals' },
  { id: 'year', label: 'Year', hint: 'Yearly totals' },
]

function toISO(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getPresets() {
  const today = new Date()
  const sevenDaysAgo = new Date(today)
  sevenDaysAgo.setDate(today.getDate() - 6)

  const thirtyDaysAgo = new Date(today)
  thirtyDaysAgo.setDate(today.getDate() - 29)

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0)

  return [
    { id: '7d', label: 'Last 7 days', start: toISO(sevenDaysAgo), end: toISO(today), granularity: 'day' },
    { id: '30d', label: 'Last 30 days', start: toISO(thirtyDaysAgo), end: toISO(today), granularity: 'week' },
    { id: 'this-month', label: 'This month', start: toISO(monthStart), end: toISO(monthEnd), granularity: 'week' },
    { id: 'fy', label: 'Full FY', start: FINANCIAL_YEAR.start, end: FINANCIAL_YEAR.end, granularity: 'month' },
  ]
}

export function CashFlowDatePopover({
  isActive,
  activeFilter,
  onApply,
  onReset,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  const presets = useMemo(() => getPresets(), [])

  const [startDate, setStartDate] = useState(
    activeFilter?.start ?? '2026-12-13',
  )
  const [endDate, setEndDate] = useState(activeFilter?.end ?? '2026-12-24')
  const [granularity, setGranularity] = useState(
    activeFilter?.granularity ?? 'day',
  )

  const dayCount = getDaysBetween(startDate, endDate)
  const recommended = useMemo(
    () => suggestGranularity(startDate, endDate),
    [startDate, endDate],
  )
  const isValidRange = Boolean(startDate && endDate && endDate >= startDate)

  const handleOpen = () => {
    if (!isOpen) {
      setStartDate(activeFilter?.start ?? '2026-12-13')
      setEndDate(activeFilter?.end ?? '2026-12-24')
      setGranularity(activeFilter?.granularity ?? suggestGranularity('2026-12-13', '2026-12-24'))
    }
    setIsOpen((prev) => !prev)
  }

  // Close on outside click or Escape
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleStartChange = (value) => {
    setStartDate(value)
    if (value && endDate && endDate >= value) {
      setGranularity(suggestGranularity(value, endDate))
    }
  }

  const handleEndChange = (value) => {
    setEndDate(value)
    if (startDate && value && value >= startDate) {
      setGranularity(suggestGranularity(startDate, value))
    }
  }

  const handlePreset = (preset) => {
    setStartDate(preset.start)
    setEndDate(preset.end)
    setGranularity(preset.granularity)
  }

  const handleApply = () => {
    if (!isValidRange) return
    onApply({
      start: startDate,
      end: endDate,
      granularity,
    })
    setIsOpen(false)
  }

  const handleReset = () => {
    onReset()
    setIsOpen(false)
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleOpen}
        aria-expanded={isOpen}
        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition cursor-pointer ${
          isActive || isOpen
            ? 'border-[#0f766e] bg-[#edf7f6] text-[#0d6e68]'
            : 'border-[#d3e2e0] bg-white text-[#0f172a] hover:bg-[#f5faf9]'
        }`}
      >
        <NavIcon name="calendar" />
        <span>
          {isActive && activeFilter
            ? GRANULARITY_LABELS[activeFilter.granularity]
            : 'Date range'}
        </span>
      </button>

      {isOpen && (
        <div
          className="absolute right-0 z-40 mt-2.5 w-[336px] max-w-[calc(100vw-2.5rem)] rounded-[20px] border border-[#dceae8] bg-white p-4 shadow-[0_18px_44px_rgba(15,23,42,0.14)]"
          role="dialog"
          aria-label="Choose date range and grouping"
        >
          {/* Header */}
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[14.5px] font-bold text-[#0f172a]">
                Analytics date range
              </h3>
              <p className="text-[12px] text-[#64748b]">
                Choose a period and how to group cash flow
              </p>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="mb-3.5 flex flex-wrap gap-1.5">
            {presets.map((preset) => {
              const selected =
                startDate === preset.start && endDate === preset.end
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePreset(preset)}
                  className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold transition cursor-pointer ${
                    selected
                      ? 'border-[#0f766e] bg-[#edf7f6] text-[#0d6e68]'
                      : 'border-[#e3eceb] bg-[#f8fbfb] text-[#334155] hover:bg-[#edf7f6]'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>

          {/* From / To Date Inputs */}
          <div className="mb-3.5 grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="cf-date-start"
                className="mb-1 block text-[11.5px] font-semibold text-[#475569]"
              >
                From
              </label>
              <input
                id="cf-date-start"
                type="date"
                value={startDate}
                onChange={(e) => handleStartChange(e.target.value)}
                className="w-full rounded-xl border border-[#d3e2e0] bg-white px-2.5 py-2 text-[12.5px] font-medium text-[#0f172a] outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
              />
            </div>

            <div>
              <label
                htmlFor="cf-date-end"
                className="mb-1 block text-[11.5px] font-semibold text-[#475569]"
              >
                To
              </label>
              <input
                id="cf-date-end"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => handleEndChange(e.target.value)}
                className="w-full rounded-xl border border-[#d3e2e0] bg-white px-2.5 py-2 text-[12.5px] font-medium text-[#0f172a] outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15"
              />
            </div>
          </div>

          {/* Smart Granularity Prompt */}
          <div className="mb-4 rounded-2xl border border-[#e6efee] bg-[#f5faf9] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#0f172a]">
                Group chart by
              </span>
              {isValidRange && (
                <span className="rounded-full bg-[#e0f2ef] px-2 py-0.5 text-[11px] font-semibold text-[#0d6e68]">
                  {dayCount} {dayCount === 1 ? 'day' : 'days'} · Best: {recommended}
                </span>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {GRANULARITY_OPTIONS.map((opt) => {
                const isSelected = granularity === opt.id
                const isSuggested = isValidRange && recommended === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGranularity(opt.id)}
                    title={opt.hint}
                    className={`relative rounded-xl border py-2 text-center text-[12.5px] font-semibold transition cursor-pointer ${
                      isSelected
                        ? 'border-[#0f766e] bg-[#0f766e] text-white shadow-sm'
                        : isSuggested
                          ? 'border-[#8bc9c3] bg-white text-[#0d6e68] hover:bg-[#edf7f6]'
                          : 'border-[#dceae8] bg-white text-[#334155] hover:bg-[#edf7f6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>

          {!isValidRange && (
            <p className="mb-3 text-[12px] font-medium text-[#b91c1c]">
              End date must be on or after the start date.
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-full border border-[#d3e2e0] bg-white px-4 py-1.5 text-[12.5px] font-semibold text-[#475569] transition hover:bg-[#f5faf9] hover:text-[#0f172a] cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              disabled={!isValidRange}
              onClick={handleApply}
              className="rounded-full bg-[#0f766e] px-5 py-1.5 text-[12.5px] font-semibold text-white shadow-sm transition hover:bg-[#0d6e68] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
