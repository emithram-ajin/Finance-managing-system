import { useEffect, useMemo, useState } from 'react'
import { createNote, getNotes, toggleNotePin } from '../../services/api'

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function formatTodayLabel() {
  const now = new Date()
  return `${String(now.getDate()).padStart(2, '0')} ${SHORT_MONTHS[now.getMonth()]} ${now.getFullYear()}`
}

function formatINR(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function computeOperation(a, b, op) {
  if (op === '+') return a + b
  if (op === '-') return a - b
  if (op === '×') return a * b
  if (op === '÷') return b === 0 ? 0 : a / b
  return b
}

export default function Calculator({ onNavigate }) {
  const [mode, setMode] = useState('standard')
  const [notes, setNotes] = useState([])

  useEffect(() => {
    let cancelled = false
    getNotes()
      .then((serverNotes) => {
        if (!cancelled && Array.isArray(serverNotes)) {
          setNotes(serverNotes)
        }
      })
      .catch(() => {
        // Keep local state when backend/DB is unavailable
      })
    return () => {
      cancelled = true
    }
  }, [])

  const [display, setDisplay] = useState('0')
  const [prevValue, setPrevValue] = useState(null)
  const [operator, setOperator] = useState(null)
  const [waitingForNext, setWaitingForNext] = useState(false)

  const [gstAmount, setGstAmount] = useState('1000')
  const [gstRate, setGstRate] = useState('18')
  const [gstMode, setGstMode] = useState('include')

  const [noteTitle, setNoteTitle] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const [pinToTop, setPinToTop] = useState(false)
  const [noteError, setNoteError] = useState('')

  const handleDigit = (digit) => {
    if (waitingForNext) {
      setDisplay(digit)
      setWaitingForNext(false)
      return
    }
    setDisplay((prev) => (prev === '0' ? digit : prev + digit))
  }

  const handleDecimal = () => {
    if (waitingForNext) {
      setDisplay('0.')
      setWaitingForNext(false)
      return
    }
    if (!display.includes('.')) {
      setDisplay((prev) => `${prev}.`)
    }
  }

  const handleClear = () => {
    setDisplay('0')
    setPrevValue(null)
    setOperator(null)
    setWaitingForNext(false)
  }

  const handleSignToggle = () => {
    const num = Number(display)
    if (!Number.isNaN(num) && num !== 0) {
      setDisplay(String(-num))
    }
  }

  const handlePercent = () => {
    const num = Number(display)
    if (!Number.isNaN(num)) {
      setDisplay(String(Number((num / 100).toFixed(8))))
    }
  }

  const handleBackspace = () => {
    if (waitingForNext) return
    setDisplay((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)))
  }

  const handleOperator = (nextOp) => {
    const current = Number(display)
    if (prevValue !== null && operator && !waitingForNext) {
      const result = computeOperation(prevValue, current, operator)
      const formatted = String(Number(result.toFixed(8)))
      setDisplay(formatted)
      setPrevValue(result)
    } else {
      setPrevValue(current)
    }
    setOperator(nextOp)
    setWaitingForNext(true)
  }

  const handleEquals = () => {
    if (prevValue === null || !operator) return
    const current = Number(display)
    const result = computeOperation(prevValue, current, operator)
    setDisplay(String(Number(result.toFixed(8))))
    setPrevValue(null)
    setOperator(null)
    setWaitingForNext(true)
  }

  const gstBreakdown = useMemo(() => {
    const amount = Math.max(0, Number(gstAmount) || 0)
    const rate = Math.max(0, Number(gstRate) || 0)

    if (gstMode === 'include') {
      const gst = (amount * rate) / 100
      return {
        beforeGst: amount,
        gstAmount: gst,
        total: amount + gst,
      }
    }

    const beforeGst = rate > 0 ? amount / (1 + rate / 100) : amount
    const gst = amount - beforeGst
    return {
      beforeGst,
      gstAmount: gst,
      total: amount,
    }
  }, [gstAmount, gstRate, gstMode])

  const sortedNotes = useMemo(() => {
    return [...notes]
      .sort((a, b) => {
        const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
        if (pinDiff !== 0) return pinDiff
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0
        return bTime - aTime
      })
      .slice(0, 5)
  }, [notes])

  const handleSaveNote = async (e) => {
    e.preventDefault()
    if (!noteBody.trim()) {
      setNoteError('Please enter a note before saving.')
      return
    }

    const payload = {
      title: noteTitle.trim() || 'Untitled note',
      body: noteBody.trim(),
      pinned: pinToTop,
    }

    try {
      const saved = await createNote(payload)
      if (saved) {
        setNotes((prev) => [saved, ...prev])
      }
    } catch {
      setNotes((prev) => [
        {
          id: `note-${Date.now()}`,
          ...payload,
          date: formatTodayLabel(),
        },
        ...prev,
      ])
    }

    setNoteTitle('')
    setNoteBody('')
    setPinToTop(false)
    setNoteError('')
  }

  const handleTogglePin = async (noteId) => {
    try {
      const updated = await toggleNotePin(noteId)
      if (updated) {
        setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)))
        return
      }
    } catch {
      // Fallback to local toggle when backend/DB is unavailable
    }
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, pinned: !n.pinned } : n))
    )
  }

  const keyBtnClass =
    'inline-flex h-[46px] cursor-pointer items-center justify-center rounded-full border border-[#e3eceb] bg-white text-[15px] font-semibold text-slate-900 transition-all hover:border-[#d3e2e0] hover:bg-[#f5faf9] active:scale-[0.97]'

  return (
    <div className="mx-auto w-full max-w-[1400px] pb-8">
      <header className="mb-[22px]">
        <p className="m-0 mb-1.5 text-xs font-bold tracking-[0.08em] text-[#0f766e] uppercase">
          FY 2026–27 · INR
        </p>
        <h1 className="m-0 text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-slate-900">
          Calculator
        </h1>
      </header>

      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(320px,460px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <div
            className="inline-flex items-center self-start rounded-full border border-[#e3eceb] bg-white p-1 shadow-xs"
            role="tablist"
            aria-label="Calculator mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'standard'}
              className={`h-9 cursor-pointer rounded-full border px-[18px] text-[13px] font-semibold transition-all ${
                mode === 'standard'
                  ? 'border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] text-[#063d38]'
                  : 'border-transparent bg-transparent text-slate-700'
              }`}
              onClick={() => setMode('standard')}
            >
              Standard
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'gst'}
              className={`h-9 cursor-pointer rounded-full border px-[18px] text-[13px] font-semibold transition-all ${
                mode === 'gst'
                  ? 'border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] text-[#063d38]'
                  : 'border-transparent bg-transparent text-slate-700'
              }`}
              onClick={() => setMode('gst')}
            >
              GST
            </button>
          </div>

          {mode === 'standard' ? (
            <section
              className="rounded-[20px] border border-[#e3eceb] bg-white p-[18px] shadow-[0_4px_20px_rgba(15,23,42,0.04)]"
              aria-label="Standard calculator"
            >
              <div className="mb-4 flex min-h-[92px] flex-col items-end justify-between rounded-[14px] bg-gradient-to-br from-[#8fd3ce] to-[#c9ebe8] px-5 py-4">
                <span className="text-xs font-semibold text-[#1e4e4a]">Result</span>
                <span className="min-h-4 text-xs text-[#2c625d]">
                  {prevValue !== null && operator ? `${prevValue} ${operator}` : ''}
                </span>
                <span className="break-all text-right text-[32px] font-bold leading-[1.15] text-slate-900">
                  {display}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                <button type="button" className={keyBtnClass} onClick={handleClear}>
                  AC
                </button>
                <button type="button" className={keyBtnClass} onClick={handleSignToggle}>
                  ±
                </button>
                <button type="button" className={keyBtnClass} onClick={handlePercent}>
                  %
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleOperator('÷')}>
                  ÷
                </button>

                <button type="button" className={keyBtnClass} onClick={() => handleDigit('7')}>
                  7
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleDigit('8')}>
                  8
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleDigit('9')}>
                  9
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleOperator('×')}>
                  ×
                </button>

                <button type="button" className={keyBtnClass} onClick={() => handleDigit('4')}>
                  4
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleDigit('5')}>
                  5
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleDigit('6')}>
                  6
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleOperator('-')}>
                  −
                </button>

                <button type="button" className={keyBtnClass} onClick={() => handleDigit('1')}>
                  1
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleDigit('2')}>
                  2
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleDigit('3')}>
                  3
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleOperator('+')}>
                  +
                </button>

                <button
                  type="button"
                  className={keyBtnClass}
                  onClick={handleBackspace}
                  aria-label="Backspace"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
                    <line x1="18" y1="9" x2="12" y2="15" />
                    <line x1="12" y1="9" x2="18" y2="15" />
                  </svg>
                </button>
                <button type="button" className={keyBtnClass} onClick={() => handleDigit('0')}>
                  0
                </button>
                <button type="button" className={keyBtnClass} onClick={handleDecimal}>
                  .
                </button>
                <button
                  type="button"
                  className="inline-flex h-[46px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] text-[15px] font-semibold text-[#063d38] transition-all hover:brightness-96 active:scale-[0.97]"
                  onClick={handleEquals}
                >
                  =
                </button>
              </div>
            </section>
          ) : (
            <section
              className="rounded-[22px] border border-[#e3eceb] bg-[#eaf5f3] p-[18px]"
              aria-label="GST calculator"
            >
              <div className="flex flex-col gap-3.5 rounded-[18px] border border-[#e3eceb] bg-white p-5">
                <div className="flex flex-col gap-[7px]">
                  <label htmlFor="gst-amount" className="text-[13px] font-semibold text-slate-900">
                    Amount (₹)
                  </label>
                  <input
                    id="gst-amount"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={gstAmount}
                    onChange={(e) => setGstAmount(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#d3e2e0] bg-white px-3.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none"
                    placeholder="0.00"
                  />
                </div>

                <div className="flex flex-col gap-[7px]">
                  <label htmlFor="gst-rate" className="text-[13px] font-semibold text-slate-900">
                    GST rate %
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="gst-rate"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      max="100"
                      step="0.1"
                      value={gstRate}
                      onChange={(e) => setGstRate(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#d3e2e0] bg-white pr-8 pl-3.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none"
                      placeholder="18"
                    />
                    <span className="pointer-events-none absolute right-3.5 text-sm font-semibold text-slate-700" aria-hidden="true">
                      %
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="GST calculation mode">
                  <div
                    role="radio"
                    aria-checked={gstMode === 'include'}
                    tabIndex={0}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-[13px] transition-colors ${
                      gstMode === 'include'
                        ? 'border-[#0f766e] bg-[#f0f9f8]'
                        : 'border-[#d3e2e0] bg-white'
                    }`}
                    onClick={() => setGstMode('include')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setGstMode('include')
                      }
                    }}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 ${
                        gstMode === 'include' ? 'border-[#0f766e]' : 'border-[#d3e2e0]'
                      }`}
                      aria-hidden="true"
                    >
                      {gstMode === 'include' && (
                        <span className="h-[9px] w-[9px] rounded-full bg-[#0f766e]" />
                      )}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Include GST</div>
                      <div className="mt-0.5 text-xs text-slate-500">Add GST to the entered amount</div>
                    </div>
                  </div>

                  <div
                    role="radio"
                    aria-checked={gstMode === 'exclude'}
                    tabIndex={0}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-[13px] transition-colors ${
                      gstMode === 'exclude'
                        ? 'border-[#0f766e] bg-[#f0f9f8]'
                        : 'border-[#d3e2e0] bg-white'
                    }`}
                    onClick={() => setGstMode('exclude')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setGstMode('exclude')
                      }
                    }}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 ${
                        gstMode === 'exclude' ? 'border-[#0f766e]' : 'border-[#d3e2e0]'
                      }`}
                      aria-hidden="true"
                    >
                      {gstMode === 'exclude' && (
                        <span className="h-[9px] w-[9px] rounded-full bg-[#0f766e]" />
                      )}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Exclude GST</div>
                      <div className="mt-0.5 text-xs text-slate-500">Find the amount before GST</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 rounded-[14px] bg-[#edf6f5] p-4">
                  <div className="flex items-center justify-between text-sm text-slate-700">
                    <span>Amount before GST</span>
                    <span>{formatINR(gstBreakdown.beforeGst)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-slate-700">
                    <span>GST ({Number(gstRate) || 0}%)</span>
                    <span>{formatINR(gstBreakdown.gstAmount)}</span>
                  </div>
                  <div className="my-0.5 h-px bg-[#d3e2e0]" />
                  <div className="flex items-center justify-between text-[15px] font-bold text-slate-900">
                    <span>
                      {gstMode === 'include' ? 'Total including GST' : 'Entered total'}
                    </span>
                    <span>{formatINR(gstBreakdown.total)}</span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        <section
          className="rounded-[20px] border border-[#e3eceb] bg-white p-[18px] shadow-[0_4px_20px_rgba(15,23,42,0.03)] sm:p-6"
          aria-labelledby="calc-notes-heading"
        >
          <div className="mb-[18px] flex flex-col items-start justify-between gap-3 sm:flex-row">
            <div>
              <h2 id="calc-notes-heading" className="m-0 mb-1 text-[19px] font-semibold text-slate-900">
                Calculator notes
              </h2>
              <p className="m-0 text-[13px] text-slate-500">
                Only you can see these notes. Pinned notes appear first.
              </p>
            </div>

            <button
              type="button"
              className="inline-flex h-9 cursor-pointer items-center whitespace-nowrap rounded-full border border-[#e3eceb] bg-white px-4 text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#d3e2e0] hover:bg-[#f5faf9]"
              onClick={() => {
                if (onNavigate) onNavigate('/finance/notes')
              }}
            >
              All notes
            </button>
          </div>

          <form className="flex flex-col gap-3.5" onSubmit={handleSaveNote} noValidate>
            <div className="flex flex-col gap-[7px]">
              <label htmlFor="calc-note-title" className="text-[13px] font-semibold text-slate-900">
                Title (optional)
              </label>
              <input
                id="calc-note-title"
                type="text"
                placeholder="e.g. GST calculation for December"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#d3e2e0] bg-white px-3.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="calc-note-body" className="text-[13px] font-semibold text-slate-900">
                Note
              </label>
              <textarea
                id="calc-note-body"
                placeholder="Write a reminder, a calculation, or a follow-up..."
                value={noteBody}
                onChange={(e) => {
                  setNoteBody(e.target.value)
                  if (noteError) setNoteError('')
                }}
                className={`min-h-[92px] w-full resize-y rounded-xl border bg-white px-3.5 py-3 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:outline-none ${
                  noteError
                    ? 'border-red-600 ring-3 ring-red-600/10'
                    : 'border-[#d3e2e0] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15'
                }`}
                aria-invalid={Boolean(noteError)}
              />
              {noteError && (
                <p className="m-0 text-xs font-medium text-red-600" role="alert">
                  {noteError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <label className="inline-flex cursor-pointer select-none items-center gap-2 text-[13px] text-slate-900">
                <input
                  type="checkbox"
                  checked={pinToTop}
                  onChange={(e) => setPinToTop(e.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[#0f766e]"
                />
                <span>Pin to the top</span>
              </label>

              <button
                type="submit"
                className="inline-flex h-[38px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-5 text-[13px] font-semibold text-[#063d38] hover:brightness-97"
              >
                Save note
              </button>
            </div>
          </form>

          <div className="my-5 mb-4 h-px bg-[#e3eceb]" />

          <div className="flex flex-col gap-3">
            {sortedNotes.length === 0 ? (
              <p className="m-0 text-[13px] text-slate-500">No calculator notes saved yet.</p>
            ) : (
              sortedNotes.map((note) => (
                <article
                  key={note.id}
                  className={`flex items-center justify-between gap-3.5 rounded-[14px] border px-4 py-3.5 ${
                    note.pinned
                      ? 'border-[#a9dad4] bg-[#f7fbfa]'
                      : 'border-[#e3eceb] bg-white'
                  }`}
                >
                  <div>
                    <h3 className="m-0 mb-0.5 text-sm font-semibold text-slate-900">
                      {note.title}
                    </h3>
                    <p className="m-0 mb-1.5 text-xs text-slate-500">{note.date}</p>
                    <p className="m-0 whitespace-pre-wrap text-[13px] text-slate-700">
                      {note.body}
                    </p>
                  </div>

                  <button
                    type="button"
                    className={`h-9 shrink-0 cursor-pointer rounded-full border px-4 text-[13px] font-semibold ${
                      note.pinned
                        ? 'border-[#0f766e] bg-[#0f766e] text-white'
                        : 'border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] text-[#063d38]'
                    }`}
                    onClick={() => handleTogglePin(note.id)}
                  >
                    {note.pinned ? 'Pinned' : 'Pin'}
                  </button>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
