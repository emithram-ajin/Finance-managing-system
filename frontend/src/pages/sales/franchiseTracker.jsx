import { useMemo, useState } from 'react'
import {
  ArrowRightIcon,
  ChevronDownIcon,
  CloseModalIcon,
  FilterLinesIcon,
  PlusIcon,
  SearchIcon,
} from '../../components/catalog/CatalogIcons'
import { CatalogModal } from '../../components/catalog/CatalogModal'
import { CustomDatePicker } from '../../components/common/CustomDatePicker'
import { CustomSelect } from '../../components/common/CustomSelect'
import {
  createRecordId,
  formatINR,
  loadStoredRecords,
  saveStoredRecords,
} from '../../utils/formatters'
import './franchiseTracker.css'

const SALES_STORAGE_KEY = 'ledgerline_franchise_sales_v1'
const BDOS_STORAGE_KEY = 'ledgerline_franchise_bdos_v1'
const PAGE_SIZE = 10

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'amount_desc', label: 'Amount: High to low' },
  { value: 'amount_asc', label: 'Amount: Low to high' },
]

const BDO_FIELDS = [
  {
    name: 'name',
    label: 'BDO name',
    type: 'text',
    required: true,
    placeholder: 'e.g. Rahul Menon',
    span: 'half',
  },
  {
    name: 'phone',
    label: 'Phone / Contact',
    type: 'text',
    required: true,
    placeholder: 'e.g. 9876543210',
    span: 'half',
  },
  {
    name: 'region',
    label: 'Region / Territory',
    type: 'text',
    placeholder: 'e.g. Kochi',
    span: 'full',
  },
]

const SALE_FIELDS = [
  {
    name: 'customerName',
    label: 'Customer name',
    type: 'text',
    required: true,
    placeholder: 'e.g. ESTA Kerala',
    span: 'half',
  },
  {
    name: 'bdoName',
    label: 'BDO name',
    type: 'text',
    required: true,
    placeholder: 'e.g. Rahul Menon',
    span: 'half',
  },
  {
    name: 'productName',
    label: 'Product / Package',
    type: 'text',
    required: true,
    placeholder: 'e.g. Standard Franchise Kit',
    span: 'half',
  },
  {
    name: 'location',
    label: 'Location',
    type: 'text',
    placeholder: 'e.g. Ernakulam',
    span: 'half',
  },
  {
    name: 'amount',
    label: 'Sale amount (INR)',
    type: 'number',
    min: 0,
    step: '0.01',
    required: true,
    placeholder: '0.00',
    span: 'half',
  },
  {
    name: 'date',
    label: 'Sale date',
    type: 'date',
    required: true,
    placeholder: 'dd/mm/yyyy',
    span: 'half',
  },
]

function CheckIcon() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

function ChartBarIcon() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="12" y1="20" x2="12" y2="10" />
      <line x1="18" y1="20" x2="18" y2="4" />
      <line x1="6" y1="20" x2="6" y2="16" />
    </svg>
  )
}

function TagIcon() {
  return (
    <svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  )
}

function CalculatorFabIcon() {
  return (
    <svg
      width={17}
      height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <line x1="8" y1="6" x2="16" y2="6" />
      <line x1="8" y1="11" x2="8.01" y2="11" />
      <line x1="12" y1="11" x2="12.01" y2="11" />
      <line x1="16" y1="11" x2="16.01" y2="11" />
      <line x1="8" y1="15" x2="8.01" y2="15" />
      <line x1="12" y1="15" x2="12.01" y2="15" />
      <line x1="16" y1="15" x2="16.01" y2="15" />
      <line x1="8" y1="19" x2="8.01" y2="19" />
      <line x1="12" y1="19" x2="16" y2="19" />
    </svg>
  )
}

