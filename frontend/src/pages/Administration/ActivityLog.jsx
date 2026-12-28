import { useMemo, useState } from 'react'
import { ModernSelect } from '../../components/ui/ModernSelect'

const PAGE_SIZE = 20

const INITIAL_EVENTS = [
  {
    id: 'evt-1',
    action: 'Created',
    record: 'test',
    resource: 'Category groups',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '28 Dec 2026, 10:58 am IST',
    before: null,
    after: {
      id: 'e3a9db5e-b517-497f-8495-9364d99ec4af',
      kind: 'expense',
      name: 'test',
      company: '3f666208-c8c4-48d8-abc5-a22935fdf0a',
      nameKey: 'test',
      archived: null,
      createdAt: '2026-12-28T05:28:39.325Z',
      createdBy: {
        value: 'b0d32d1d-6054-454f-8d41-27cdada64bf8',
        relationTo: 'users',
      },
      updatedAt: '2026-12-28T05:28:39.325Z',
    },
  },
  {
    id: 'evt-2',
    action: 'Created',
    record: 'sreenandhana',
    resource: 'Salespeople & BDOs',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '28 Dec 2026, 10:14 am IST',
    before: null,
    after: { name: 'sreenandhana', role: 'BDO', status: 'active' },
  },
  {
    id: 'evt-3',
    action: 'Created',
    record: 'sreehari',
    resource: 'Salespeople & BDOs',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '28 Dec 2026, 10:14 am IST',
    before: null,
    after: { name: 'sreehari', role: 'Salesperson', status: 'active' },
  },
  {
    id: 'evt-4',
    action: 'Created',
    record: '74920954-a73d-40b6-8bc4-85bfae713ac6',
    resource: 'Payroll',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '28 Dec 2026, 9:57 am IST',
    before: null,
    after: { period: 'Dec 2026', totalNetPay: 45000, currency: 'INR' },
  },
  {
    id: 'evt-5',
    action: 'Created',
    record: 'sreehari',
    resource: 'Staff',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '23 Dec 2026, 10:50 am IST',
    before: null,
    after: { name: 'sreehari', department: 'Sales', active: true },
  },
  {
    id: 'evt-6',
    action: 'Created',
    record: 'Anusuya T',
    resource: 'Category groups',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '22 Dec 2026, 4:25 pm IST',
    before: null,
    after: { kind: 'income', name: 'Anusuya T' },
  },
  {
    id: 'evt-7',
    action: 'Created',
    record: 'ESI',
    resource: 'Categories',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '21 Dec 2026, 12:53 pm IST',
    before: null,
    after: { kind: 'expense', name: 'ESI', group: 'employee' },
  },
  {
    id: 'evt-8',
    action: 'Created',
    record: 'employee',
    resource: 'Category groups',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '21 Dec 2026, 12:52 pm IST',
    before: null,
    after: { kind: 'income', name: 'employee' },
  },
  {
    id: 'evt-9',
    action: 'Created',
    record: 'DIRECTORS TRAVEL',
    resource: 'Category groups',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '21 Dec 2026, 10:33 am IST',
    before: null,
    after: { kind: 'expense', name: 'DIRECTORS TRAVEL' },
  },
  {
    id: 'evt-10',
    action: 'Created',
    record: 'TRAVEL',
    resource: 'Category groups',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '21 Dec 2026, 10:32 am IST',
    before: null,
    after: { kind: 'income', name: 'TRAVEL' },
  },
  {
    id: 'evt-11',
    action: 'Created',
    record: 'e1cf0636-6d56-4298-a815-cc3f0c80ffd0',
    resource: 'Bank accounts',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 6:50 pm IST',
    before: null,
    after: { bankName: 'South Indian', nickname: 'SIB' },
  },
  {
    id: 'evt-12',
    action: 'Created',
    record: '79514cd0-6ff1-445d-8e6b-75b10dc9592c',
    resource: 'Bank accounts',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 6:49 pm IST',
    before: null,
    after: { bankName: 'KOTAK MAHINDHRA', nickname: 'KOTAK' },
  },
  {
    id: 'evt-13',
    action: 'Created',
    record: 'f5c7f5a9-624c-4c87-8c29-e2a82f504277',
    resource: 'Bank accounts',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 6:49 pm IST',
    before: null,
    after: { bankName: 'hdfc', nickname: 'HDFC' },
  },
  {
    id: 'evt-14',
    action: 'Created',
    record: '9af6fca6-50a5-41d3-a91e-20e023497ca5',
    resource: 'Day closures',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 6:36 pm IST',
    before: null,
    after: { date: '2026-12-19', closingCash: 1000 },
  },
  {
    id: 'evt-15',
    action: 'Created',
    record: '7f7a5dce-05e1-4b50-972e-7c0315ce2d0b',
    resource: 'Cash entries',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 5:39 pm IST',
    before: null,
    after: { type: 'expense', amount: 1000, description: 'uuu' },
  },
  {
    id: 'evt-16',
    action: 'Created',
    record: 'Aneesha',
    resource: 'Categories',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 5:38 pm IST',
    before: null,
    after: { kind: 'expense', name: 'Aneesha', group: 'Anusuya T' },
  },
  {
    id: 'evt-17',
    action: 'Created',
    record: 'Anusuya T',
    resource: 'Category groups',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 5:37 pm IST',
    before: null,
    after: { kind: 'expense', name: 'Anusuya T' },
  },
  {
    id: 'evt-18',
    action: 'Created',
    record: 'd905a967-694f-4d74-aa29-c62a78512d46',
    resource: 'Cash entries',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 5:34 pm IST',
    before: null,
    after: { type: 'income', amount: 2000, description: 'opening cash' },
  },
  {
    id: 'evt-19',
    action: 'Created',
    record: 'vvvv',
    resource: 'Categories',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 5:27 pm IST',
    before: null,
    after: { kind: 'income', name: 'vvvv', group: 'Aparna' },
  },
  {
    id: 'evt-20',
    action: 'Created',
    record: 'Aparna',
    resource: 'Category groups',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 5:27 pm IST',
    before: null,
    after: { kind: 'income', name: 'Aparna' },
  },
  {
    id: 'evt-21',
    action: 'Updated',
    record: 'test pdf',
    resource: 'Company settings',
    userEmail: 'estaenterprises@gmail.com',
    timestamp: '19 Dec 2026, 5:20 pm IST',
    before: { invoicePrefix: 'INV-0' },
    after: { invoicePrefix: 'INV' },
  },
]

