import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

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

function parseISODate(value) {
  if (!value || typeof value !== 'string') return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const date = new Date(year, month, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

function toISODate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDisplayDate(value) {
  const date = parseISODate(value)
  if (!date) return ''
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  return `${dd}/${mm}/${yyyy}`
}

export function CustomDatePicker({
  id,
  value,
  onChange,
  placeholder = 'dd/mm/yyyy',
  hasError = false,
  size = 'md',
  minDate = '',
  allowClear = true,
}) {
  const parsedValue = useMemo(() => parseISODate(value), [value])
  const [isOpen, setIsOpen] = useState(false)
  const [viewDate, setViewDate] = useState(() => {
    const base = parsedValue || new Date()
    return { year: base.getFullYear(), month: base.getMonth() }
  })
  const [popoverStyle, setPopoverStyle] = useState(null)

  const triggerRef = useRef(null)
  const popoverRef = useRef(null)
  const generatedId = useId()
  const triggerId = id || generatedId

  const updatePopoverPosition = () => {
    const triggerEl = triggerRef.current
    if (!triggerEl) return

    const rect = triggerEl.getBoundingClientRect()
    const popoverWidth = Math.max(rect.width, 286)
    const estimatedHeight = 332
    const spaceBelow = window.innerHeight - rect.bottom
    const openUpward = spaceBelow < estimatedHeight + 12 && rect.top > spaceBelow
    const maxLeft = Math.max(12, window.innerWidth - popoverWidth - 12)

    setPopoverStyle({
      position: 'fixed',
      left: Math.min(rect.left, maxLeft),
      width: popoverWidth,
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
    })
  }

  useLayoutEffect(() => {
    if (!isOpen) return undefined
    updatePopoverPosition()
    window.addEventListener('resize', updatePopoverPosition)
    window.addEventListener('scroll', updatePopoverPosition, true)
    return () => {
      window.removeEventListener('resize', updatePopoverPosition)
      window.removeEventListener('scroll', updatePopoverPosition, true)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return undefined

    const handlePointerDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        popoverRef.current?.contains(event.target)
      ) {
        return
      }
      setIsOpen(false)
    }

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  const openCalendar = () => {
    const base = parsedValue || new Date()
    setViewDate({ year: base.getFullYear(), month: base.getMonth() })
    setIsOpen(true)
  }

  const changeMonth = (delta) => {
    setViewDate((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewDate.year, viewDate.month, 1).getDay()
    const daysInMonth = new Date(viewDate.year, viewDate.month + 1, 0).getDate()
    const daysInPrevMonth = new Date(viewDate.year, viewDate.month, 0).getDate()

    const cells = []
    for (let i = firstDay - 1; i >= 0; i -= 1) {
      const day = daysInPrevMonth - i
      const date = new Date(viewDate.year, viewDate.month - 1, day)
      cells.push({ date, inMonth: false })
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const date = new Date(viewDate.year, viewDate.month, d)
      cells.push({ date, inMonth: true })
    }
    const remaining = 42 - cells.length
    for (let d = 1; d <= remaining; d += 1) {
      const date = new Date(viewDate.year, viewDate.month + 1, d)
      cells.push({ date, inMonth: false })
    }
    return cells
  }, [viewDate])

  const todayISO = toISODate(new Date())
  const displayValue = formatDisplayDate(value)

  const sizeClass =
    size === 'sm'
      ? 'h-[38px] text-[13.5px]'
      : size === 'lg'
        ? 'h-11 text-sm'
        : 'h-10 text-sm'

  const stateClass = hasError
    ? 'border-red-600'
    : isOpen
      ? 'border-[#0f766e] ring-[3px] ring-[#0f766e]/12 bg-white'
      : 'border-[#d3e2e0] hover:bg-[#f8fcfc] hover:border-[#b7d0cd] focus-visible:border-[#0f766e] focus-visible:ring-[3px] focus-visible:ring-[#0f766e]/12'

  return (
    <div className="relative w-full">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] border bg-white px-3 text-left font-medium text-slate-900 outline-none transition-all duration-150 ${sizeClass} ${stateClass}`}
        onClick={() => (isOpen ? setIsOpen(false) : openCalendar())}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            !displayValue ? 'font-normal text-slate-500' : ''
          }`}
        >
          {displayValue || placeholder}
        </span>

        <svg
          width={15}
          height={15}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-[#124f5d]"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>

      {isOpen &&
        popoverStyle &&
        createPortal(
          <div
            ref={popoverRef}
            data-custom-datepicker-popover="true"
            role="dialog"
            aria-label="Choose date"
            className="z-[130] rounded-xl border border-[#d8e7ea] bg-white p-3 shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.04)]"
            style={popoverStyle}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <button
                type="button"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-slate-600 transition-colors hover:border-[#d3e2e0] hover:bg-[#f5faf9] hover:text-slate-900"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                <svg
                  width={14}
                  height={14}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>

              <span className="text-[13.5px] font-bold text-slate-900">
                {MONTHS[viewDate.month]} {viewDate.year}
              </span>

              <button
                type="button"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-slate-600 transition-colors hover:border-[#d3e2e0] hover:bg-[#f5faf9] hover:text-slate-900"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                <svg
                  width={14}
                  height={14}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 text-center">
              {WEEKDAYS.map((day) => (
                <span
                  key={day}
                  className="py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400"
                >
                  {day}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {calendarDays.map(({ date, inMonth }) => {
                const iso = toISODate(date)
                const isDisabled = Boolean(minDate && iso < minDate)
                const isSelected = iso === value
                const isToday = iso === todayISO

                let cellClass =
                  'text-slate-700 hover:bg-[#f5fbfc] hover:text-[#124f5d]'
                if (!inMonth) {
                  cellClass = 'text-slate-300 hover:bg-slate-50'
                }
                if (isToday && !isSelected) {
                  cellClass =
                    'border border-[#67bdb7] bg-[#edf7f6] font-semibold text-[#0d6e68]'
                }
                if (isSelected) {
                  cellClass =
                    'bg-[#0f766e] font-semibold text-white hover:bg-[#0d6e68]'
                }
                if (isDisabled) {
                  cellClass = 'cursor-not-allowed text-slate-300 opacity-50'
                }

                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={isDisabled}
                    className={`flex h-8 w-full items-center justify-center rounded-lg text-[13px] transition-colors ${
                      isDisabled ? '' : 'cursor-pointer'
                    } ${cellClass}`}
                    onClick={() => {
                      if (isDisabled) return
                      onChange(iso)
                      setIsOpen(false)
                      triggerRef.current?.focus()
                    }}
                  >
                    {date.getDate()}
                  </button>
                )
              })}
            </div>

            <div
              className={`mt-2.5 flex items-center border-t border-[#e3eceb] pt-2 ${
                allowClear ? 'justify-between' : 'justify-end'
              }`}
            >
              {allowClear && (
                <button
                  type="button"
                  className="cursor-pointer rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                  onClick={() => {
                    onChange('')
                    setIsOpen(false)
                    triggerRef.current?.focus()
                  }}
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                disabled={Boolean(minDate && todayISO < minDate)}
                className="cursor-pointer rounded-md border-none bg-[#edf7f6] px-2.5 py-1 text-xs font-semibold text-[#0d6e68] transition-colors hover:bg-[#dcf0ee] disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => {
                  onChange(todayISO)
                  setIsOpen(false)
                  triggerRef.current?.focus()
                }}
              >
                Today
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
