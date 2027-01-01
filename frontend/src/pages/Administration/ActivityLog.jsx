import { useCallback, useEffect, useMemo, useState } from 'react'
import { ModernSelect } from '../../components/ui/ModernSelect'
import { getActivityLogs, logClientActivity } from '../../services/activityLogService'

const PAGE_SIZE = 10

const DEFAULT_ACTIONS = ['Created', 'Updated', 'Deleted', 'Login', 'FailedLogin', 'Logout', 'Exported']

const ACTION_META = {
  Created: { label: 'Added', badgeClass: 'bg-emerald-50 text-emerald-700' },
  Updated: { label: 'Updated', badgeClass: 'bg-sky-50 text-sky-700' },
  Deleted: { label: 'Removed', badgeClass: 'bg-rose-50 text-rose-700' },
  Login: { label: 'Signed in', badgeClass: 'bg-teal-50 text-teal-700' },
  FailedLogin: { label: 'Failed sign-in', badgeClass: 'bg-rose-50 text-rose-700' },
  Logout: { label: 'Signed out', badgeClass: 'bg-slate-100 text-slate-600' },
  Exported: { label: 'Exported', badgeClass: 'bg-amber-50 text-amber-700' },
}

function getActionMeta(action) {
  return ACTION_META[action] || { label: action, badgeClass: 'bg-[#edf2f3] text-slate-700' }
}

function getActorDisplay(evt) {
  const name = evt.userName || evt.userEmail || 'System'
  const role = evt.userRole === 'superadmin' ? 'Superadmin' : evt.userRole
  return role ? `${name} (${role})` : name
}

function formatActivitySummary(evt) {
  const actor = getActorDisplay(evt)
  const record = evt.record || 'record'
  const resource = evt.resource || 'System'

  if (resource === 'Auth') {
    if (evt.action === 'Login') {
      return { actor, verb: 'signed in to the system', target: '', suffix: '' }
    }
    if (evt.action === 'Logout') {
      return { actor, verb: 'signed out', target: '', suffix: '' }
    }
    if (evt.action === 'FailedLogin') {
      const reason = evt.after?.reason ? ` (${evt.after.reason})` : ''
      return {
        actor: '',
        verb: 'Failed sign-in attempt for',
        target: record,
        suffix: reason,
      }
    }
  }

  if (resource === 'Staff') {
    if (evt.action === 'Created') {
      return { actor, verb: 'added', target: record, suffix: 'as a new staff member' }
    }
    if (evt.action === 'Updated') {
      return { actor, verb: 'updated access settings for', target: record, suffix: '' }
    }
  }

  if (evt.action === 'Exported') {
    const count = evt.after?.exportedRows
    const suffix = typeof count === 'number' ? `(${count} ${count === 1 ? 'record' : 'records'})` : ''
    return { actor, verb: 'exported', target: record, suffix }
  }

  if (evt.action === 'Created') {
    return { actor, verb: 'added', target: record, suffix: `in ${resource}` }
  }
  if (evt.action === 'Updated') {
    return { actor, verb: 'updated', target: record, suffix: `in ${resource}` }
  }
  if (evt.action === 'Deleted') {
    return { actor, verb: 'removed', target: record, suffix: `from ${resource}` }
  }

  return {
    actor,
    verb: `performed ${String(evt.action || 'action').toLowerCase()} on`,
    target: record,
    suffix: `in ${resource}`,
  }
}

function formatSummaryText(evt) {
  const { actor, verb, target, suffix } = formatActivitySummary(evt)
  return [actor, verb, target, suffix].filter(Boolean).join(' ')
}

const IGNORED_DETAIL_KEYS = new Set([
  'id',
  '_id',
  '__v',
  'passwordhash',
  'createdat',
  'updatedat',
  'createdby',
])

const FIELD_LABELS = {
  fullname: 'Full name',
  name: 'Name',
  employeecode: 'Employee code',
  email: 'Email',
  role: 'Role',
  active: 'Account status',
  createsignupcode: 'Can create signup code',
  'permissions.onboardstaff': 'Permission: Onboard staff',
  'permissions.generateinvoices': 'Permission: Generate invoices',
  'permissions.editproformanotes': 'Permission: Edit proforma notes',
  'permissions.voidproformainvoices': 'Permission: Void proforma invoices',
  'permissions.recordincomeexpenses': 'Permission: Record income & expenses',
  'permissions.recordcustomerpayments': 'Permission: Record customer payments',
  'permissions.managecustomerscatalog': 'Permission: Manage customers & catalog',
  'permissions.recordviewpayroll': 'Permission: Record & view payroll',
  exportedrows: 'Records exported',
  'filters.search': 'Search filter',
  'filters.action': 'Action filter',
  'filters.resource': 'Resource filter',
  reason: 'Reason',
}

