import { useCallback, useEffect, useMemo, useState } from 'react'
import { ModernSelect } from '../../components/ui/ModernSelect'
import { getActivityLogs, logClientActivity } from '../../services/activityLogService'

const PAGE_SIZE = 20

const DEFAULT_ACTIONS = ['Created', 'Updated', 'Deleted', 'Login', 'FailedLogin', 'Logout', 'Exported']

function formatTimestamp(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return String(isoString)
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(date) + ' IST'
}

function downloadActivityCSV(rows) {
  const headers = ['Action', 'Record', 'Resource', 'User', 'Timestamp']
  const escape = (val) => {
    const str = String(val ?? '')
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str
  }
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      [r.action, r.record, r.resource, r.userEmail, r.timestamp].map(escape).join(',')
    ),
  ].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', 'activity-log.csv')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function ActivityLogPage() {
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [actionFilter, setActionFilter] = useState('all')
  const [resourceFilter, setResourceFilter] = useState('all')
  const [expandedIds, setExpandedIds] = useState({})
  const [currentPage, setCurrentPage] = useState(1)

  const [events, setEvents] = useState([])
  const [totalEvents, setTotalEvents] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [availableResources, setAvailableResources] = useState([])
  const [availableActions, setAvailableActions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  const triggerRefresh = useCallback(() => {
    setIsLoading(true)
    setRefreshTick((t) => t + 1)
  }, [])

  useEffect(() => {
    let cancelled = false

    getActivityLogs({
      page: currentPage,
      limit: PAGE_SIZE,
      search: appliedSearch,
      action: actionFilter,
      resource: resourceFilter,
    })
      .then((data) => {
        if (cancelled) return
        const rows = (data?.events || []).map((evt) => ({
          ...evt,
          timestamp: formatTimestamp(evt.timestamp),
        }))
        setEvents(rows)
        setTotalEvents(data?.total ?? rows.length)
        setTotalPages(data?.totalPages ?? 1)
        setAvailableResources(data?.resources || [])
        setAvailableActions(data?.actions || [])
        setErrorMessage('')
        if (rows.length > 0) {
          setExpandedIds((prev) =>
            Object.keys(prev).length === 0 ? { [rows[0].id]: true } : prev
          )
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setErrorMessage(error.message || 'Unable to load activity log.')
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [currentPage, appliedSearch, actionFilter, resourceFilter, refreshTick])

  const actionOptions = useMemo(() => {
    const merged = Array.from(new Set([...DEFAULT_ACTIONS, ...availableActions]))
    return [
      { value: 'all', label: 'All actions' },
      ...merged.map((a) => ({ value: a, label: a })),
    ]
  }, [availableActions])

  const resourceOptions = useMemo(() => {
    return [
      { value: 'all', label: 'All resources' },
      ...availableResources.map((r) => ({ value: r, label: r })),
    ]
  }, [availableResources])

  const safePage = Math.min(currentPage, totalPages)

  const toggleDetails = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleApplySearch = (e) => {
    e?.preventDefault()
    setAppliedSearch(searchInput)
    setCurrentPage(1)
  }

  const handleResetFilters = () => {
    setSearchInput('')
    setAppliedSearch('')
    setActionFilter('all')
    setResourceFilter('all')
    setCurrentPage(1)
  }

  return (
    <section className="mx-auto max-w-[1200px]">
      <header className="mb-5">
        <p className="m-0 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
          FY 2026–27 · INR
        </p>
        <h1 className="my-1.5 text-[31px] font-bold leading-[1.15] tracking-[-0.025em] text-slate-900">
          Activity log
        </h1>
      </header>

      <div className="rounded-[20px] border border-[#e3eceb] bg-white p-4 shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
        <form onSubmit={handleApplySearch} className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by user or record"
              className="h-11 w-full rounded-xl border border-[#d3e2e0] bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f766e] focus:outline-none focus:ring-3 focus:ring-[#0f766e]/15"
            />
          </div>

          <button
            type="submit"
            aria-label="Apply search"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#d3e2e0] bg-white text-slate-700 transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Refresh activity log"
            onClick={triggerRefresh}
            disabled={isLoading}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#d3e2e0] bg-white text-slate-700 transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9] disabled:opacity-50"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={isLoading ? 'animate-spin' : ''} aria-hidden="true">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Export CSV"
            onClick={() => {
              downloadActivityCSV(events)
              logClientActivity({
                action: 'Exported',
                resource: 'Activity log',
                record: 'activity-log.csv',
                after: {
                  exportedRows: events.length,
                  filters: {
                    search: appliedSearch || null,
                    action: actionFilter,
                    resource: resourceFilter,
                  },
                },
              })
            }}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#d3e2e0] bg-white text-slate-700 transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </button>
        </form>

        <div className="mt-3 rounded-xl border border-[#e3eceb] bg-[#f8fbfb]">
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-[13px] font-semibold text-slate-700"
          >
            <span className="inline-flex items-center gap-2">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="7" y1="12" x2="17" y2="12" />
                <line x1="10" y1="18" x2="14" y2="18" />
              </svg>
              Filters
            </span>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`transition-transform duration-150 ${filtersOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {filtersOpen && (
            <div className="grid grid-cols-1 gap-3 border-t border-[#e3eceb] p-4 sm:grid-cols-3 sm:items-end">
              <ModernSelect
                id="activity-action-filter"
                label="Action"
                value={actionFilter}
                onChange={(val) => {
                  setActionFilter(val)
                  setCurrentPage(1)
                }}
                options={actionOptions}
              />
              <ModernSelect
                id="activity-resource-filter"
                label="Resource"
                value={resourceFilter}
                onChange={(val) => {
                  setResourceFilter(val)
                  setCurrentPage(1)
                }}
                options={resourceOptions}
              />
              <div className="flex justify-start sm:justify-end">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="h-11 cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-4 text-[13px] font-semibold text-slate-700 hover:bg-[#f5faf9]"
                >
                  Clear filters
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMessage}
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-[20px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
        <div className="border-b border-[#edf3f2] px-6 py-3.5 text-[12.5px] font-medium text-slate-500">
          {totalEvents} {totalEvents === 1 ? 'event' : 'events'}
        </div>

        {isLoading && events.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Loading activity log...
          </div>
        ) : events.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No activity events match your filters.
          </div>
        ) : (
          <div className="divide-y divide-[#edf3f2]">
            {events.map((evt) => {
              const isExpanded = Boolean(expandedIds[evt.id])
              return (
                <div key={evt.id} className="px-6 py-4">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#edf2f3] px-2 py-0.5 text-[11.5px] font-semibold text-slate-700">
                          {evt.action}
                        </span>
                        <span className="text-[13.5px] font-semibold text-slate-900">
                          {evt.record}
                        </span>
                      </div>
                      <p className="mt-1 mb-0 text-[12.5px] text-slate-500">
                        {evt.resource} · {evt.userEmail}
                      </p>
                    </div>

                    <span className="whitespace-nowrap text-[12px] text-slate-400">
                      {evt.timestamp}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleDetails(evt.id)}
                    aria-expanded={isExpanded}
                    className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] font-semibold text-slate-700 hover:text-[#0f766e]"
                  >
                    <span className="text-[10px] leading-none">
                      {isExpanded ? '▼' : '▶'}
                    </span>
                    Change details
                  </button>

                  {isExpanded && (
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-[#e3eceb] bg-[#f7faf9] p-3.5">
                        <p className="mt-0 mb-2 text-[12px] font-semibold text-slate-700">
                          Before
                        </p>
                        <pre className="m-0 overflow-x-auto font-mono text-[11.5px] leading-[1.55] text-slate-700">
                          {evt.before ? JSON.stringify(evt.before, null, 2) : '—'}
                        </pre>
                      </div>

                      <div className="rounded-xl border border-[#e3eceb] bg-[#f7faf9] p-3.5">
                        <p className="mt-0 mb-2 text-[12px] font-semibold text-slate-700">
                          After
                        </p>
                        <pre className="m-0 overflow-x-auto font-mono text-[11.5px] leading-[1.55] text-slate-700">
                          {evt.after ? JSON.stringify(evt.after, null, 2) : '—'}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <span className="text-[13px] font-medium text-slate-500">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-4 py-1.5 text-[13px] font-semibold text-slate-700 transition-colors hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-4 py-1.5 text-[13px] font-semibold text-slate-700 transition-colors hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Next
          </button>
        </div>

        <span className="text-[12.5px] text-slate-500">
          Showing {totalEvents === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
          {Math.min(safePage * PAGE_SIZE, totalEvents)} of{' '}
          {totalEvents}
        </span>
      </div>
    </section>
  )
}

export default ActivityLogPage
