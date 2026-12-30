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

export default function Notes() {
  const [notes, setNotes] = useState([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [pinToTop, setPinToTop] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getNotes()
      .then((serverNotes) => {
        if (!cancelled && Array.isArray(serverNotes)) {
          setNotes(serverNotes)
        }
      })
      .catch(() => {
        // Keep empty/local state when backend/DB is unavailable
      })
    return () => {
      cancelled = true
    }
  }, [])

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

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!body.trim()) {
      setError('Please enter a note before saving.')
      return
    }

    const payload = {
      title: title.trim() || 'Untitled note',
      body: body.trim(),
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

    setTitle('')
    setBody('')
    setPinToTop(false)
    setError('')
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

  return (
    <div className="mx-auto w-full max-w-[1400px] pb-8">
      <header className="mb-[22px]">
        <p className="m-0 mb-1.5 text-xs font-bold tracking-[0.08em] text-[#0f766e] uppercase">
          FY 2026–27 · INR
        </p>
        <h1 className="m-0 text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-slate-900">
          Notes
        </h1>
      </header>

      <section
        className="rounded-[20px] border border-[#e3eceb] bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.03)] sm:p-7"
        aria-labelledby="my-notes-heading"
      >
        <h2 id="my-notes-heading" className="m-0 mb-1 text-xl font-semibold text-slate-900">
          My notes
        </h2>
        <p className="m-0 mb-5 text-sm text-slate-500">
          Only you can see these notes. Pinned notes appear first.
        </p>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-[7px]">
            <label htmlFor="notes-title" className="text-[13px] font-semibold text-slate-900">
              Title (optional)
            </label>
            <input
              id="notes-title"
              type="text"
              placeholder="e.g. GST calculation for December"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#d3e2e0] bg-white px-3.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-[7px]">
            <label htmlFor="notes-body" className="text-[13px] font-semibold text-slate-900">
              Note
            </label>
            <textarea
              id="notes-body"
              placeholder="Write a reminder, a calculation, or a follow-up..."
              value={body}
              onChange={(e) => {
                setBody(e.target.value)
                if (error) setError('')
              }}
              className={`min-h-[104px] w-full resize-y rounded-xl border bg-white px-3.5 py-3 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:outline-none ${
                error
                  ? 'border-red-600 ring-3 ring-red-600/10'
                  : 'border-[#d3e2e0] hover:border-[#9ec4bf] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15'
              }`}
              aria-invalid={Boolean(error)}
            />
            {error && (
              <p className="m-0 text-xs font-medium text-red-600" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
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
              className="inline-flex h-[40px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-5 text-[13px] font-semibold text-[#063d38] shadow-xs transition-all hover:brightness-97 active:translate-y-px"
            >
              Save note
            </button>
          </div>
        </form>

        <div className="my-6 h-px bg-[#e3eceb]" />

        <div className="flex flex-col gap-3">
          {sortedNotes.length === 0 ? (
            <p className="m-0 text-sm text-slate-500">No notes saved yet.</p>
          ) : (
            sortedNotes.map((note) => (
              <article
                key={note.id}
                className={`flex flex-col items-start justify-between gap-3.5 rounded-[14px] border px-4 py-4 transition-colors sm:flex-row sm:items-center ${
                  note.pinned
                    ? 'border-[#9ecfc9] bg-[#eff8f6]'
                    : 'border-[#e3eceb] bg-white'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <h3 className="m-0 mb-0.5 text-[15px] font-semibold text-slate-900">
                    {note.title}
                  </h3>
                  <p className="m-0 mb-2 text-xs text-slate-500">
                    {note.pinned ? `Pinned · ${note.date}` : note.date}
                  </p>
                  <p className="m-0 whitespace-pre-wrap text-[13.5px] text-slate-700">
                    {note.body}
                  </p>
                </div>

                <button
                  type="button"
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-4 text-[13px] font-semibold text-[#063d38] transition-all hover:brightness-97"
                  onClick={() => handleTogglePin(note.id)}
                >
                  {note.pinned ? 'Unpin' : 'Pin'}
                </button>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