function formatFieldLabel(keyPath) {
  const mapped = FIELD_LABELS[keyPath.toLowerCase()]
  if (mapped) return mapped
  const lastSegment = keyPath.split('.').pop() || keyPath
  return lastSegment
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase())
}

function formatFieldValue(keyPath, value) {
  if (value === null || value === undefined || value === '') return '—'
  const lowerKey = keyPath.toLowerCase()
  if (typeof value === 'boolean') {
    if (lowerKey === 'active') return value ? 'Active' : 'Inactive'
    if (lowerKey.startsWith('permissions.')) return value ? 'Enabled' : 'Disabled'
    return value ? 'Yes' : 'No'
  }
  if (lowerKey === 'role' && value === 'superadmin') return 'Superadmin'
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(', ') : '—'
  }
  if (typeof value === 'object') {
    return JSON.stringify(value)
  }
  return String(value)
}

function flattenDetailFields(obj, prefix = '') {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return []
  const entries = []
  for (const [key, val] of Object.entries(obj)) {
    if (IGNORED_DETAIL_KEYS.has(key.toLowerCase())) continue
    const path = prefix ? `${prefix}.${key}` : key
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      entries.push(...flattenDetailFields(val, path))
    } else {
      entries.push([path, val])
    }
  }
  return entries
}

function computeChangedFields(before, after) {
  const beforeMap = new Map(flattenDetailFields(before))
  const afterMap = new Map(flattenDetailFields(after))
  const allKeys = Array.from(new Set([...beforeMap.keys(), ...afterMap.keys()]))
  const changes = []

  for (const key of allKeys) {
    const prevRaw = beforeMap.get(key)
    const nextRaw = afterMap.get(key)
    const prevFormatted = formatFieldValue(key, prevRaw)
    const nextFormatted = formatFieldValue(key, nextRaw)
    if (prevFormatted !== nextFormatted) {
      changes.push({
        key,
        label: formatFieldLabel(key),
        previous: prevFormatted,
        next: nextFormatted,
      })
    }
  }
  return changes
}

