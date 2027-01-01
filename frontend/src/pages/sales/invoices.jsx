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
import { InvoiceTemplateModal } from '../../components/sales/InvoiceTemplateModal'
import { useAuth } from '../../context/AuthContext'
import { getCompanySettings } from '../../services/companySettingsService'
import { getCustomers } from '../../services/customerService'
import {
  createInvoice,
  deleteInvoice,
  getInvoices,
  updateInvoice,
} from '../../services/invoiceService'
import {
  createRecordId,
  formatINR,
  loadStoredRecords,
  saveStoredRecords,
} from '../../utils/formatters'
import './invoices.css'

const STORAGE_KEY = 'ledgerline_sales_invoices'
const CUSTOMERS_STORAGE_KEY = 'ledgerline_sales_customers_v1'
const PAGE_SIZE = 10

const INVOICE_STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
]

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'amount_desc', label: 'Amount: High to low' },
  { value: 'amount_asc', label: 'Amount: Low to high' },
  { value: 'customer_asc', label: 'Customer (A–Z)' },
]

const INVOICE_FIELDS = [
  {
    name: 'invoiceNumber',
    label: 'Invoice number',
    type: 'text',
    required: true,
    placeholder: 'e.g. INV-2027-0001',
    span: 'half',
  },
  {
    name: 'customerName',
    label: 'Customer name',
    type: 'text',
    required: true,
    placeholder: 'e.g. Acme Distributors Pvt Ltd',
    span: 'half',
  },
  {
    name: 'issueDate',
    label: 'Issue date',
    type: 'date',
    required: true,
    placeholder: 'dd/mm/yyyy',
    span: 'half',
  },
  {
    name: 'dueDate',
    label: 'Due date',
    type: 'date',
    required: false,
    placeholder: 'dd/mm/yyyy',
    span: 'half',
  },
  {
    name: 'amount',
    label: 'Total amount (INR)',
    type: 'number',
    min: 0,
    step: '0.01',
    required: true,
    placeholder: '0.00',
    span: 'half',
  },
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: INVOICE_STATUS_OPTIONS,
    span: 'half',
  },
  {
    name: 'notes',
    label: 'Notes',
    type: 'textarea',
    placeholder: 'Optional payment terms or remarks',
    span: 'full',
  },
]

function getDefaultInvoiceValues(suggestedNumber = '') {
  const today = new Date().toISOString().slice(0, 10)
  return {
    invoiceNumber: suggestedNumber,
    customerName: '',
    issueDate: today,
    dueDate: today,
    amount: '',
    status: 'draft',
    notes: '',
  }
}

function DocumentIcon() {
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
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="13" y2="17" />
    </svg>
  )
}

