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
import './CatalogRecordsPage.css'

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
        className={`catalog-status-badge ${
          isActive ? 'catalog-status-badge--active' : 'catalog-status-badge--inactive'
        }`}
      >
        {isActive ? 'Active' : 'Inactive'}
      </span>
    )
  }

  if (column.subKey) {
    const subValue = record[column.subKey]
    return (
      <div className="catalog-cell-primary">
        <span className="catalog-cell-primary__name">{value}</span>
        {subValue && (
          <span className="catalog-cell-primary__sub">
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
      sorted.sort((a, b) => Number(b.updatedAt || b.createdAt || 0) - Number(a.updatedAt || a.createdAt || 0))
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
    <section className="catalog-page">
      <header className="catalog-page__header">
        <div>
          <p className="catalog-page__eyebrow">{config.eyebrow}</p>
          <h1 className="catalog-page__title">{config.title}</h1>
          <p className="catalog-page__subtitle">{config.subtitle}</p>
        </div>

        <button
          type="button"
          className="catalog-page__add-btn"
          onClick={openCreateModal}
        >
          <PlusIcon />
          <span>{config.addButtonLabel}</span>
        </button>
      </header>

      <div className="catalog-card">
        <div className="catalog-card__controls">
          <form className="catalog-search-row" onSubmit={handleSearchSubmit}>
            <div className="catalog-search-input-wrap">
              <span className="catalog-search-input-wrap__icon">
                <SearchIcon />
              </span>
              <input
                type="search"
                className="catalog-search-input"
                placeholder={config.searchPlaceholder}
                aria-label={config.searchPlaceholder}
                value={searchInput}
                onChange={(e) => handleSearchInputChange(e.target.value)}
              />
              {searchInput && (
                <button
                  type="button"
                  className="catalog-search-clear"
                  onClick={() => handleSearchInputChange('')}
                  aria-label="Clear search"
                >
                  <CloseModalIcon />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="catalog-search-submit"
              aria-label="Apply search"
              title="Apply search"
            >
              <ArrowRightIcon />
            </button>
          </form>

          <div className="catalog-filters">
            <button
              type="button"
              className="catalog-filters__trigger"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
            >
              <span className="catalog-filters__trigger-label">
                <FilterLinesIcon />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="catalog-filters__badge">{activeFilterCount}</span>
                )}
              </span>
              <ChevronDownIcon
                className={`catalog-filters__chevron ${
                  filtersOpen ? 'catalog-filters__chevron--open' : ''
                }`}
              />
            </button>

            {filtersOpen && (
              <div className="catalog-filters__panel">
                <div className="catalog-filter-field">
                  <label htmlFor="filter-category" className="catalog-filter-field__label">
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

                <div className="catalog-filter-field">
                  <label htmlFor="filter-status" className="catalog-filter-field__label">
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

                <div className="catalog-filter-field">
                  <label htmlFor="filter-tax" className="catalog-filter-field__label">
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

                <div className="catalog-filter-field">
                  <label htmlFor="filter-sort" className="catalog-filter-field__label">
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
                    className="catalog-filters__reset"
                    onClick={handleResetFilters}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="catalog-card__body">
          {paginatedRecords.length === 0 ? (
            <div className="catalog-empty">
              <p className="catalog-empty__title">No matching records</p>
              <p className="catalog-empty__subtitle">
                Add a record or try different filters.
              </p>
            </div>
          ) : (
            <div className="catalog-table-wrap">
              <table className="catalog-table">
                <thead>
                  <tr>
                    {config.columns.map((col) => (
                      <th
                        key={col.key}
                        className={col.align === 'right' ? 'catalog-table__th--right' : ''}
                      >
                        {col.label}
                      </th>
                    ))}
                    <th className="catalog-table__th--right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRecords.map((record) => (
                    <tr key={record.id}>
                      {config.columns.map((col) => (
                        <td
                          key={col.key}
                          className={col.align === 'right' ? 'catalog-table__td--right' : ''}
                        >
                          {renderCellValue(record, col)}
                        </td>
                      ))}
                      <td className="catalog-table__td--right">
                        <div className="catalog-table__actions">
                          <button
                            type="button"
                            className="catalog-icon-btn"
                            onClick={() => openEditModal(record)}
                            aria-label={`Edit ${record.name}`}
                            title="Edit"
                          >
                            <EditIcon />
                          </button>
                          <button
                            type="button"
                            className="catalog-icon-btn catalog-icon-btn--danger"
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

        <footer className="catalog-card__footer">
          <span>
            {totalRecords} {totalRecords === 1 ? 'record' : 'records'} · Page {safePage}
            {totalPages > 1 ? ` of ${totalPages}` : ''}
          </span>

          {totalPages > 1 && (
            <div className="catalog-pagination">
              <button
                type="button"
                className="catalog-pagination__btn"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="catalog-pagination__btn"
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