export function FranchiseTrackerPage({ onNavigate }) {
  const [sales, setSales] = useState(() => loadStoredRecords(SALES_STORAGE_KEY))
  const [bdos, setBdos] = useState(() => loadStoredRecords(BDOS_STORAGE_KEY))

  const [searchInput, setSearchInput] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [bdoFilter, setBdoFilter] = useState('all')
  const [customerFilter, setCustomerFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [locationFilter, setLocationFilter] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [appliedFilters, setAppliedFilters] = useState({
    query: '',
    bdo: 'all',
    customer: 'all',
    fromDate: '',
    toDate: '',
    location: '',
    sortBy: 'newest',
  })

  const [bdoProductOpen, setBdoProductOpen] = useState(true)
  const [advancesOpen, setAdvancesOpen] = useState(true)
  const [directoryOpen, setDirectoryOpen] = useState(false)
  const [page, setPage] = useState(1)

  const [bdoModalOpen, setBdoModalOpen] = useState(false)
  const [saleModalOpen, setSaleModalOpen] = useState(false)

  const bdoOptions = useMemo(() => {
    const names = new Set([
      ...bdos.map((b) => b.name).filter(Boolean),
      ...sales.map((s) => s.bdoName).filter(Boolean),
    ])
    return [
      { value: 'all', label: 'All BDOs' },
      ...Array.from(names).map((name) => ({ value: name, label: name })),
    ]
  }, [bdos, sales])

  const customerOptions = useMemo(() => {
    const names = new Set(sales.map((s) => s.customerName).filter(Boolean))
    return [
      { value: 'all', label: 'All customers' },
      ...Array.from(names).map((name) => ({ value: name, label: name })),
    ]
  }, [sales])

  const filteredSales = useMemo(() => {
    const q = appliedFilters.query.trim().toLowerCase()
    const loc = appliedFilters.location.trim().toLowerCase()

    const matches = sales.filter((item) => {
      if (appliedFilters.bdo !== 'all' && item.bdoName !== appliedFilters.bdo) {
        return false
      }
      if (
        appliedFilters.customer !== 'all' &&
        item.customerName !== appliedFilters.customer
      ) {
        return false
      }
      if (appliedFilters.fromDate && item.date && item.date < appliedFilters.fromDate) {
        return false
      }
      if (appliedFilters.toDate && item.date && item.date > appliedFilters.toDate) {
        return false
      }
      if (loc && !String(item.location || '').toLowerCase().includes(loc)) {
        return false
      }
      if (q) {
        const hay = `${item.customerName} ${item.bdoName} ${item.productName} ${item.location}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    const sorted = [...matches]
    if (appliedFilters.sortBy === 'amount_desc') {
      sorted.sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
    } else if (appliedFilters.sortBy === 'amount_asc') {
      sorted.sort((a, b) => Number(a.amount || 0) - Number(b.amount || 0))
    } else {
      sorted.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
    }
    return sorted
  }, [sales, appliedFilters])

  const totalSalesAmount = useMemo(
    () => filteredSales.reduce((sum, s) => sum + (Number(s.amount) || 0), 0),
    [filteredSales],
  )

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedSales = filteredSales.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const handleApplyFilters = (event) => {
    event?.preventDefault()
    setAppliedFilters({
      query: searchInput,
      bdo: bdoFilter,
      customer: customerFilter,
      fromDate,
      toDate,
      location: locationFilter,
      sortBy,
    })
    setPage(1)
  }

  const handleAddBdo = (values) => {
    const next = [
      { id: createRecordId('bdo'), ...values, createdAt: Date.now() },
      ...bdos,
    ]
    setBdos(next)
    saveStoredRecords(BDOS_STORAGE_KEY, next)
    setBdoModalOpen(false)
  }

  const handleAddSale = (values) => {
    const next = [
      { id: createRecordId('fsale'), ...values, createdAt: Date.now() },
      ...sales,
    ]
    setSales(next)
    saveStoredRecords(SALES_STORAGE_KEY, next)
    setSaleModalOpen(false)
    setPage(1)
  }

  return (
    <section className="franchise-page">
      <header className="franchise-page__header">
        <p className="franchise-page__eyebrow">FY 2026–27 · INR</p>
        <h1 className="franchise-page__title">Franchise tracker</h1>
      </header>

      <div className="franchise-card">
        <div className="franchise-sales-bar">
          <div>
            <h2 className="franchise-card__title">Franchise sales</h2>
            <p className="franchise-card__subtitle">
              Track cash sales, billed franchise sales, and remaining customer payments by BDO.
            </p>
          </div>

          <div className="franchise-sales-bar__actions">
            <button
              type="button"
              className="franchise-pill-btn"
              onClick={() => setBdoModalOpen(true)}
            >
              Add BDO
            </button>
            <button
              type="button"
              className="franchise-pill-btn franchise-pill-btn--primary"
              onClick={() => setSaleModalOpen(true)}
            >
              Record sale
            </button>
            <button
              type="button"
              className="franchise-pill-btn"
              onClick={() => onNavigate?.('/sales/invoices')}
            >
              <PlusIcon />
              <span>Franchise invoice</span>
            </button>
            <button
              type="button"
              className="franchise-pill-btn"
              onClick={() => onNavigate?.('/finance/income')}
            >
              View in Income
            </button>
          </div>
        </div>
      </div>

      <div className="franchise-card">
        <h2 className="franchise-card__title">Filter sales and payments</h2>

        <form className="franchise-search-row" onSubmit={handleApplyFilters}>
          <div className="franchise-search-wrap">
            <span className="franchise-search-wrap__icon">
              <SearchIcon />
            </span>
            <input
              type="search"
              className="franchise-search-input"
              placeholder="Search franchise sales"
              aria-label="Search franchise sales"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                className="franchise-search-clear"
                onClick={() => {
                  setSearchInput('')
                  setAppliedFilters((prev) => ({ ...prev, query: '' }))
                }}
                aria-label="Clear search"
              >
                <CloseModalIcon />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="franchise-search-submit"
            aria-label="Apply search"
          >
            <ArrowRightIcon />
          </button>
        </form>

        <div className="franchise-filters">
          <button
            type="button"
            className="franchise-filters__trigger"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
          >
            <span className="franchise-filters__trigger-label">
              <FilterLinesIcon />
              <span>Filters</span>
            </span>
            <ChevronDownIcon
              className={`franchise-filters__chevron ${
                filtersOpen ? 'franchise-filters__chevron--open' : ''
              }`}
            />
          </button>

          {filtersOpen && (
            <div className="franchise-filters__panel">
              <div className="franchise-filters__grid">
                <div className="franchise-filter-field">
                  <label className="franchise-filter-field__label">BDO</label>
                  <CustomSelect
                    value={bdoFilter}
                    onChange={setBdoFilter}
                    options={bdoOptions}
                  />
                </div>

                <div className="franchise-filter-field">
                  <label className="franchise-filter-field__label">Customer</label>
                  <CustomSelect
                    value={customerFilter}
                    onChange={setCustomerFilter}
                    options={customerOptions}
                  />
                </div>

                <div className="franchise-filter-field">
                  <label
                    htmlFor="franchise-from-date"
                    className="franchise-filter-field__label"
                  >
                    From date
                  </label>
                  <CustomDatePicker
                    id="franchise-from-date"
                    value={fromDate}
                    onChange={setFromDate}
                  />
                </div>

                <div className="franchise-filter-field">
                  <label
                    htmlFor="franchise-to-date"
                    className="franchise-filter-field__label"
                  >
                    To date
                  </label>
                  <CustomDatePicker
                    id="franchise-to-date"
                    value={toDate}
                    onChange={setToDate}
                  />
                </div>

                <div className="franchise-filter-field">
                  <label
                    htmlFor="franchise-location"
                    className="franchise-filter-field__label"
                  >
                    Location (cash sales only)
                  </label>
                  <input
                    id="franchise-location"
                    type="text"
                    className="franchise-input"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                  />
                </div>

                <div className="franchise-filter-field">
                  <label className="franchise-filter-field__label">
                    Sort cash sale history
                  </label>
                  <CustomSelect
                    value={sortBy}
                    onChange={setSortBy}
                    options={SORT_OPTIONS}
                  />
                </div>
              </div>

              <div className="franchise-filters__footer">
                <button
                  type="button"
                  className="franchise-pill-btn franchise-pill-btn--primary"
                  onClick={handleApplyFilters}
                >
                  <CheckIcon />
                  <span>Apply</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="franchise-card">
        <h2 className="franchise-card__title">Sales overview</h2>
        <p className="franchise-card__subtitle">All sale and invoice dates.</p>

        <div className="franchise-kpi-grid">
          <div className="franchise-kpi-box">
            <p className="franchise-kpi-box__label">Total sales</p>
            <p className="franchise-kpi-box__value">{formatINR(totalSalesAmount)}</p>
            <p className="franchise-kpi-box__hint">
              Cash sales plus franchise invoices; receipts are not counted again.
            </p>
          </div>

          <div className="franchise-kpi-box">
            <p className="franchise-kpi-box__label">Franchises sold</p>
            <p className="franchise-kpi-box__value">{filteredSales.length}</p>
            <p className="franchise-kpi-box__hint">
              One per recorded franchise sale or franchise invoice.
            </p>
          </div>

          <div className="franchise-kpi-box">
            <p className="franchise-kpi-box__label">Remaining after advances</p>
            <p className="franchise-kpi-box__value">{formatINR(0)}</p>
            <p className="franchise-kpi-box__hint">
              Current balance on invoices with an advance already applied.
            </p>
          </div>
        </div>
      </div>

      <div className="franchise-analytics-grid">
        <div className="franchise-analytics-card">
          <p className="franchise-analytics-card__eyebrow">Sales distribution</p>
          <h3 className="franchise-analytics-card__title">Sales share by BDO</h3>
          <p className="franchise-analytics-card__subtitle">
            Share of total franchise sales for the selected filters.
          </p>
          <div className="franchise-muted-box">
            {filteredSales.length === 0
              ? 'No positive sales to chart for the selected filters.'
              : `${filteredSales.length} recorded sale(s) totaling ${formatINR(totalSalesAmount)}.`}
          </div>
        </div>

        <div className="franchise-analytics-card">
          <p className="franchise-analytics-card__eyebrow">Product performance</p>
          <h3 className="franchise-analytics-card__title">Sales by product</h3>
          <p className="franchise-analytics-card__subtitle">
            Product line amounts before invoice tax. Manual entries and services are grouped separately.
          </p>
          <div className="franchise-muted-box">
            {filteredSales.length === 0
              ? 'No product sales to chart for the selected filters.'
              : `${filteredSales.length} product line(s) recorded.`}
          </div>
        </div>

        <div className="franchise-analytics-card">
          <p className="franchise-analytics-card__eyebrow">Collections</p>
          <h3 className="franchise-analytics-card__title">Balance due by BDO</h3>
          <p className="franchise-analytics-card__subtitle">
            Remaining balances on invoices that already have an advance applied.
          </p>
          <div className="franchise-muted-box">
            No remaining balances after advances for the selected filters.
          </div>
        </div>
      </div>

      <div className="franchise-card franchise-card--flush">
        <button
          type="button"
          className="franchise-accordion-trigger"
          onClick={() => setBdoProductOpen((prev) => !prev)}
          aria-expanded={bdoProductOpen}
        >
          <span className="franchise-accordion-trigger__left">
            <span className="franchise-accordion-icon">
              <ChartBarIcon />
            </span>
            <span className="franchise-accordion-title">
              Sales by BDO &amp; product type
            </span>
          </span>
          <ChevronDownIcon
            className={`franchise-filters__chevron ${
              bdoProductOpen ? 'franchise-filters__chevron--open' : ''
            }`}
          />
        </button>

        {bdoProductOpen && (
          <div className="franchise-accordion-body">
            <p className="franchise-accordion-body__desc">
              Types are based on products selected from the catalog. Manual lines and services appear under No catalog product.
            </p>
            <div className="franchise-muted-box">
              {filteredSales.length === 0
                ? 'No franchise sales match the selected filters.'
                : `${filteredSales.length} matching sale(s) across ${bdoOptions.length - 1} BDO(s).`}
            </div>
          </div>
        )}
      </div>

      <div className="franchise-card franchise-card--flush">
        <button
          type="button"
          className="franchise-accordion-trigger"
          onClick={() => setAdvancesOpen((prev) => !prev)}
          aria-expanded={advancesOpen}
        >
          <span className="franchise-accordion-trigger__left">
            <span className="franchise-accordion-icon">
              <TagIcon />
            </span>
            <span>
              <span className="franchise-accordion-title">
                Remaining payments after advances
              </span>
              <span className="franchise-accordion-meta">0 open</span>
            </span>
          </span>
          <ChevronDownIcon
            className={`franchise-filters__chevron ${
              advancesOpen ? 'franchise-filters__chevron--open' : ''
            }`}
          />
        </button>

        {advancesOpen && (
          <div className="franchise-accordion-body">
            <p className="franchise-accordion-body__desc">
              Use the BDO and date filters above. The date range selects invoices by issue date; balances include all payments applied so far.
            </p>
            <div className="franchise-muted-box">
              No matching franchise invoices have both an applied advance and a remaining balance.
            </div>
          </div>
        )}
      </div>

      <div className="franchise-card">
        <h2 className="franchise-card__title">Cash sale history</h2>

        {paginatedSales.length === 0 ? (
          <p className="franchise-history-empty">
            No franchise sales match these filters.
          </p>
        ) : (
          <div className="franchise-table-wrap">
            <table className="franchise-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>BDO</th>
                  <th>Product</th>
                  <th>Location</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {paginatedSales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{sale.date || '—'}</td>
                    <td>{sale.customerName || '—'}</td>
                    <td>{sale.bdoName || '—'}</td>
                    <td>{sale.productName || '—'}</td>
                    <td>{sale.location || '—'}</td>
                    <td>{formatINR(sale.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <footer className="franchise-card__footer">
          <span>
            {filteredSales.length} sales · Page {safePage}
            {totalPages > 1 ? ` of ${totalPages}` : ''}
          </span>
          {totalPages > 1 && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="franchise-pill-btn"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="franchise-pill-btn"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </footer>
      </div>

      <div className="franchise-card franchise-card--flush">
        <button
          type="button"
          className="franchise-directory-btn"
          onClick={() => setDirectoryOpen((prev) => !prev)}
          aria-expanded={directoryOpen}
        >
          <span>{directoryOpen ? '▼' : '▶'}</span>
          <span>BDO directory · {bdos.length}</span>
        </button>

        {directoryOpen && (
          <div className="franchise-accordion-body">
            {bdos.length === 0 ? (
              <div className="franchise-muted-box" style={{ marginTop: 12 }}>
                No BDOs added yet. Click Add BDO above to register a BDO.
              </div>
            ) : (
              <div className="franchise-table-wrap">
                <table className="franchise-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Region</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bdos.map((bdo) => (
                      <tr key={bdo.id}>
                        <td>{bdo.name}</td>
                        <td>{bdo.phone}</td>
                        <td>{bdo.region || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        className="franchise-calculator-fab"
        onClick={() => onNavigate?.('/finance/calculator')}
      >
        <CalculatorFabIcon />
        <span>Calculator</span>
      </button>

      <CatalogModal
        isOpen={bdoModalOpen}
        eyebrow="Sales · Franchise tracker"
        title="Add BDO"
        fields={BDO_FIELDS}
        defaultValues={{ name: '', phone: '', region: '' }}
        submitLabel="Add BDO"
        onClose={() => setBdoModalOpen(false)}
        onSubmit={handleAddBdo}
      />

      <CatalogModal
        isOpen={saleModalOpen}
        eyebrow="Sales · Franchise tracker"
        title="Record sale"
        fields={SALE_FIELDS}
        defaultValues={{
          customerName: '',
          bdoName: bdos[0]?.name || '',
          productName: '',
          location: '',
          amount: '',
          date: new Date().toISOString().slice(0, 10),
        }}
        submitLabel="Record sale"
        onClose={() => setSaleModalOpen(false)}
        onSubmit={handleAddSale}
      />
    </section>
  )
}
