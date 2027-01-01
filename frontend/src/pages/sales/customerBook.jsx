import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRightIcon,
  ChevronDownIcon,
  CloseModalIcon,
  EditIcon,
  FilterLinesIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from '../../components/catalog/CatalogIcons'
import { CatalogModal, ConfirmDeleteModal } from '../../components/catalog/CatalogModal'
import { CustomSelect } from '../../components/common/CustomSelect'
import {
  createRecordId,
  loadStoredRecords,
  saveStoredRecords,
} from '../../utils/formatters'
import {
  createCustomer,
  deleteCustomer,
  getCustomers,
  updateCustomer,
} from '../../services/customerService'
import './customerBook.css'

const STORAGE_KEY = 'ledgerline_sales_customers_v1'
const PAGE_SIZE = 10

const INITIAL_CUSTOMERS = [
  {
    id: 'cust-1',
    name: 'ESTA Kerala',
    contact: '9539271222',
    gstStatus: 'Unregistered',
    gstin: '',
    status: 'active',
    address: '',
    createdAt: 1735000000000,
    updatedAt: 1735000000000,
  },
]

const GST_STATUS_OPTIONS = [
  { value: 'Unregistered', label: 'Unregistered' },
  { value: 'Registered', label: 'Registered' },
]

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name_asc', label: 'Name (A–Z)' },
]

const CUSTOMER_FIELDS = [
  {
    name: 'name',
    label: 'Customer name',
    type: 'text',
    required: true,
    placeholder: 'e.g. ESTA Kerala',
    span: 'half',
  },
  {
    name: 'contact',
    label: 'Contact number / email',
    type: 'text',
    required: true,
    placeholder: 'e.g. 9539271222',
    span: 'half',
  },
  {
    name: 'gstStatus',
    label: 'GST status',
    type: 'select',
    options: GST_STATUS_OPTIONS,
    span: 'half',
  },
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: STATUS_OPTIONS,
    span: 'half',
  },
  {
    name: 'gstin',
    label: 'GSTIN (optional)',
    type: 'text',
    placeholder: '15-character GSTIN',
    span: 'half',
    showWhen: (values) => values.gstStatus === 'Registered',
  },
  {
    name: 'address',
    label: 'Billing address (optional)',
    type: 'textarea',
    placeholder: 'Street, city, state, PIN',
    span: 'full',
  },
]

const DEFAULT_CUSTOMER_VALUES = {
  name: '',
  contact: '',
  gstStatus: 'Unregistered',
  gstin: '',
  status: 'active',
  address: '',
}

function DownloadIcon() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  )
}

function LedgerIcon() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <line x1="8" y1="7" x2="16" y2="7" />
      <line x1="8" y1="11" x2="16" y2="11" />
      <line x1="8" y1="15" x2="12" y2="15" />
    </svg>
  )
}

function loadInitialCustomers() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) {
      saveStoredRecords(STORAGE_KEY, INITIAL_CUSTOMERS)
      return INITIAL_CUSTOMERS
    }
  } catch {
    return INITIAL_CUSTOMERS
  }
  return loadStoredRecords(STORAGE_KEY)
}

