import { useMemo, useState } from 'react'
import { TAX_RATE_OPTIONS, STATUS_OPTIONS } from '../../config/catalogConfig'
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
  EditIcon,
  FilterLinesIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from './CatalogIcons'
import { CatalogModal, ConfirmDeleteModal } from './CatalogModal'
import { CustomSelect } from '../common/CustomSelect'

const PAGE_SIZE = 10

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'price_asc', label: 'Price: Low to high' },
  { value: 'price_desc', label: 'Price: High to low' },
]

function renderCellValue(record, column) {
  if (column.key === 'unitStock') {
    const stockNum = record.stock ?? 0
    return `${stockNum} ${record.unit || 'pcs'}`
  }

  const value = record[column.key]

  if (column.format === 'currency') {
    return formatINR(value)
  }

  if (column.format === 'percent') {
    return `${value ?? 0}%`
  }

  if (column.format === 'status') {
    const isActive = value !== 'inactive'
    return (
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-[3px] text-xs font-semibold ${
          isActive
            ? 'bg-[#edf7f6] text-[#0d6e68]'
            : 'bg-slate-100 text-slate-500'
        }`}
      >
        {isActive ? 'Active' : 'Inactive'}
      </span>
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

export function CatalogRecordsPage({ config }) {
  const [records, setRecords] = useState(() => loadStoredRecords(config.storageKey))
  const [searchInput, setSearchInput] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [taxFilter, setTaxFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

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
  const totalPages = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedRecords = filteredRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const persistRecords = (nextRecords) => {
    setRecords(nextRecords)
    saveStoredRecords(config.storageKey, nextRecords)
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

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, open: false }))
  }

  const handleSaveRecord = (formValues) => {
    const now = Date.now()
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

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    const next = records.filter((rec) => rec.id !== deleteTarget.id)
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

        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-5 py-2.5 text-sm font-semibold text-[#0b2e2c] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[filter,transform] hover:brightness-97 active:translate-y-px"
          onClick={openCreateModal}
        >
          <PlusIcon />
          <span>{config.addButtonLabel}</span>
        </button>
      </header>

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
                          {renderCellValue(record, col)}
                        </td>
                      ))}
                      <td className="px-[18px] py-3.5 text-right align-middle text-slate-700">
                        <div className="inline-flex items-center justify-end gap-1.5">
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

        <footer className="flex items-center justify-between gap-3 border-t border-[#e3eceb] px-4 py-3 text-[13.5px] text-slate-500 sm:px-[22px] sm:py-3.5">
          <span>
            {totalRecords} {totalRecords === 1 ? 'record' : 'records'} · Page {safePage}
            {totalPages > 1 ? ` of ${totalPages}` : ''}
          </span>

          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="cursor-pointer rounded-lg border border-[#d3e2e0] bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-900 hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-45"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="cursor-pointer rounded-lg border border-[#d3e2e0] bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-900 hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-45"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </footer>
      </div>

      <CatalogModal
        key={modalState.instanceKey}
        isOpen={modalState.open}
        eyebrow={config.eyebrow}
        title={
          modalState.mode === 'edit' ? config.modalEditTitle : config.modalCreateTitle
        }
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