export function InvoicesPage({ onNavigate }) {
  const { user } = useAuth()

  const [records, setRecords] = useState(() => loadStoredRecords(STORAGE_KEY))
  const [customers, setCustomers] = useState(() =>
    loadStoredRecords(CUSTOMERS_STORAGE_KEY),
  )
  const [companySettings, setCompanySettings] = useState(null)

  const [searchInput, setSearchInput] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const [modalState, setModalState] = useState({
    open: false,
    mode: 'create',
    record: null,
    instanceKey: 0,
  })
  const [templateInvoice, setTemplateInvoice] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    let cancelled = false

    Promise.allSettled([
      getInvoices(),
      getCustomers(),
      getCompanySettings(),
    ]).then(([invRes, custRes, settingsRes]) => {
      if (cancelled) return

      if (invRes.status === 'fulfilled' && Array.isArray(invRes.value)) {
        setRecords(invRes.value)
        saveStoredRecords(STORAGE_KEY, invRes.value)
      }
      if (custRes.status === 'fulfilled' && Array.isArray(custRes.value)) {
        setCustomers(custRes.value)
        saveStoredRecords(CUSTOMERS_STORAGE_KEY, custRes.value)
      }
      if (settingsRes.status === 'fulfilled' && settingsRes.value) {
        setCompanySettings(settingsRes.value)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  const activeFilterCount =
    (statusFilter !== 'all' ? 1 : 0) + (sortBy !== 'newest' ? 1 : 0)

  const effectiveQuery =
    searchInput.trim().toLowerCase() || appliedQuery.trim().toLowerCase()

  const filteredRecords = useMemo(() => {
    const matches = records.filter((rec) => {
      if (statusFilter !== 'all' && (rec.status || 'draft') !== statusFilter) {
        return false
      }
      if (effectiveQuery) {
        const customerMatch = String(rec.customerName ?? '')
          .toLowerCase()
          .includes(effectiveQuery)
        const numberMatch = String(rec.invoiceNumber ?? '')
          .toLowerCase()
          .includes(effectiveQuery)
        if (!customerMatch && !numberMatch) return false
      }
      return true
    })

    const sorted = [...matches]
    if (sortBy === 'customer_asc') {
      sorted.sort((a, b) =>
        String(a.customerName || '').localeCompare(String(b.customerName || '')),
      )
    } else if (sortBy === 'amount_asc') {
      sorted.sort((a, b) => Number(a.amount || 0) - Number(b.amount || 0))
    } else if (sortBy === 'amount_desc') {
      sorted.sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
    } else {
      sorted.sort(
        (a, b) =>
          Number(b.updatedAt || b.createdAt || 0) -
          Number(a.updatedAt || a.createdAt || 0),
      )
    }
    return sorted
  }, [records, statusFilter, effectiveQuery, sortBy])

  const totalRecords = filteredRecords.length
  const totalPages = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedRecords = filteredRecords.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const suggestedInvoiceNumber = `INV-${new Date().getFullYear()}-${String(
    records.length + 1,
  ).padStart(4, '0')}`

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

  const handleSaveInvoice = async (formValues) => {
    const now = Date.now()
    const isEdit = modalState.mode === 'edit' && modalState.record
    const matchedCustomer = customers.find(
      (c) =>
        String(c.name || '').trim().toLowerCase() ===
        String(formValues.customerName || '').trim().toLowerCase(),
    )

    const enrichedPayload = {
      ...formValues,
      customerId: matchedCustomer ? String(matchedCustomer.id || matchedCustomer._id) : null,
      customerContact: matchedCustomer?.contact || '',
      customerGstin:
        matchedCustomer?.gstStatus === 'Registered' ? matchedCustomer?.gstin || '' : '',
      customerAddress: matchedCustomer?.address || '',
      preparedBy:
        (isEdit ? modalState.record.preparedBy : '') ||
        user?.name ||
        user?.email ||
        'Staff',
    }

    const fallbackRecord = {
      id: isEdit ? modalState.record.id : createRecordId('inv'),
      ...enrichedPayload,
      createdAt: isEdit ? modalState.record.createdAt || now : now,
      updatedAt: now,
    }

    let savedRecord = fallbackRecord
    try {
      const apiResult = isEdit
        ? await updateInvoice(modalState.record.id, enrichedPayload)
        : await createInvoice(enrichedPayload)
      if (apiResult) {
        savedRecord = apiResult
      }
    } catch {
      // Fall back to localStorage when backend/DB is unavailable
    }

    if (isEdit) {
      persistRecords(
        records.map((rec) => (rec.id === modalState.record.id ? savedRecord : rec)),
      )
      closeModal()
    } else {
      persistRecords([savedRecord, ...records])
      setPage(1)
      closeModal()
      setTemplateInvoice(savedRecord)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const targetId = deleteTarget.id
    try {
      await deleteInvoice(targetId)
    } catch {
      // Fall back to localStorage when backend/DB is unavailable
    }
    const next = records.filter((rec) => rec.id !== targetId)
    persistRecords(next)
    setDeleteTarget(null)
  }

  return (
    <section className="invoices-page">
      <header className="invoices-page__header">
        <div>
          <p className="invoices-page__eyebrow">FY 2026–27 · INR</p>
          <h1 className="invoices-page__title">Invoices</h1>
        </div>

        <div className="invoices-page__actions">
          <button
            type="button"
            className="invoices-btn invoices-btn--secondary"
            onClick={() => onNavigate?.('/sales/quotations')}
          >
            <span>Generate quotation</span>
          </button>

          <button
            type="button"
            className="invoices-btn invoices-btn--primary"
            onClick={openCreateModal}
          >
            <PlusIcon />
            <span>Generate invoice</span>
          </button>
        </div>
      </header>

      <div className="invoices-card">
        <div className="invoices-card__controls">
          <form className="invoices-search-row" onSubmit={handleSearchSubmit}>
            <div className="invoices-search-input-wrap">
              <span className="invoices-search-input-wrap__icon">
                <SearchIcon />
              </span>
              <input
                type="search"
                className="invoices-search-input"
                placeholder="Search customer or invoice number"
                aria-label="Search customer or invoice number"
                value={searchInput}
                onChange={(e) => handleSearchInputChange(e.target.value)}
              />
              {searchInput && (
                <button
                  type="button"
                  className="invoices-search-clear"
                  onClick={() => handleSearchInputChange('')}
                  aria-label="Clear search"
                >
                  <CloseModalIcon />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="invoices-search-submit"
              aria-label="Apply search"
              title="Apply search"
            >
              <ArrowRightIcon />
            </button>
          </form>

          <div className="invoices-filters">
            <button
              type="button"
              className="invoices-filters__trigger"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
            >
              <span className="invoices-filters__trigger-label">
                <FilterLinesIcon />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="invoices-filters__badge">{activeFilterCount}</span>
                )}
              </span>
              <ChevronDownIcon
                className={`invoices-filters__chevron ${
                  filtersOpen ? 'invoices-filters__chevron--open' : ''
                }`}
              />
            </button>

            {filtersOpen && (
              <div className="invoices-filters__panel">
                <div className="invoices-filter-field">
                  <label htmlFor="invoice-filter-status" className="invoices-filter-field__label">
                    Status
                  </label>
                  <CustomSelect
                    id="invoice-filter-status"
                    size="sm"
                    value={statusFilter}
                    onChange={(val) => {
                      setStatusFilter(val)
                      setPage(1)
                    }}
                    options={[
                      { value: 'all', label: 'All statuses' },
                      ...INVOICE_STATUS_OPTIONS,
                    ]}
                  />
                </div>

                <div className="invoices-filter-field">
                  <label htmlFor="invoice-filter-sort" className="invoices-filter-field__label">
                    Sort by
                  </label>
                  <CustomSelect
                    id="invoice-filter-sort"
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
                    className="invoices-filters__reset"
                    onClick={handleResetFilters}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="invoices-card__body">
          {paginatedRecords.length === 0 ? (
            <div className="invoices-empty">
              <p className="invoices-empty__title">
                {records.length === 0 ? 'No invoices yet' : 'No matching invoices'}
              </p>
              <p className="invoices-empty__subtitle">
                {records.length === 0
                  ? 'Select Generate invoice to create your first document.'
                  : 'Try a different search or clear your filters.'}
              </p>
            </div>
          ) : (
            <div className="invoices-table-wrap">
              <table className="invoices-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Customer</th>
                    <th>Due date</th>
                    <th>Status</th>
                    <th className="invoices-table__th--right">Amount</th>
                    <th className="invoices-table__th--right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRecords.map((record) => {
                    const status = record.status || 'draft'
                    return (
                      <tr key={record.id}>
                        <td>
                          <div className="invoices-cell-primary">
                            <span className="invoices-cell-primary__name">
                              {record.invoiceNumber || '—'}
                            </span>
                            {record.issueDate && (
                              <span className="invoices-cell-primary__sub">
                                Issued {record.issueDate}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>{record.customerName || '—'}</td>
                        <td>{record.dueDate || '—'}</td>
                        <td>
                          <span
                            className={`invoices-status-badge invoices-status-badge--${status}`}
                          >
                            {status}
                          </span>
                        </td>
                        <td className="invoices-table__td--right">
                          {formatINR(record.amount)}
                        </td>
                        <td className="invoices-table__td--right">
                          <div className="invoices-table__actions">
                            <button
                              type="button"
                              className="invoices-icon-btn"
                              onClick={() => setTemplateInvoice(record)}
                              aria-label={`View or download PDF for ${record.invoiceNumber}`}
                              title="View / Download PDF"
                            >
                              <DocumentIcon />
                            </button>
                            <button
                              type="button"
                              className="invoices-icon-btn"
                              onClick={() => openEditModal(record)}
                              aria-label={`Edit ${record.invoiceNumber}`}
                              title="Edit"
                            >
                              <EditIcon />
                            </button>
                            <button
                              type="button"
                              className="invoices-icon-btn invoices-icon-btn--danger"
                              onClick={() => setDeleteTarget(record)}
                              aria-label={`Delete ${record.invoiceNumber}`}
                              title="Delete"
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

        <footer className="invoices-card__footer">
          <span>
            {totalRecords} {totalRecords === 1 ? 'record' : 'records'} · Page {safePage}
            {totalPages > 1 ? ` of ${totalPages}` : ''}
          </span>

          {totalPages > 1 && (
            <div className="invoices-pagination">
              <button
                type="button"
                className="invoices-pagination__btn"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="invoices-pagination__btn"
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
        eyebrow="Sales · INR"
        title={modalState.mode === 'edit' ? 'Edit invoice' : 'Generate invoice'}
        isEditMode={modalState.mode === 'edit'}
        fields={INVOICE_FIELDS}
        defaultValues={getDefaultInvoiceValues(suggestedInvoiceNumber)}
        initialRecord={modalState.record}
        submitLabel={modalState.mode === 'edit' ? 'Save changes' : 'Generate invoice'}
        onClose={closeModal}
        onSubmit={handleSaveInvoice}
      />

      {templateInvoice && (
        <InvoiceTemplateModal
          invoice={templateInvoice}
          companySettings={companySettings}
          onClose={() => setTemplateInvoice(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          recordName={deleteTarget.invoiceNumber || 'this invoice'}
          itemLabel="invoice"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </section>
  )
}