const ACTION_OPTIONS = [
  { value: 'all', label: 'All actions' },
  { value: 'Created', label: 'Created' },
  { value: 'Updated', label: 'Updated' },
  { value: 'Deleted', label: 'Deleted' },
]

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
  const [expandedIds, setExpandedIds] = useState({ 'evt-1': true })
  const [currentPage, setCurrentPage] = useState(1)

  const resourceOptions = useMemo(() => {
    const unique = Array.from(new Set(INITIAL_EVENTS.map((e) => e.resource)))
    return [
      { value: 'all', label: 'All resources' },
      ...unique.map((r) => ({ value: r, label: r })),
    ]
  }, [])

  const filteredEvents = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase()
    return INITIAL_EVENTS.filter((evt) => {
      if (actionFilter !== 'all' && evt.action !== actionFilter) return false
      if (resourceFilter !== 'all' && evt.resource !== resourceFilter) return false
      if (q) {
        const hay = `${evt.record} ${evt.resource} ${evt.userEmail} ${evt.action}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [appliedSearch, actionFilter, resourceFilter])

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedEvents = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredEvents.slice(start, start + PAGE_SIZE)
  }, [filteredEvents, safePage])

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
            aria-label="Export CSV"
            onClick={() => downloadActivityCSV(filteredEvents)}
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
                options={ACTION_OPTIONS}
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

      <div className="mt-4 overflow-hidden rounded-[20px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
        <div className="border-b border-[#edf3f2] px-6 py-3.5 text-[12.5px] font-medium text-slate-500">
          {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}
        </div>

        {paginatedEvents.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No activity events match your filters.
          </div>
        ) : (
          <div className="divide-y divide-[#edf3f2]">
            {paginatedEvents.map((evt) => {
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
          Showing {filteredEvents.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
          {Math.min(safePage * PAGE_SIZE, filteredEvents.length)} of{' '}
          {filteredEvents.length}
        </span>
      </div>
    </section>
  )
}

export default ActivityLogPage
