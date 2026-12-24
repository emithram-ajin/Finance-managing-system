import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { NavIcon } from '../layout/Icons'

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function formatCurrency(value) {
  return INR_FORMATTER.format(Number.isFinite(value) ? value : 0)
}

function computeBinary(left, right, operator) {
  switch (operator) {
    case '+':
      return left + right
    case '-':
      return left - right
    case '×':
      return left * right
    case '÷':
      return right === 0 ? 0 : left / right
    default:
      return right
  }
}

function formatDisplayNumber(num) {
  if (!Number.isFinite(num)) return '0'
  return Number(num.toPrecision(12)).toString()
}

function clampPosition(x, y, width, height) {
  const margin = 12
  const maxX = Math.max(margin, window.innerWidth - width - margin)
  const maxY = Math.max(margin, window.innerHeight - height - margin)
  return {
    x: Math.min(Math.max(margin, x), maxX),
    y: Math.min(Math.max(margin, y), maxY),
  }
}

export function FloatingCalculator({ onOpenNotes }) {
  const [isOpen, setIsOpen] = useState(false)
  const [mode, setMode] = useState('standard')

  // Dragging state
  const panelRef = useRef(null)
  const dragOffsetRef = useRef({ x: 0, y: 0 })
  const [position, setPosition] = useState(null)
  const [isDragging, setIsDragging] = useState(false)

  // Standard calculator state
  const [display, setDisplay] = useState('0')
  const [prevValue, setPrevValue] = useState(null)
  const [operator, setOperator] = useState(null)
  const [waitingForNext, setWaitingForNext] = useState(false)

  // GST calculator state
  const [gstAmount, setGstAmount] = useState('1000')
  const [gstRate, setGstRate] = useState('18')
  const [gstMode, setGstMode] = useState('include')

  const gstBreakdown = useMemo(() => {
    const amount = parseFloat(gstAmount) || 0
    const rate = parseFloat(gstRate) || 0

    if (gstMode === 'include') {
      const gst = (amount * rate) / 100
      return {
        baseAmount: amount,
        gstValue: gst,
        totalAmount: amount + gst,
      }
    }

    const base = rate === -100 ? 0 : amount / (1 + rate / 100)
    return {
      baseAmount: base,
      gstValue: amount - base,
      totalAmount: amount,
    }
  }, [gstAmount, gstRate, gstMode])

  const handleDigit = useCallback(
    (digit) => {
      if (waitingForNext) {
        setDisplay(digit)
        setWaitingForNext(false)
        return
      }
      setDisplay((prev) => (prev === '0' ? digit : prev + digit))
    },
    [waitingForNext],
  )

  const handleDecimal = useCallback(() => {
    if (waitingForNext) {
      setDisplay('0.')
      setWaitingForNext(false)
      return
    }
    setDisplay((prev) => (prev.includes('.') ? prev : `${prev}.`))
  }, [waitingForNext])

  const handleClear = useCallback(() => {
    setDisplay('0')
    setPrevValue(null)
    setOperator(null)
    setWaitingForNext(false)
  }, [])

  const handleToggleSign = useCallback(() => {
    setDisplay((prev) => {
      if (prev === '0') return '0'
      return prev.startsWith('-') ? prev.slice(1) : `-${prev}`
    })
  }, [])

  const handlePercent = useCallback(() => {
    setDisplay((prev) => formatDisplayNumber((parseFloat(prev) || 0) / 100))
  }, [])

  const handleBackspace = useCallback(() => {
    if (waitingForNext) return
    setDisplay((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)))
  }, [waitingForNext])

  const handleOperator = useCallback(
    (nextOp) => {
      const current = parseFloat(display) || 0
      if (prevValue === null) {
        setPrevValue(current)
      } else if (operator && !waitingForNext) {
        const result = computeBinary(prevValue, current, operator)
        setPrevValue(result)
        setDisplay(formatDisplayNumber(result))
      }
      setOperator(nextOp)
      setWaitingForNext(true)
    },
    [display, operator, prevValue, waitingForNext],
  )

  const handleEquals = useCallback(() => {
    if (operator === null || prevValue === null) return
    const current = parseFloat(display) || 0
    const result = computeBinary(prevValue, current, operator)
    setDisplay(formatDisplayNumber(result))
    setPrevValue(null)
    setOperator(null)
    setWaitingForNext(true)
  }, [display, operator, prevValue])

  const handleOpenNotes = () => {
    setIsOpen(false)
    onOpenNotes?.()
  }

  // Drag handlers (mouse + touch via Pointer Events)
  const handleDragStart = (event) => {
    if (event.target.closest('button')) return
    const panel = panelRef.current
    if (!panel) return

    const rect = panel.getBoundingClientRect()
    dragOffsetRef.current = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
    setPosition({ x: rect.left, y: rect.top })
    setIsDragging(true)
  }

  useEffect(() => {
    if (!isDragging) return

    const handlePointerMove = (event) => {
      const panel = panelRef.current
      if (!panel) return
      const rect = panel.getBoundingClientRect()
      const next = clampPosition(
        event.clientX - dragOffsetRef.current.x,
        event.clientY - dragOffsetRef.current.y,
        rect.width,
        rect.height,
      )
      setPosition(next)
    }

    const handlePointerUp = () => {
      setIsDragging(false)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
    }
  }, [isDragging])

  // Keep dragged panel inside viewport on resize
  useEffect(() => {
    if (!isOpen || !position) return

    const handleResize = () => {
      const panel = panelRef.current
      if (!panel) return
      const rect = panel.getBoundingClientRect()
      setPosition((prev) =>
        prev ? clampPosition(prev.x, prev.y, rect.width, rect.height) : null,
      )
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [isOpen, position])

  // Full keyboard support while calculator is open
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setIsOpen(false)
        return
      }

      if (mode !== 'standard') return

      const tag = event.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) {
        return
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return

      const { key } = event
      if (/^[0-9]$/.test(key)) {
        event.preventDefault()
        handleDigit(key)
      } else if (key === '.') {
        event.preventDefault()
        handleDecimal()
      } else if (key === '+') {
        event.preventDefault()
        handleOperator('+')
      } else if (key === '-') {
        event.preventDefault()
        handleOperator('-')
      } else if (key === '*' || key === 'x' || key === 'X') {
        event.preventDefault()
        handleOperator('×')
      } else if (key === '/') {
        event.preventDefault()
        handleOperator('÷')
      } else if (key === '%') {
        event.preventDefault()
        handlePercent()
      } else if (key === 'Enter' || key === '=') {
        event.preventDefault()
        handleEquals()
      } else if (key === 'Backspace') {
        event.preventDefault()
        handleBackspace()
      } else if (key === 'Delete' || key === 'c' || key === 'C') {
        event.preventDefault()
        handleClear()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    isOpen,
    mode,
    handleDigit,
    handleDecimal,
    handleOperator,
    handlePercent,
    handleEquals,
    handleBackspace,
    handleClear,
  ])

  const keyBtnClass =
    'flex h-12 items-center justify-center rounded-full border border-[#e3eceb] bg-white text-[15px] font-semibold text-[#0f172a] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:bg-[#f1f7f6] active:scale-[0.98] cursor-pointer'

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed right-6 bottom-5 z-50 inline-flex items-center gap-2 rounded-full border border-[#0f766e] bg-[#96d6d2] px-5 py-2.5 text-[14px] font-semibold text-[#0b2e2c] shadow-[0_8px_20px_rgba(15,118,110,0.22)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(15,118,110,0.28)] cursor-pointer"
      >
        <NavIcon name="calculator" />
        <span>Calculator</span>
      </button>
    )
  }

  const panelStyle = position
    ? { left: `${position.x}px`, top: `${position.y}px` }
    : { right: '20px', bottom: '20px' }

  return (
    <div
      ref={panelRef}
      style={panelStyle}
      className={`fixed z-50 w-[340px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100vh-1.5rem)] overflow-y-auto rounded-[24px] border border-[#dceae8] bg-white p-5 shadow-[0_20px_50px_rgba(15,23,42,0.16)] ${
        isDragging ? 'select-none shadow-[0_24px_60px_rgba(15,23,42,0.22)]' : ''
      }`}
      role="dialog"
      aria-label="Calculator"
    >
      {/* Draggable Header */}
      <div
        onPointerDown={handleDragStart}
        title="Drag to move calculator"
        className={`mb-4 flex items-center justify-between touch-none select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="flex items-center gap-2">
          <span
            className="grid grid-cols-2 gap-[3px] text-[#94a3b8]"
            aria-hidden="true"
          >
            <span className="h-1 w-1 rounded-full bg-current" />
            <span className="h-1 w-1 rounded-full bg-current" />
            <span className="h-1 w-1 rounded-full bg-current" />
            <span className="h-1 w-1 rounded-full bg-current" />
            <span className="h-1 w-1 rounded-full bg-current" />
            <span className="h-1 w-1 rounded-full bg-current" />
          </span>
          <h2 className="text-[18px] font-bold tracking-tight text-[#0f172a]">
            Calculator
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="rounded-full border border-[#d3e2e0] bg-white px-4 py-1.5 text-[13px] font-semibold text-[#0f172a] transition hover:bg-[#f5faf9] cursor-pointer"
        >
          Close
        </button>
      </div>

      {/* Mode Switch */}
      <div className="mb-4 inline-flex items-center rounded-full border border-[#e3eceb] bg-[#f1f7f6] p-1">
        <button
          type="button"
          onClick={() => setMode('standard')}
          className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition cursor-pointer ${
            mode === 'standard'
              ? 'border border-[#0f766e]/40 bg-[#8dd2ce] text-[#0b2e2c] shadow-sm'
              : 'text-[#334155] hover:text-[#0f172a]'
          }`}
        >
          Standard
        </button>
        <button
          type="button"
          onClick={() => setMode('gst')}
          className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition cursor-pointer ${
            mode === 'gst'
              ? 'border border-[#0f766e]/40 bg-[#8dd2ce] text-[#0b2e2c] shadow-sm'
              : 'text-[#334155] hover:text-[#0f172a]'
          }`}
        >
          GST
        </button>
      </div>

      {mode === 'standard' ? (
        <div className="rounded-[18px] border border-[#e6efee] bg-[#fafdfd] p-3.5">
          {/* Display */}
          <div className="mb-3.5 rounded-[14px] bg-gradient-to-r from-[#72c6c1] to-[#b5e4e1] px-4 py-3 text-right">
            <div className="text-[11px] font-semibold text-[#13403d]">
              {operator && prevValue !== null
                ? `${formatDisplayNumber(prevValue)} ${operator}`
                : 'Result'}
            </div>
            <div className="mt-0.5 truncate text-[28px] font-bold tracking-tight text-[#0b2726] tabular-nums">
              {display}
            </div>
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-4 gap-2.5">
            <button type="button" onClick={handleClear} className={keyBtnClass}>
              AC
            </button>
            <button type="button" onClick={handleToggleSign} className={keyBtnClass}>
              ±
            </button>
            <button type="button" onClick={handlePercent} className={keyBtnClass}>
              %
            </button>
            <button
              type="button"
              onClick={() => handleOperator('÷')}
              className={keyBtnClass}
            >
              ÷
            </button>

            <button type="button" onClick={() => handleDigit('7')} className={keyBtnClass}>
              7
            </button>
            <button type="button" onClick={() => handleDigit('8')} className={keyBtnClass}>
              8
            </button>
            <button type="button" onClick={() => handleDigit('9')} className={keyBtnClass}>
              9
            </button>
            <button
              type="button"
              onClick={() => handleOperator('×')}
              className={keyBtnClass}
            >
              ×
            </button>

            <button type="button" onClick={() => handleDigit('4')} className={keyBtnClass}>
              4
            </button>
            <button type="button" onClick={() => handleDigit('5')} className={keyBtnClass}>
              5
            </button>
            <button type="button" onClick={() => handleDigit('6')} className={keyBtnClass}>
              6
            </button>
            <button
              type="button"
              onClick={() => handleOperator('-')}
              className={keyBtnClass}
            >
              −
            </button>

            <button type="button" onClick={() => handleDigit('1')} className={keyBtnClass}>
              1
            </button>
            <button type="button" onClick={() => handleDigit('2')} className={keyBtnClass}>
              2
            </button>
            <button type="button" onClick={() => handleDigit('3')} className={keyBtnClass}>
              3
            </button>
            <button
              type="button"
              onClick={() => handleOperator('+')}
              className={keyBtnClass}
            >
              +
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              className={keyBtnClass}
              aria-label="Backspace"
            >
              ⌫
            </button>
            <button type="button" onClick={() => handleDigit('0')} className={keyBtnClass}>
              0
            </button>
            <button type="button" onClick={handleDecimal} className={keyBtnClass}>
              .
            </button>
            <button
              type="button"
              onClick={handleEquals}
              className="flex h-12 items-center justify-center rounded-full border border-[#0f766e]/40 bg-[#8dd2ce] text-[18px] font-bold text-[#0b2e2c] shadow-sm transition hover:bg-[#7bc7c2] active:scale-[0.98] cursor-pointer"
            >
              =
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5 rounded-[18px] border border-[#dceae8] bg-[#f4faf9] p-4">
          {/* Amount Input */}
          <div>
            <label
              htmlFor="calc-gst-amount"
              className="mb-1.5 block text-[13px] font-semibold text-[#0f172a]"
            >
              Amount (₹)
            </label>
            <input
              id="calc-gst-amount"
              type="number"
              min="0"
              step="any"
              value={gstAmount}
              onChange={(e) => setGstAmount(e.target.value)}
              className="w-full rounded-xl border border-[#b9d2cf] bg-white px-3.5 py-2.5 text-[15px] font-semibold text-[#0f172a] outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15 tabular-nums"
            />
          </div>

          {/* GST Rate Input */}
          <div>
            <label
              htmlFor="calc-gst-rate"
              className="mb-1.5 block text-[13px] font-semibold text-[#0f172a]"
            >
              GST rate %
            </label>
            <div className="relative">
              <input
                id="calc-gst-rate"
                type="number"
                min="0"
                step="any"
                value={gstRate}
                onChange={(e) => setGstRate(e.target.value)}
                className="w-full rounded-xl border border-[#b9d2cf] bg-white px-3.5 py-2.5 pr-9 text-[15px] font-semibold text-[#0f172a] outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/15 tabular-nums"
              />
              <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[14px] font-semibold text-[#64748b]">
                %
              </span>
            </div>
          </div>

          {/* Include / Exclude Options */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setGstMode('include')}
              className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition cursor-pointer ${
                gstMode === 'include'
                  ? 'border-[#0f766e] bg-[#edf7f6]'
                  : 'border-[#d3e2e0] bg-white hover:bg-[#fafdfd]'
              }`}
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  gstMode === 'include' ? 'border-[#0f766e]' : 'border-[#94a3b8]'
                }`}
              >
                {gstMode === 'include' && (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#0f766e]" />
                )}
              </span>
              <span>
                <span className="block text-[13.5px] font-bold text-[#0f172a]">
                  Include GST
                </span>
                <span className="block text-[12px] text-[#64748b]">
                  Add GST to the entered amount
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setGstMode('exclude')}
              className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition cursor-pointer ${
                gstMode === 'exclude'
                  ? 'border-[#0f766e] bg-[#edf7f6]'
                  : 'border-[#d3e2e0] bg-white hover:bg-[#fafdfd]'
              }`}
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  gstMode === 'exclude' ? 'border-[#0f766e]' : 'border-[#94a3b8]'
                }`}
              >
                {gstMode === 'exclude' && (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#0f766e]" />
                )}
              </span>
              <span>
                <span className="block text-[13.5px] font-bold text-[#0f172a]">
                  Exclude GST
                </span>
                <span className="block text-[12px] text-[#64748b]">
                  Find the amount before GST
                </span>
              </span>
            </button>
          </div>

          {/* Breakdown */}
          <div className="space-y-2 rounded-xl border border-[#dceae8] bg-[#edf7f6]/70 p-3.5 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-[#475569]">Amount before GST</span>
              <span className="font-semibold text-[#0f172a] tabular-nums">
                {formatCurrency(gstBreakdown.baseAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#475569]">GST ({gstRate || 0}%)</span>
              <span className="font-semibold text-[#0f172a] tabular-nums">
                {formatCurrency(gstBreakdown.gstValue)}
              </span>
            </div>
            <div className="border-t border-[#d5e6e4] pt-2 flex items-center justify-between text-[14px]">
              <span className="font-bold text-[#0f172a]">
                {gstMode === 'include'
                  ? 'Total including GST'
                  : 'Total excluding GST'}
              </span>
              <span className="font-extrabold text-[#0f172a] tabular-nums">
                {formatCurrency(
                  gstMode === 'include'
                    ? gstBreakdown.totalAmount
                    : gstBreakdown.baseAmount,
                )}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Footer action */}
      <button
        type="button"
        onClick={handleOpenNotes}
        className="mt-4 inline-flex items-center rounded-full border border-[#d3e2e0] bg-white px-4 py-2 text-[13px] font-semibold text-[#0f172a] transition hover:bg-[#f5faf9] cursor-pointer"
      >
        Open calculator notes
      </button>
    </div>
  )
}