export function CustomerBookPage({ onNavigate }) {
  const [records, setRecords] = useState(loadInitialCustomers)

  useEffect(() => {
    let cancelled = false
    getCustomers()
      .then((remoteCustomers) => {
        if (!cancelled && Array.isArray(remoteCustomers)) {
          setRecords(remoteCustomers)
          saveStoredRecords(STORAGE_KEY, remoteCustomers)
        }
      })
      .catch(() => {
        // Keep local fallback when backend/DB is unavailable
      })
    return () => {
      cancelled = true
    }
  }, [])
  const [searchInput, setSearchInput] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [gstFilter, setGstFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const [modalState, setModalState] = useState({
    open: false,
    mode: 'create',
    record: null,
    instanceKey: 0,
  })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toastMessage, setToastMessage] = useState('')

  useEffect(() => {
    if (!toastMessage) return undefined
    const timer = setTimeout(() => setToastMessage(''), 3000)
    return () => clearTimeout(timer)
  }, [toastMessage])

  const activeFilterCount =
    (statusFilter !== 'all' ? 1 : 0) +
    (gstFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0)

  const effectiveQuery =
    searchInput.trim().toLowerCase() || appliedQuery.trim().toLowerCase()

  const filteredRecords = useMemo(() => {
    const matches = records.filter((rec) => {
      if (statusFilter !== 'all' && (rec.status || 'active') !== statusFilter) {
        return false
      }
      if (
        gstFilter !== 'all' &&
        (rec.gstStatus || 'Unregistered') !== gstFilter
      ) {
        return false
      }
      if (effectiveQuery) {
        const nameMatch = String(rec.name ?? '')
          .toLowerCase()
          .includes(effectiveQuery)
        const contactMatch = String(rec.contact ?? '')
          .toLowerCase()
          .includes(effectiveQuery)
        const gstMatch = String(rec.gstStatus ?? '')
          .toLowerCase()
          .includes(effectiveQuery)
        if (!nameMatch && !contactMatch && !gstMatch) return false
      }
      return true
    })

    const sorted = [...matches]
    if (sortBy === 'name_asc') {
      sorted.sort((a, b) =>
        String(a.name || '').localeCompare(String(b.name || '')),
      )
    } else {
      sorted.sort(
        (a, b) =>
          Number(b.updatedAt || b.createdAt || 0) -
          Number(a.updatedAt || a.createdAt || 0),
      )
    }
    return sorted
  }, [records, statusFilter, gstFilter, effectiveQuery, sortBy])

  const totalRecords = filteredRecords.length
  const totalPages = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedRecords = filteredRecords.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const persistRecords = (nextRecords) => {
    setRecords(nextRecords)
    saveStoredRecords(STORAGE_KEY, nextRecords)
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
    setStatusFilter('all')
    setGstFilter('all')
    setSortBy('newest')
    setPage(1)
  }

  const handleExportCsv = () => {
    const header = ['Name', 'Contact', 'GST status', 'Status']
    const rows = filteredRecords.map((rec) => [
      `"${String(rec.name || '').replace(/"/g, '""')}"`,
      `"${String(rec.contact || '').replace(/"/g, '""')}"`,
      `"${String(rec.gstStatus || 'Unregistered').replace(/"/g, '""')}"`,
      `"${rec.status === 'inactive' ? 'Inactive' : 'Active'}"`,
    ])
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'customer-book.csv'
    link.click()
    URL.revokeObjectURL(url)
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

  const handleSaveCustomer = async (formValues) => {
    const now = Date.now()
    const normalizedValues = {
      ...formValues,
      gstin: formValues.gstStatus === 'Registered' ? formValues.gstin : '',
    }
    if (modalState.mode === 'edit' && modalState.record) {
      const targetId = modalState.record.id
      try {
        const updatedCustomer = await updateCustomer(targetId, normalizedValues)
        const nextRecord = updatedCustomer || {
          ...modalState.record,
          ...normalizedValues,
          updatedAt: now,
        }
        persistRecords(
          records.map((rec) => (rec.id === targetId ? nextRecord : rec)),
        )
        setToastMessage(`Updated ${normalizedValues.name} successfully.`)
      } catch {
        // Fallback to local storage when backend/DB is unavailable
        persistRecords(
          records.map((rec) =>
            rec.id === targetId
              ? { ...rec, ...normalizedValues, updatedAt: now }
              : rec,
          ),
        )
        setToastMessage(`Updated ${normalizedValues.name} successfully.`)
      }
    } else {
      try {
        const created = await createCustomer(normalizedValues)
        const newRecord = created || {
          id: createRecordId('cust'),
          ...normalizedValues,
          createdAt: now,
          updatedAt: now,
        }
        persistRecords([newRecord, ...records])
        setPage(1)
        setToastMessage(`Added ${normalizedValues.name} successfully.`)
      } catch {
        // Fallback to local storage when backend/DB is unavailable
        const newRecord = {
          id: createRecordId('cust'),
          ...normalizedValues,
          createdAt: now,
          updatedAt: now,
        }
        persistRecords([newRecord, ...records])
        setPage(1)
        setToastMessage(`Added ${normalizedValues.name} successfully.`)
      }
    }
    closeModal()
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const targetId = deleteTarget.id
    const targetName = deleteTarget.name || 'customer'
    try {
      await deleteCustomer(targetId)
    } catch {
      // Fallback to local storage when backend/DB is unavailable
    }
    persistRecords(records.filter((rec) => rec.id !== targetId))
    setDeleteTarget(null)
    setToastMessage(`Deleted ${targetName} successfully.`)
  }

  return (
    <section className="customer-book-page">
      <header className="customer-book-page__header">
        <div>
          <p className="customer-book-page__eyebrow">FY 2026–27 · INR</p>
          <h1 className="customer-book-page__title">Customer Book</h1>
          <p className="customer-book-page__subtitle">
            Manage the customer records in your workspace.
          </p>
        </div>

        <button
          type="button"
          className="customer-book-add-btn"
          onClick={openCreateModal}
        >
          <PlusIcon />
          <span>Add customer</span>
        </button>
      </header>

      <div className="customer-book-card">
        <div className="customer-book-card__controls">
          <form className="customer-book-search-row" onSubmit={handleSearchSubmit}>
            <div className="customer-book-search-wrap">
              <span className="customer-book-search-wrap__icon">
                <SearchIcon />
              </span>
              <input
                type="search"
                className="customer-book-search-input"
                placeholder="Search customers"
                aria-label="Search customers"
                value={searchInput}
                onChange={(e) => handleSearchInputChange(e.target.value)}
              />
              {searchInput && (
                <button
                  type="button"
                  className="customer-book-search-clear"
                  onClick={() => handleSearchInputChange('')}
                  aria-label="Clear search"
                >
                  <CloseModalIcon />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="customer-book-tool-btn"
              aria-label="Apply search"
              title="Apply search"
            >
              <ArrowRightIcon />
            </button>

            <button
              type="button"
              className="customer-book-tool-btn"
              onClick={handleExportCsv}
              aria-label="Export customers"
              title="Export customers CSV"
            >
              <DownloadIcon />
            </button>
          </form>

          <div className="customer-book-filters">
            <button
              type="button"
              className="customer-book-filters__trigger"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
            >
              <span className="customer-book-filters__trigger-label">
                <FilterLinesIcon />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="customer-book-filters__badge">
                    {activeFilterCount}
                  </span>
                )}
              </span>
              <ChevronDownIcon
                className={`customer-book-filters__chevron ${
                  filtersOpen ? 'customer-book-filters__chevron--open' : ''
                }`}
              />
            </button>

            {filtersOpen && (
              <div className="customer-book-filters__panel">
                <div className="customer-book-filter-field">
                  <label
                    htmlFor="customer-filter-status"
                    className="customer-book-filter-field__label"
                  >
                    Status
                  </label>
                  <CustomSelect
                    id="customer-filter-status"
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

                <div className="customer-book-filter-field">
                  <label
                    htmlFor="customer-filter-gst"
                    className="customer-book-filter-field__label"
                  >
                    GST status
                  </label>
                  <CustomSelect
                    id="customer-filter-gst"
                    size="sm"
                    value={gstFilter}
                    onChange={(val) => {
                      setGstFilter(val)
                      setPage(1)
                    }}
                    options={[
                      { value: 'all', label: 'All GST statuses' },
                      ...GST_STATUS_OPTIONS,
                    ]}
                  />
                </div>

                <div className="customer-book-filter-field">
                  <label
                    htmlFor="customer-filter-sort"
                    className="customer-book-filter-field__label"
                  >
                    Sort by
                  </label>
                  <CustomSelect
                    id="customer-filter-sort"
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
                    className="customer-book-filters__reset"
                    onClick={handleResetFilters}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="customer-book-card__body">
          {paginatedRecords.length === 0 ? (
            <div className="customer-book-empty">
              <p className="customer-book-empty__title">
                {records.length === 0 ? 'No customers yet' : 'No matching customers'}
              </p>
              <p className="customer-book-empty__subtitle">
                {records.length === 0
                  ? 'Select Add customer to create your first customer record.'
                  : 'Try a different search or clear your filters.'}
              </p>
            </div>
          ) : (
            <div className="customer-book-table-wrap">
              <table className="customer-book-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Contact</th>
                    <th>GST status</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRecords.map((record) => {
                    const isActive = record.status !== 'inactive'
                    return (
                      <tr key={record.id}>
                        <td className="customer-book-name">
                          {record.name || '—'}
                        </td>
                        <td>{record.contact || '—'}</td>
                        <td>{record.gstStatus || 'Unregistered'}</td>
                        <td>
                          <span
                            className={`customer-book-status-badge ${
                              isActive
                                ? 'customer-book-status-badge--active'
                                : 'customer-book-status-badge--inactive'
                            }`}
                          >
                            {isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>
                          <div className="customer-book-actions">
                            <button
                              type="button"
                              className="customer-book-action-btn"
                              onClick={() => onNavigate?.('/sales/invoices')}
                              aria-label={`View invoices for ${record.name}`}
                              title="View invoices"
                            >
                              <LedgerIcon />
                            </button>
                            <button
                              type="button"
                              className="customer-book-action-btn"
                              onClick={() => openEditModal(record)}
                              aria-label={`Edit ${record.name}`}
                              title="Edit customer"
                            >
                              <EditIcon />
                            </button>
                            <button
                              type="button"
                              className="customer-book-action-btn customer-book-action-btn--danger"
                              onClick={() => setDeleteTarget(record)}
                              aria-label={`Delete ${record.name}`}
                              title="Delete customer"
                            >
                              <TrashIcon />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <footer className="customer-book-card__footer">
          <span>
            {totalRecords} records · Page {safePage}
            {totalPages > 1 ? ` of ${totalPages}` : ''}
          </span>

          {totalPages > 1 && (
            <div className="customer-book-pagination">
              <button
                type="button"
                className="customer-book-pagination__btn"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="customer-book-pagination__btn"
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
        eyebrow="Sales · Customer Book"
        title={modalState.mode === 'edit' ? 'Edit customer' : 'Add customer'}
        fields={CUSTOMER_FIELDS}
        defaultValues={DEFAULT_CUSTOMER_VALUES}
        initialRecord={modalState.record}
        submitLabel={modalState.mode === 'edit' ? 'Save changes' : 'Add customer'}
        onClose={closeModal}
        onSubmit={handleSaveCustomer}
      />

      {deleteTarget && (
        <ConfirmDeleteModal
          recordName={deleteTarget.name || 'this customer'}
          itemLabel="customer"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}

      {toastMessage && (
        <div
          className="fixed top-20 right-6 z-50 inline-flex items-center gap-2 rounded-full border border-[#0f766e]/25 bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg"
          role="status"
          aria-live="polite"
        >
          <svg
            className="shrink-0 text-emerald-400"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>{toastMessage}</span>
        </div>
      )}
    </section>
  )
}