function ActivityDetailsPanel({ evt }) {
  const hasBefore = Boolean(evt.before && typeof evt.before === 'object')
  const hasAfter = Boolean(evt.after && typeof evt.after === 'object')

  const changedFields = useMemo(() => {
    if (!hasBefore || !hasAfter) return []
    return computeChangedFields(evt.before, evt.after)
  }, [evt.before, evt.after, hasBefore, hasAfter])

  const snapshotFields = useMemo(() => {
    const target = hasAfter ? evt.after : hasBefore ? evt.before : null
    if (!target) return []
    return flattenDetailFields(target).map(([key, val]) => ({
      key,
      label: formatFieldLabel(key),
      value: formatFieldValue(key, val),
    }))
  }, [evt.before, evt.after, hasBefore, hasAfter])

  return (
    <div className="mt-3 rounded-xl border border-[#e3eceb] bg-[#f8fbfb] p-4">
      {hasBefore && hasAfter ? (
        changedFields.length === 0 ? (
          <p className="m-0 text-[12.5px] text-slate-500">
            No visible field changes were recorded for this update.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#e3eceb] text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-1.5 pr-4 font-semibold">Field</th>
                  <th className="py-1.5 pr-4 font-semibold">Previous</th>
                  <th className="py-1.5 font-semibold">New</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf3f2]">
                {changedFields.map((item) => (
                  <tr key={item.key}>
                    <td className="py-2 pr-4 font-medium text-slate-700">{item.label}</td>
                    <td className="py-2 pr-4 text-slate-500 line-through decoration-slate-300">
                      {item.previous}
                    </td>
                    <td className="py-2 font-semibold text-[#0f766e]">{item.next}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : snapshotFields.length > 0 ? (
        <div>
          <p className="mt-0 mb-2.5 text-[11.5px] font-semibold uppercase tracking-wider text-slate-400">
            {hasBefore && !hasAfter ? 'Removed record details' : 'Recorded details'}
          </p>
          <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {snapshotFields.map((item) => (
              <div key={item.key} className="flex items-baseline justify-between gap-3 border-b border-[#edf3f2] pb-1.5">
                <dt className="text-[12px] font-medium text-slate-500">{item.label}</dt>
                <dd className="m-0 text-right text-[12.5px] font-semibold text-slate-800">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <p className="m-0 text-[12.5px] text-slate-500">
          No additional details recorded.
        </p>
      )}
    </div>
  )
}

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
  const headers = ['Summary', 'Action', 'Resource', 'Record', 'User Name', 'User Email', 'Timestamp']
  const escape = (val) => {
    const str = String(val ?? '')
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str
  }
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      [
        formatSummaryText(r),
        getActionMeta(r.action).label,
        r.resource,
        r.record,
        r.userName || '',
        r.userEmail,
        r.timestamp,
      ]
        .map(escape)
        .join(',')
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
      ...merged.map((a) => ({ value: a, label: getActionMeta(a).label })),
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

  const hasActiveFilters = Boolean(appliedSearch || actionFilter !== 'all' || resourceFilter !== 'all')

  return (
    <section className="mx-auto max-w-[1100px]">
      <header className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="m-0 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
            Administration
          </p>
          <h1 className="mt-1 mb-0 text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-slate-900">
            Activity log
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={triggerRefresh}
            disabled={isLoading}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#d3e2e0] bg-white px-3.5 text-[12.5px] font-semibold text-slate-700 transition-colors hover:bg-[#f5faf9] disabled:opacity-50"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={isLoading ? 'animate-spin' : ''} aria-hidden="true">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            Refresh
          </button>

          <button
            type="button"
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
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#d3e2e0] bg-white px-3.5 text-[12.5px] font-semibold text-slate-700 transition-colors hover:bg-[#f5faf9]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export CSV
          </button>
        </div>
      </header>

      <div className="rounded-2xl border border-[#e3eceb] bg-white p-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <form onSubmit={handleApplySearch} className="md:col-span-6">
            <label htmlFor="activity-search" className="mb-1 block text-[11.5px] font-semibold text-slate-600">
              Search
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  id="activity-search"
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by person, email, or record..."
                  className="h-10 w-full rounded-xl border border-[#d3e2e0] bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f766e] focus:outline-none focus:ring-3 focus:ring-[#0f766e]/15"
                />
              </div>
              <button
                type="submit"
                className="h-10 shrink-0 cursor-pointer rounded-xl bg-[#0f766e] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#0d655e]"
              >
                Search
              </button>
            </div>
          </form>

          <div className="md:col-span-3">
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
          </div>

          <div className="md:col-span-3">
            <ModernSelect
              id="activity-resource-filter"
              label="Module"
              value={resourceFilter}
              onChange={(val) => {
                setResourceFilter(val)
                setCurrentPage(1)
              }}
              options={resourceOptions}
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex justify-end border-t border-[#edf3f2] pt-2.5">
            <button
              type="button"
              onClick={handleResetFilters}
              className="cursor-pointer border-0 bg-transparent p-0 text-[12px] font-semibold text-[#0f766e] hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMessage}
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-2xl border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between border-b border-[#edf3f2] px-5 py-3 text-[12.5px] font-medium text-slate-500">
          <span>
            {totalEvents} {totalEvents === 1 ? 'activity' : 'activities'} found
          </span>
          <span>10 per page</span>
        </div>

        {isLoading && events.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Loading activity log...
          </div>
        ) : events.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No activities match your filters.
          </div>
        ) : (
          <div className="divide-y divide-[#edf3f2]">
            {events.map((evt) => {
              const isExpanded = Boolean(expandedIds[evt.id])
              const actionMeta = getActionMeta(evt.action)
              const summary = formatActivitySummary(evt)
              const hasDetails = Boolean(evt.before || evt.after)
              return (
                <div key={evt.id} className="px-5 py-3.5 transition-colors hover:bg-[#fafdfd]">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${actionMeta.badgeClass}`}>
                          {actionMeta.label}
                        </span>
                        <p className="m-0 text-[13.5px] leading-snug text-slate-700">
                          {summary.actor && (
                            <span className="font-semibold text-slate-900">{summary.actor} </span>
                          )}
                          <span>{summary.verb}</span>
                          {summary.target && (
                            <span className="font-semibold text-slate-900"> {summary.target}</span>
                          )}
                          {summary.suffix && <span> {summary.suffix}</span>}
                        </p>
                      </div>
                      <p className="mt-1 mb-0 text-[12px] text-slate-400">
                        {evt.resource} · {evt.timestamp}
                      </p>
                    </div>

                    {hasDetails && (
                      <button
                        type="button"
                        onClick={() => toggleDetails(evt.id)}
                        aria-expanded={isExpanded}
                        className="shrink-0 cursor-pointer self-start rounded-full border border-[#d3e2e0] bg-white px-3 py-1 text-[12px] font-semibold text-slate-700 transition-colors hover:bg-[#f5faf9] sm:self-center"
                      >
                        {isExpanded ? 'Hide details' : 'Details'}
                      </button>
                    )}
                  </div>

                  {isExpanded && hasDetails && <ActivityDetailsPanel evt={evt} />}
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
