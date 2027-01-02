import { useEffect, useRef, useState } from 'react'

export function ModernSelect({
  id,
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  disabled = false,
  error = '',
  helperText = '',
  required = false,
  compact = false,
  placement = 'bottom',
  searchable = false,
  searchPlaceholder = 'Search...',
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const containerRef = useRef(null)
  const searchInputRef = useRef(null)

  const selectedOption = options.find((opt) => opt.value === value)

  const filteredOptions = searchable && searchQuery.trim()
    ? options.filter((opt) => {
        const q = searchQuery.trim().toLowerCase()
        return (
          String(opt.label || '').toLowerCase().includes(q) ||
          String(opt.sublabel || '').toLowerCase().includes(q)
        )
      })
    : options

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
        setSearchQuery('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (isOpen && searchable) {
      searchInputRef.current?.focus()
    }
  }, [isOpen, searchable])

  const handleToggle = () => {
    if (disabled) return
    setIsOpen((prev) => {
      const next = !prev
      if (next) {
        setSearchQuery('')
        const idx = options.findIndex((o) => o.value === value)
        setHighlightedIndex(idx >= 0 ? idx : 0)
      }
      return next
    })
  }

  const handleSelect = (opt) => {
    onChange(opt.value)
    setIsOpen(false)
    setSearchQuery('')
  }

  const handleKeyDown = (e) => {
    if (disabled) return
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault()
        handleToggle()
      }
      return
    }

    if (e.key === 'Escape') {
      e.preventDefault()
      setIsOpen(false)
      setSearchQuery('')
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex((prev) => (prev + 1) % Math.max(filteredOptions.length, 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex((prev) =>
        prev <= 0 ? Math.max(filteredOptions.length - 1, 0) : prev - 1
      )
    } else if (
      e.key === 'Enter' &&
      highlightedIndex >= 0 &&
      filteredOptions[highlightedIndex]
    ) {
      e.preventDefault()
      handleSelect(filteredOptions[highlightedIndex])
    }
  }

  const triggerClasses = [
    'w-full flex items-center justify-between gap-2 text-left transition-all duration-150 border bg-white',
    compact
      ? 'h-[34px] px-2.5 rounded-[9px] text-[13px] min-w-[72px]'
      : 'h-11 px-3.5 rounded-xl text-sm',
    disabled
      ? 'bg-[#f7faf9] text-slate-500 border-[#d3e2e0] cursor-not-allowed opacity-80'
      : 'cursor-pointer hover:border-[#9ec4bf] hover:bg-[#fcfefe]',
    error
      ? 'border-red-600 ring-3 ring-red-600/10'
      : isOpen
      ? 'border-[#0f766e] ring-3 ring-[#0f766e]/15'
      : 'border-[#d3e2e0]',
    !selectedOption ? 'text-slate-500 font-normal' : 'text-slate-900 font-medium',
  ]
    .filter(Boolean)
    .join(' ')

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
          className={triggerClasses}
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-invalid={Boolean(error)}
        >
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <svg
            className={`shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-[#0f766e]' : 'text-slate-500'
            }`}
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {isOpen && (
          <div
            className={`absolute left-0 right-0 z-40 rounded-[14px] border border-[#d3e2e0] bg-white p-1.5 shadow-xl ${
              placement === 'top' ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]'
            }`}
          >
            {searchable && (
              <div className="mb-1.5 px-1 pt-0.5">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setHighlightedIndex(0)
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={searchPlaceholder}
                  className="h-9 w-full rounded-lg border border-[#d3e2e0] bg-[#f8fbfb] px-2.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <ul
              className="m-0 max-h-56 list-none overflow-y-auto p-0"
              role="listbox"
              aria-labelledby={id}
            >
              {filteredOptions.length === 0 ? (
                <li className="p-3 text-center text-[13px] text-slate-500">
                  {searchable && searchQuery.trim()
                    ? 'No matching options'
                    : 'No options available'}
                </li>
              ) : (
                filteredOptions.map((opt, index) => {
                  const isSelected = opt.value === value
                  const isHighlighted = index === highlightedIndex
                  return (
                    <li
                      key={opt.value}
                      role="option"
                      aria-selected={isSelected}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-[9px] px-[11px] py-[9px] text-sm transition-colors ${
                        isSelected
                          ? 'bg-[#edf7f6] font-semibold text-[#0d6e68]'
                          : isHighlighted
                          ? 'bg-[#f5faf9] text-slate-900'
                          : 'text-slate-900'
                      }`}
                      onMouseEnter={() => setHighlightedIndex(index)}
                      onClick={() => handleSelect(opt)}
                    >
                      <div className="flex flex-col gap-0.5">
                        <span>{opt.label}</span>
                        {opt.sublabel && (
                          <span className="text-xs text-slate-500">{opt.sublabel}</span>
                        )}
                      </div>
                      {isSelected && (
                        <svg
                          className="shrink-0 text-[#0f766e]"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </li>
                  )
                })
              )}
            </ul>
          </div>
        )}
      </div>

      {error ? (
        <p className="m-0 text-xs font-medium leading-snug text-red-600" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="m-0 text-xs leading-snug text-slate-500">{helperText}</p>
      ) : null}
    </div>
  )
}
