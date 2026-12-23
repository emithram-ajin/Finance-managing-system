import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export function CustomSelect({
  id,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  hasError = false,
  size = 'md',
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const [menuStyle, setMenuStyle] = useState(null)

  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const generatedId = useId()
  const triggerId = id || generatedId
  const listboxId = `${triggerId}-listbox`

  const selectedIndex = options.findIndex((opt) => String(opt.value) === String(value))
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null

  const updateMenuPosition = () => {
    const triggerEl = triggerRef.current
    if (!triggerEl) return

    const rect = triggerEl.getBoundingClientRect()
    const estimatedHeight = Math.min(options.length * 38 + 14, 260)
    const spaceBelow = window.innerHeight - rect.bottom
    const openUpward = spaceBelow < estimatedHeight + 12 && rect.top > spaceBelow

    setMenuStyle({
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? window.innerHeight - rect.top + 6 : undefined,
      maxHeight: 260,
    })
  }

  useLayoutEffect(() => {
    if (!isOpen) return undefined
    updateMenuPosition()
    window.addEventListener('resize', updateMenuPosition)
    window.addEventListener('scroll', updateMenuPosition, true)
    return () => {
      window.removeEventListener('resize', updateMenuPosition)
      window.removeEventListener('scroll', updateMenuPosition, true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, options.length])

  useEffect(() => {
    if (!isOpen) return undefined

    const handlePointerDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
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

  const openMenu = () => {
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0)
    setIsOpen(true)
  }

  const handleSelectOption = (optionValue) => {
    onChange(optionValue)
    setIsOpen(false)
    triggerRef.current?.focus()
  }

  const handleKeyDown = (event) => {
    if (!isOpen) {
      if (
        event.key === 'Enter' ||
        event.key === ' ' ||
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp'
      ) {
        event.preventDefault()
        openMenu()
      }
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlightedIndex((prev) => (prev + 1) % options.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const opt = options[highlightedIndex]
      if (opt) {
        handleSelectOption(opt.value)
      }
    } else if (event.key === 'Tab') {
      setIsOpen(false)
    }
  }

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
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] border bg-white px-3 text-left font-medium text-slate-900 outline-none transition-all duration-150 ${sizeClass} ${stateClass}`}
        onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            !selectedOption ? 'text-slate-500 font-normal' : ''
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        <svg
          width={15}
          height={15}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`shrink-0 text-[#124f5d] transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {isOpen &&
        menuStyle &&
        createPortal(
          <ul
            ref={menuRef}
            id={listboxId}
            role="listbox"
            className="z-[120] m-0 list-none overflow-y-auto rounded-xl border border-[#d8e7ea] bg-white p-1.5 shadow-[0_12px_32px_rgba(15,23,42,0.1),0_2px_6px_rgba(15,23,42,0.04)]"
            style={menuStyle}
          >
            {options.map((opt, idx) => {
              const isSelected = String(opt.value) === String(value)
              const isHighlighted = idx === highlightedIndex
              const optionClass =
                isSelected && isHighlighted
                  ? 'bg-[#e2f4f2] text-[#0d6e68] font-semibold'
                  : isSelected
                    ? 'bg-[#edf7f6] text-[#0d6e68] font-semibold'
                    : isHighlighted
                      ? 'bg-[#f5fbfc] text-[#124f5d] font-medium'
                      : 'text-slate-700 font-medium hover:bg-[#f5fbfc] hover:text-[#124f5d]'

              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  className={`flex cursor-pointer select-none items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors duration-100 ${optionClass}`}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    handleSelectOption(opt.value)
                  }}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <svg
                      width={15}
                      height={15}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="shrink-0 text-[#0f766e]"
                      aria-hidden="true"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  )}
                </li>
              )
            })}
          </ul>,
          document.body,
        )}
    </div>
  )
}
