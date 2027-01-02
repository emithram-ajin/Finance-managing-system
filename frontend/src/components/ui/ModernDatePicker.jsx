import { useEffect, useMemo, useRef, useState } from 'react'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function parseISODate(iso) {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

function toISODate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDisplayDate(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return ''
  return `${d}-${m}-${y}`
}

export function ModernDatePicker({
  id,
  label,
  value,
  onChange,
  error = '',
  required = false,
  maxDate = '',
}) {
  const selectedDate = parseISODate(value)
  const today = new Date()

  const [isOpen, setIsOpen] = useState(false)
  const [viewYear, setViewYear] = useState(
    selectedDate ? selectedDate.getFullYear() : today.getFullYear()
  )
  const [viewMonth, setViewMonth] = useState(
    selectedDate ? selectedDate.getMonth() : today.getMonth()
  )

  const containerRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay()
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate()

    const cells = []
    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push({
        day: daysInPrevMonth - i,
        date: new Date(viewYear, viewMonth - 1, daysInPrevMonth - i),
        outside: true,
      })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        date: new Date(viewYear, viewMonth, d),
        outside: false,
      })
    }
    const remaining = 42 - cells.length
    for (let d = 1; d <= remaining; d++) {
      cells.push({
        day: d,
        date: new Date(viewYear, viewMonth + 1, d),
        outside: true,
      })
    }
    return cells
  }, [viewYear, viewMonth])

  const handleToggle = () => {
    setIsOpen((prev) => {
      if (!prev && selectedDate) {
        setViewYear(selectedDate.getFullYear())
        setViewMonth(selectedDate.getMonth())
      }
      return !prev
    })
  }

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const handlePickDay = (date) => {
    onChange(toISODate(date))
    setIsOpen(false)
  }

  const handleSelectToday = () => {
    const now = new Date()
    onChange(toISODate(now))
    setViewYear(now.getFullYear())
    setViewMonth(now.getMonth())
    setIsOpen(false)
  }

  const todayISO = toISODate(today)

  return (
    <div className="flex flex-col gap-[7px]" ref={containerRef}>
      {label && (
        <label htmlFor={id} className="text-[13px] font-semibold text-slate-900">
          {label}
          {required && <span className="text-red-600" aria-hidden="true"> *</span>}
        </label>
      )}

      <div className="relative w-full">
        <button
          id={id}
          type="button"
          className={`flex h-11 w-full cursor-pointer items-center justify-between rounded-xl border bg-white px-3.5 text-sm transition-all duration-150 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus-visible:outline-none ${
            error
              ? 'border-red-600 ring-3 ring-red-600/10'
              : isOpen
              ? 'border-[#0f766e] ring-3 ring-[#0f766e]/15'
              : 'border-[#d3e2e0]'
          } ${!value ? 'font-normal text-slate-500' : 'font-medium text-slate-900'}`}
          onClick={handleToggle}
          aria-expanded={isOpen}
          aria-invalid={Boolean(error)}
        >
          <span>{value ? formatDisplayDate(value) : 'DD-MM-YYYY'}</span>
          <svg
            className="shrink-0 text-slate-700"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </button>

        {isOpen && (
          <div
            className="absolute left-0 min-[481px]:left-auto min-[481px]:right-0 top-[calc(100%+6px)] z-45 w-[296px] rounded-2xl border border-[#d3e2e0] bg-white p-3.5 shadow-xl"
            role="dialog"
            aria-label="Choose date"
          >
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                className="inline-flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-lg border border-[#e3eceb] bg-white text-slate-700 transition-colors hover:bg-[#edf7f6] hover:text-[#0f766e]"
                onClick={goPrevMonth}
                aria-label="Previous month"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>

              <span className="text-sm font-semibold text-slate-900">
                {MONTHS[viewMonth]} {viewYear}
              </span>

              <button
                type="button"
                className="inline-flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-lg border border-[#e3eceb] bg-white text-slate-700 transition-colors hover:bg-[#edf7f6] hover:text-[#0f766e]"
                onClick={goNextMonth}
                aria-label="Next month"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            <div className="mb-1.5 grid grid-cols-7 text-center text-[11px] font-semibold text-slate-500">
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {calendarDays.map((cell) => {
                const cellISO = toISODate(cell.date)
                const isSelected = cellISO === value
                const isToday = cellISO === todayISO
                const isDisabled = Boolean(maxDate && cellISO > maxDate)

                return (
                  <button
                    key={cellISO}
                    type="button"
                    disabled={isDisabled}
                    className={`h-[34px] rounded-[9px] text-[13px] transition-colors ${
                      isDisabled
                        ? 'cursor-not-allowed border-none bg-transparent font-medium text-slate-300 opacity-50'
                        : isSelected
                        ? 'cursor-pointer border-none bg-[#0f766e] font-semibold text-white hover:bg-[#0d6e68]'
                        : isToday
                        ? 'cursor-pointer border border-[#0f766e] bg-transparent font-semibold text-[#0f766e] hover:bg-[#f5faf9]'
                        : cell.outside
                        ? 'cursor-pointer border-none bg-transparent font-medium text-slate-300 hover:bg-[#f5faf9] hover:text-[#0f766e]'
                        : 'cursor-pointer border-none bg-transparent font-medium text-slate-900 hover:bg-[#f5faf9] hover:text-[#0f766e]'
                    }`}
                    onClick={() => {
                      if (!isDisabled) handlePickDay(cell.date)
                    }}
                  >
                    {cell.day}
                  </button>
                )
              })}
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t border-[#e3eceb] pt-2.5">
              <button
                type="button"
                className="cursor-pointer rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-[#0f766e] hover:bg-[#edf7f6]"
                onClick={handleSelectToday}
              >
                Today
              </button>
              <button
                type="button"
                className="cursor-pointer rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-[#edf7f6]"
                onClick={() => setIsOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="m-0 text-xs font-medium leading-snug text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
