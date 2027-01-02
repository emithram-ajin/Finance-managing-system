import { useEffect, useMemo, useState } from 'react'
import { TAX_RATE_OPTIONS, STATUS_OPTIONS } from '../../config/catalogConfig'
import { sweetAlert } from '../common/SweetAlert'
import {
  createRecordId,
  formatINR,
  loadStoredRecords,
  saveStoredRecords,
} from '../../utils/formatters'
import {
  ArrowRightIcon,
  ChevronDownIcon,
  CloseModalIcon,
  CopyIcon,
  DownloadIcon,
  EditIcon,
  FilterLinesIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from './CatalogIcons'
import { CatalogModal, ConfirmDeleteModal } from './CatalogModal'
import { CustomSelect } from '../common/CustomSelect'
import { ModernSelect } from '../ui/ModernSelect'

const PAGE_SIZE_OPTIONS = [
  { value: 5, label: '5' },
  { value: 10, label: '10' },
  { value: 25, label: '25' },
  { value: 50, label: '50' },
]

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'price_asc', label: 'Price: Low to high' },
  { value: 'price_desc', label: 'Price: High to low' },
]

function escapeCsvValue(value) {
  const str = String(value ?? '')
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function downloadRecordsCsv(filename, config, rows) {
  const headers = config.fields.map((f) => f.label)
  const lines = [
    headers.map(escapeCsvValue).join(','),
    ...rows.map((rec) =>
      config.fields.map((f) => escapeCsvValue(rec[f.name])).join(','),
    ),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function StockCell({ stock, unit, name, onAdjust }) {
  const stockNum = Number(stock ?? 0)
  const unitLabel = unit || 'pcs'
  const isOut = stockNum <= 0
  const isLow = stockNum > 0 && stockNum <= 5

  return (
    <div className="inline-flex items-center gap-2">
      <div className="inline-flex items-center rounded-lg border border-[#d8e7ea] bg-[#f8fbfb]">
        <button
          type="button"
          onClick={() => onAdjust(-1)}
          disabled={stockNum <= 0}
          aria-label={`Decrease stock for ${name}`}
          className="h-6 w-6 cursor-pointer border-none bg-transparent text-xs font-bold text-[#124f5d] hover:bg-[#e6f3f5] disabled:cursor-not-allowed disabled:opacity-35"
        >
          −
        </button>
        <span className="min-w-[46px] px-1.5 text-center text-xs font-semibold text-slate-800">
          {stockNum} {unitLabel}
        </span>
        <button
          type="button"
          onClick={() => onAdjust(1)}
          aria-label={`Increase stock for ${name}`}
          className="h-6 w-6 cursor-pointer border-none bg-transparent text-xs font-bold text-[#124f5d] hover:bg-[#e6f3f5]"
        >
          +
        </button>
      </div>

      {isOut ? (
        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
          Out
        </span>
      ) : isLow ? (
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
          Low
        </span>
      ) : null}
    </div>
  )
}

function StatusToggleCell({ status, onToggle }) {
  const isActive = status !== 'inactive'
  return (
    <button
      type="button"
      onClick={onToggle}
      title="Click to toggle status"
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-xs font-semibold transition-colors ${
        isActive
          ? 'border-[#cde6e3] bg-[#edf7f6] text-[#0d6e68] hover:bg-[#dff1ef]'
          : 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200/70'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isActive ? 'bg-[#0f766e]' : 'bg-slate-400'
        }`}
      />
      {isActive ? 'Active' : 'Inactive'}
    </button>
  )
}

function CatalogTableCell({ record, column, onToggleStatus, onAdjustStock }) {
  if (column.key === 'unitStock') {
    return (
      <StockCell
        stock={record.stock}
        unit={record.unit}
        name={record.name}
        onAdjust={(delta) => onAdjustStock(record.id, delta)}
      />
    )
  }

  const value = record[column.key]

  if (column.format === 'currency') {
    return (
      <span className="font-semibold text-slate-900 tabular-nums">
        {formatINR(value)}
      </span>
    )
  }

  if (column.format === 'percent') {
    return <span className="tabular-nums">{`${value ?? 0}%`}</span>
  }

  if (column.format === 'status') {
    return (
      <StatusToggleCell
        status={value}
        onToggle={() => onToggleStatus(record.id)}
      />
    )
  }

  if (column.subKey) {
    const subValue = record[column.subKey]
    return (
      <div className="flex flex-col gap-0.5">
        <span className="font-semibold text-slate-900">{value}</span>
        {subValue && (
          <span className="text-[12.5px] text-slate-500">
            {column.subPrefix}
            {subValue}
          </span>
        )}
      </div>
    )
  }

  return value || '—'
}

export function CatalogRecordsPage({ config, apiAdapter = null }) {
  const [records, setRecords] = useState(() => loadStoredRecords(config.storageKey))
  const [searchInput, setSearchInput] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [taxFilter, setTaxFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  useEffect(() => {
    if (!apiAdapter?.list) return undefined
    let active = true
    ;(async () => {
      try {
        const remote = await apiAdapter.list()
        if (active && Array.isArray(remote)) {
          setRecords(remote)
          saveStoredRecords(config.storageKey, remote)
        }
      } catch {
        // Keep localStorage cache if API is unavailable
      }
    })()
    return () => {
      active = false
    }
  }, [apiAdapter, config.storageKey])

  const [modalState, setModalState] = useState({
    open: false,
    mode: 'create',
    record: null,
    instanceKey: 0,
  })
  const [deleteTarget, setDeleteTarget] = useState(null)

  const activeFilterCount =
    (categoryFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    (taxFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0)

  const effectiveQuery = searchInput.trim().toLowerCase() || appliedQuery.trim().toLowerCase()

  const summaryStats = useMemo(() => {
    const activeCount = records.filter((r) => (r.status || 'active') !== 'inactive').length
    const lowStockCount =
      config.id === 'product'
        ? records.filter((r) => Number(r.stock ?? 0) <= 5).length
        : 0
    const avgPrice =
      records.length > 0
        ? records.reduce((sum, r) => sum + Number(r.price || 0), 0) / records.length
        : 0
    return { activeCount, lowStockCount, avgPrice }
  }, [records, config.id])

  const filteredRecords = useMemo(() => {
    const matches = records.filter((rec) => {
      if (categoryFilter !== 'all' && rec.category !== categoryFilter) {
        return false
      }
      if (statusFilter !== 'all' && (rec.status || 'active') !== statusFilter) {
        return false
      }
      if (taxFilter !== 'all' && String(rec.taxRate ?? '0') !== taxFilter) {
        return false
      }
      if (effectiveQuery) {
        const matchedSearch = config.searchFields.some((fieldKey) =>
          String(rec[fieldKey] ?? '')
            .toLowerCase()
            .includes(effectiveQuery),
        )
        if (!matchedSearch) return false
      }
      return true
    })

    const sorted = [...matches]
    if (sortBy === 'name_asc') {
      sorted.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0))
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0))
    } else {
      sorted.sort(
        (a, b) =>
          Number(b.updatedAt || b.createdAt || 0) -
          Number(a.updatedAt || a.createdAt || 0),
      )
    }
    return sorted
  }, [records, categoryFilter, statusFilter, taxFilter, effectiveQuery, sortBy, config.searchFields])

  const totalRecords = filteredRecords.length
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedRecords = filteredRecords.slice((safePage - 1) * pageSize, safePage * pageSize)

  const persistRecords = (nextRecords) => {
    setRecords(nextRecords)
    saveStoredRecords(config.storageKey, nextRecords)
  }

  const handleToggleStatus = async (recordId) => {
    const target = records.find((r) => r.id === recordId)
    if (!target) return
    const nextStatus =
      (target.status || 'active') === 'inactive' ? 'active' : 'inactive'

    if (apiAdapter?.toggleStatus) {
      try {
        const updated = await apiAdapter.toggleStatus(recordId, nextStatus)
        if (updated) {
          persistRecords(records.map((rec) => (rec.id === recordId ? updated : rec)))
        }
      } catch (err) {
        await sweetAlert.error('Update failed', err?.message || 'Unable to update status.')
      }
      return
    }

    const now = Date.now()
    const next = records.map((rec) =>
      rec.id === recordId
        ? { ...rec, status: nextStatus, updatedAt: now }
        : rec,
    )
    persistRecords(next)
  }

  const handleAdjustStock = async (recordId, delta) => {
    if (apiAdapter?.adjustStock) {
      try {
        const updated = await apiAdapter.adjustStock(recordId, delta)
        if (updated) {
          persistRecords(records.map((rec) => (rec.id === recordId ? updated : rec)))
        }
      } catch (err) {
        await sweetAlert.error('Update failed', err?.message || 'Unable to update stock.')
      }
      return
    }

    const now = Date.now()
    const next = records.map((rec) => {
      if (rec.id !== recordId) return rec
      const nextStock = Math.max(0, Number(rec.stock ?? 0) + delta)
      return { ...rec, stock: nextStock, updatedAt: now }
    })
    persistRecords(next)
  }

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    setAppliedQuery(searchInput)
    setPage(1)
  }

  const handleSearchInputChange = (value) => {
    setSearchInput(value)
    setAppliedQuery(value)
    setPage(1)
  }

  const handleResetFilters = () => {
    setSearchInput('')
    setAppliedQuery('')
    setCategoryFilter('all')
    setStatusFilter('all')
    setTaxFilter('all')
    setSortBy('newest')
    setPage(1)
  }

  const openCreateModal = () => {
    setModalState((prev) => ({
      open: true,
      mode: 'create',
      record: null,
      instanceKey: prev.instanceKey + 1,
    }))
  }

  const openEditModal = (record) => {
    setModalState((prev) => ({
      open: true,
      mode: 'edit',
      record,
      instanceKey: prev.instanceKey + 1,
    }))
  }

  const openDuplicateModal = (record) => {
    const cloned = {
      ...record,
      name: `${record.name} (Copy)`,
      sku: '',
      code: '',
    }
    setModalState((prev) => ({
      open: true,
      mode: 'create',
      record: cloned,
      instanceKey: prev.instanceKey + 1,
    }))
  }

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, open: false }))
  }

  const handleSaveRecord = async (formValues) => {
    const now = Date.now()
    if (apiAdapter) {
      try {
        if (modalState.mode === 'edit' && modalState.record) {
          const updated = await apiAdapter.update(modalState.record.id, formValues)
          if (updated) {
            persistRecords(
              records.map((rec) => (rec.id === modalState.record.id ? updated : rec)),
            )
          }
          closeModal()
          await sweetAlert.success('Updated', `${formValues.name} has been updated.`)
        } else {
          const created = await apiAdapter.create(formValues)
          if (created) {
            persistRecords([created, ...records])
            setPage(1)
          }
          closeModal()
          await sweetAlert.success('Saved', `${formValues.name} has been added.`)
        }
      } catch (err) {
        await sweetAlert.error('Save failed', err?.message || 'Unable to save record.')
      }
      return
    }

    if (modalState.mode === 'edit' && modalState.record) {
      const updated = records.map((rec) =>
        rec.id === modalState.record.id
          ? { ...rec, ...formValues, updatedAt: now }
          : rec,
      )
      persistRecords(updated)
    } else {
      const newRecord = {
        id: createRecordId(config.id),
        ...formValues,
        createdAt: now,
        updatedAt: now,
      }
      persistRecords([newRecord, ...records])
      setPage(1)
    }
    closeModal()
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const target = deleteTarget
    if (apiAdapter?.remove) {
      try {
        await apiAdapter.remove(target.id)
        persistRecords(records.filter((rec) => rec.id !== target.id))
        setDeleteTarget(null)
        await sweetAlert.success('Deleted', `${target.name} has been removed.`)
      } catch (err) {
        setDeleteTarget(null)
        await sweetAlert.error('Delete failed', err?.message || 'Unable to delete record.')
      }
      return
    }
    const next = records.filter((rec) => rec.id !== target.id)
    persistRecords(next)
    setDeleteTarget(null)
  }

  return (
    <section className="mx-auto max-w-[1200px]">
      <header className="mb-6 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="m-0 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
            {config.eyebrow}
          </p>
          <h1 className="my-1.5 text-[31px] font-bold leading-[1.15] tracking-[-0.025em] text-slate-900">
            {config.title}
          </h1>
          <p className="m-0 text-[14.5px] text-slate-500">{config.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {filteredRecords.length > 0 && (
            <button
              type="button"
              onClick={() =>
                downloadRecordsCsv(
                  `${config.id}s-export.csv`,
                  config,
                  filteredRecords,
                )
              }
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#d3e2e0] bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#124f5d] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9]"
            >
              <DownloadIcon />
              <span>Export CSV</span>
            </button>
          )}

          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-5 py-2.5 text-sm font-semibold text-[#0b2e2c] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[filter,transform] hover:brightness-97 active:translate-y-px"
            onClick={openCreateModal}
          >
            <PlusIcon />
            <span>{config.addButtonLabel}</span>
          </button>
        </div>
      </header>

      {records.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d8e7ea] bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-[#0f766e]" />
            <span>
              <strong className="font-semibold text-slate-900">
                {summaryStats.activeCount}
              </strong>{' '}
              active of {records.length}
            </span>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#d8e7ea] bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-2xs">
            <span>
              Avg rate:{' '}
              <strong className="font-semibold text-slate-900">
                {formatINR(summaryStats.avgPrice)}
              </strong>
            </span>
          </div>

          {config.id === 'product' && summaryStats.lowStockCount > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800">
              <span>{summaryStats.lowStockCount} low / out of stock</span>
            </div>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
        <div className="p-4 sm:px-[22px] sm:pt-5 sm:pb-[18px]">
          <form className="flex items-center gap-2.5" onSubmit={handleSearchSubmit}>
            <div className="relative flex flex-1 items-center">
              <span className="pointer-events-none absolute left-3.5 inline-flex text-slate-700">
                <SearchIcon />
              </span>
              <input
                type="search"
                className="h-11 w-full rounded-[10px] border border-[#8ea3a1] bg-white pr-9 pl-[42px] text-[14.5px] text-slate-900 outline-none transition-[border-color,box-shadow] placeholder:text-slate-500 focus:border-[#0f766e] focus:ring-[3px] focus:ring-[#0f766e]/12 [&::-webkit-search-cancel-button]:appearance-none"
                placeholder={config.searchPlaceholder}
                aria-label={config.searchPlaceholder}
                value={searchInput}
                onChange={(e) => handleSearchInputChange(e.target.value)}
              />
              {searchInput && (
                <button
                  type="button"
                  className="absolute right-2.5 inline-flex cursor-pointer rounded-md border-none bg-transparent p-1 text-slate-500 hover:bg-[#f5faf9] hover:text-slate-900"
                  onClick={() => handleSearchInputChange('')}
                  aria-label="Clear search"
                >
                  <CloseModalIcon />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#d3e2e0] bg-white text-slate-900 transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9]"
              aria-label="Apply search"
              title="Apply search"
            >
              <ArrowRightIcon />
            </button>
          </form>

          <div className="mt-3 rounded-[10px] border border-[#d8e7ea] bg-[#f5fbfc]">
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between rounded-[10px] border-none bg-transparent px-4 py-[11px] text-sm font-semibold text-[#124f5d] transition-colors hover:bg-[#ebf6f8]"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
            >
              <span className="inline-flex items-center gap-2.5 text-[#124f5d]">
                <FilterLinesIcon />
                <span className="text-[#124f5d]">Filters</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#edf7f6] px-1.5 text-xs font-bold text-[#124f5d]">
                    {activeFilterCount}
                  </span>
                )}
              </span>
              <ChevronDownIcon
                className={`text-[#124f5d] transition-transform duration-200 ${
                  filtersOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {filtersOpen && (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(165px,1fr))] items-end gap-3 border-t border-[#d8e7ea] px-4 pt-3.5 pb-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="filter-category"
                    className="text-xs font-semibold text-[#124f5d]"
                  >
                    Category
                  </label>
                  <CustomSelect
                    id="filter-category"
                    size="sm"
                    value={categoryFilter}
                    onChange={(val) => {
                      setCategoryFilter(val)
                      setPage(1)
                    }}
                    options={[
                      { value: 'all', label: 'All categories' },
                      ...config.categories.map((cat) => ({ value: cat, label: cat })),
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="filter-status"
                    className="text-xs font-semibold text-[#124f5d]"
                  >
                    Status
                  </label>
                  <CustomSelect
                    id="filter-status"
                    size="sm"
                    value={statusFilter}
                    onChange={(val) => {
                      setStatusFilter(val)
                      setPage(1)
                    }}
                    options={[
                      { value: 'all', label: 'All statuses' },
                      ...STATUS_OPTIONS,
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="filter-tax"
                    className="text-xs font-semibold text-[#124f5d]"
                  >
                    GST rate
                  </label>
                  <CustomSelect
                    id="filter-tax"
                    size="sm"
                    value={taxFilter}
                    onChange={(val) => {
                      setTaxFilter(val)
                      setPage(1)
                    }}
                    options={[
                      { value: 'all', label: 'All GST rates' },
                      ...TAX_RATE_OPTIONS,
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="filter-sort"
                    className="text-xs font-semibold text-[#124f5d]"
                  >
                    Sort by
                  </label>
                  <CustomSelect
                    id="filter-sort"
                    size="sm"
                    value={sortBy}
                    onChange={(val) => {
                      setSortBy(val)
                      setPage(1)
                    }}
                    options={SORT_OPTIONS}
                  />
                </div>

                {(activeFilterCount > 0 || searchInput) && (
                  <button
                    type="button"
                    className="h-[38px] cursor-pointer justify-self-start rounded-[10px] border border-[#d8e7ea] bg-white px-3.5 text-[13px] font-semibold text-[#124f5d] transition-colors hover:border-[#b7d0cd] hover:bg-[#ebf6f8]"
                    onClick={handleResetFilters}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-[#e3eceb]">
          {paginatedRecords.length === 0 ? (
            <div className="px-6 py-[58px] text-center">
              <p className="m-0 text-[15.5px] font-semibold text-slate-900">
                No matching records
              </p>
              <p className="mt-1.5 mb-0 text-sm text-slate-500">
                Add a record or try different filters.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    {config.columns.map((col) => (
                      <th
                        key={col.key}
                        className={`whitespace-nowrap border-b border-[#e3eceb] bg-[#f8fbfb] px-[18px] py-3 text-xs font-semibold uppercase tracking-[0.04em] text-slate-500 ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                    <th className="whitespace-nowrap border-b border-[#e3eceb] bg-[#f8fbfb] px-[18px] py-3 text-right text-xs font-semibold uppercase tracking-[0.04em] text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3eceb]">
                  {paginatedRecords.map((record) => (
                    <tr key={record.id} className="transition-colors hover:bg-[#f5faf9]">
                      {config.columns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-[18px] py-3.5 align-middle text-slate-700 ${
                            col.align === 'right' ? 'text-right' : 'text-left'
                          }`}
                        >
                          <CatalogTableCell
                            record={record}
                            column={col}
                            onToggleStatus={handleToggleStatus}
                            onAdjustStock={handleAdjustStock}
                          />
                        </td>
                      ))}
                      <td className="px-[18px] py-3.5 text-right align-middle text-slate-700">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent p-1.5 text-slate-500 transition-colors hover:border-[#d3e2e0] hover:bg-white hover:text-[#124f5d]"
                            onClick={() => openDuplicateModal(record)}
                            aria-label={`Duplicate ${record.name}`}
                            title="Duplicate"
                          >
                            <CopyIcon />
                          </button>
                          <button
                            type="button"
                            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent p-1.5 text-slate-500 transition-colors hover:border-[#d3e2e0] hover:bg-white hover:text-[#0d6e68]"
                            onClick={() => openEditModal(record)}
                            aria-label={`Edit ${record.name}`}
                            title="Edit"
                          >
                            <EditIcon />
                          </button>
                          <button
                            type="button"
                            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent p-1.5 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            onClick={() => setDeleteTarget(record)}
                            aria-label={`Delete ${record.name}`}
                            title="Delete"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e3eceb] px-4 py-3 text-[13.5px] text-slate-500 sm:px-[22px] sm:py-3.5">
          <span>
            {totalRecords === 0
              ? '0 records'
              : `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(
                  safePage * pageSize,
                  totalRecords,
                )} of ${totalRecords} ${totalRecords === 1 ? 'record' : 'records'}`}
          </span>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] font-medium text-slate-500">
                Rows per page
              </span>
              <ModernSelect
                id={`${config.id}-page-size`}
                value={pageSize}
                onChange={(val) => {
                  setPageSize(Number(val))
                  setPage(1)
                }}
                options={PAGE_SIZE_OPTIONS}
                compact
                placement="top"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-45"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="px-1 text-[13px] font-medium text-slate-600">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-45"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </footer>
      </div>

      <CatalogModal
        key={modalState.instanceKey}
        isOpen={modalState.open}
        eyebrow={config.eyebrow}
        title={
          modalState.mode === 'edit' ? config.modalEditTitle : config.modalCreateTitle
        }
        isEditMode={modalState.mode === 'edit'}
        fields={config.fields}
        defaultValues={config.defaultValues}
        initialRecord={modalState.record}
        submitLabel={modalState.mode === 'edit' ? 'Save changes' : config.addButtonLabel}
        onClose={closeModal}
        onSubmit={handleSaveRecord}
      />

      {deleteTarget && (
        <ConfirmDeleteModal
          recordName={deleteTarget.name}
          itemLabel={config.id}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </section>
  )
}
