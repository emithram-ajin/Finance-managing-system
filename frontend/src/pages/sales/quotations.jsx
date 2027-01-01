import { useEffect, useMemo, useState } from 'react'
import { EditIcon, TrashIcon } from '../../components/catalog/CatalogIcons'
import { ConfirmDeleteModal } from '../../components/catalog/CatalogModal'
import { CustomDatePicker } from '../../components/common/CustomDatePicker'
import { CustomSelect } from '../../components/common/CustomSelect'
import { QuotationTemplateModal } from '../../components/sales/QuotationTemplateModal'
import { useAuth } from '../../context/AuthContext'
import { getCompanySettings } from '../../services/companySettingsService'
import { getCustomers } from '../../services/customerService'
import { getProducts } from '../../services/productService'
import {
  createQuotation,
  deleteQuotation,
  getQuotations,
  updateQuotation,
} from '../../services/quotationService'
import {
  createRecordId,
  formatINR,
  loadStoredRecords,
  saveStoredRecords,
} from '../../utils/formatters'
import './quotations.css'

const PRODUCTS_STORAGE_KEY = 'ledgerline_catalog_products_v1'
const CUSTOMERS_STORAGE_KEY = 'ledgerline_sales_customers_v1'
const QUOTATIONS_STORAGE_KEY = 'ledgerline_sales_quotations_v1'

const GST_RATE_OPTIONS = ['0', '5', '12', '18', '28']
const UNIT_OPTIONS = ['pcs', 'kg', 'hrs', 'set', 'box']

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

function loadInitialCustomers() {
  try {
    const raw = window.localStorage.getItem(CUSTOMERS_STORAGE_KEY)
    if (raw === null) {
      saveStoredRecords(CUSTOMERS_STORAGE_KEY, INITIAL_CUSTOMERS)
      return INITIAL_CUSTOMERS
    }
  } catch {
    return INITIAL_CUSTOMERS
  }
  return loadStoredRecords(CUSTOMERS_STORAGE_KEY)
}

function createEmptyProposalItem() {
  return {
    id: createRecordId('line'),
    productId: '',
    description: '',
    hsnCode: '',
    unit: 'pcs',
    qty: '1',
    rate: '',
    taxRate: '18',
  }
}

// Round currency values to 2 decimals so client preview matches server-side totals
function roundCurrency(value) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100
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

export function QuotationsPage({ onNavigate }) {
  const { user } = useAuth()

  const [mode, setMode] = useState('standard')
  const [customers, setCustomers] = useState(loadInitialCustomers)
  const [products, setProducts] = useState(() => loadStoredRecords(PRODUCTS_STORAGE_KEY))
  const [quotations, setQuotations] = useState(() => loadStoredRecords(QUOTATIONS_STORAGE_KEY))
  const [companySettings, setCompanySettings] = useState(null)

  const [editingQuotationId, setEditingQuotationId] = useState(null)
  const [proposalTitle, setProposalTitle] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [validUntil, setValidUntil] = useState('')
  const [notes, setNotes] = useState('')
  const [lineItems, setLineItems] = useState(() => [createEmptyProposalItem()])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [templateQuotation, setTemplateQuotation] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toastMessage, setToastMessage] = useState('')

  useEffect(() => {
    if (!toastMessage) return undefined
    const timer = setTimeout(() => setToastMessage(''), 3000)
    return () => clearTimeout(timer)
  }, [toastMessage])

  // Fetch customers from GET /api/customers for the Customer dropdown
  useEffect(() => {
    let cancelled = false
    getCustomers()
      .then((remoteCustomers) => {
        if (!cancelled && Array.isArray(remoteCustomers)) {
          setCustomers(remoteCustomers)
          saveStoredRecords(CUSTOMERS_STORAGE_KEY, remoteCustomers)
        }
      })
      .catch(() => {
        // Keep localStorage fallback when backend/DB is unavailable
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Load products, quotations, and company profile with localStorage fallback
  useEffect(() => {
    let cancelled = false

    Promise.allSettled([getProducts(), getQuotations(), getCompanySettings()]).then(
      ([prodRes, quoteRes, settingsRes]) => {
        if (cancelled) return

        if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value)) {
          setProducts(prodRes.value)
          saveStoredRecords(PRODUCTS_STORAGE_KEY, prodRes.value)
        }
        if (quoteRes.status === 'fulfilled' && Array.isArray(quoteRes.value)) {
          setQuotations(quoteRes.value)
          saveStoredRecords(QUOTATIONS_STORAGE_KEY, quoteRes.value)
        }
        if (settingsRes.status === 'fulfilled' && settingsRes.value) {
          setCompanySettings(settingsRes.value)
        }
      },
    )

    return () => {
      cancelled = true
    }
  }, [])

  const allCustomers = useMemo(() => customers, [customers])

  const activeProducts = useMemo(
    () => products.filter((item) => item.status !== 'inactive'),
    [products],
  )

  // Separate list: Standard quotation tab shows only quotations; Detailed proposal tab shows only proposals
  const visibleRecords = useMemo(
    () =>
      quotations.filter((q) =>
        mode === 'detailed' ? q.mode === 'detailed' : q.mode !== 'detailed',
      ),
    [quotations, mode],
  )

  const selectedCustomer = allCustomers.find(
    (c) => String(c.id || c._id) === String(customerId),
  )
  const selectedProduct = activeProducts.find((p) => p.id === productId)

  // Live GST-inclusive estimate shown on the form before saving
  const pricingSummary = useMemo(() => {
    if (mode === 'detailed') {
      let subtotal = 0
      let taxTotal = 0
      for (const item of lineItems) {
        const q = Math.max(0, Number(item.qty) || 0)
        const r = Math.max(0, Number(item.rate) || 0)
        const gst = Number.parseFloat(item.taxRate) || 0
        const lineSub = roundCurrency(q * r)
        const lineTax = roundCurrency((lineSub * gst) / 100)
        subtotal = roundCurrency(subtotal + lineSub)
        taxTotal = roundCurrency(taxTotal + lineTax)
      }
      return { subtotal, taxTotal, total: roundCurrency(subtotal + taxTotal), taxRate: 0, rate: 0 }
    }

    const qty = Math.max(0, Number(quantity) || 0)
    const rate = roundCurrency(selectedProduct?.price || 0)
    const taxRate = Number.parseFloat(selectedProduct?.taxRate) || 0
    const subtotal = roundCurrency(rate * qty)
    const taxTotal = roundCurrency((subtotal * taxRate) / 100)
    const total = roundCurrency(subtotal + taxTotal)
    return { qty, rate, taxRate, subtotal, taxTotal, total }
  }, [mode, quantity, selectedProduct, lineItems])

  const handleAddLineItem = () => {
    setLineItems((prev) => [...prev, createEmptyProposalItem()])
  }

  const handleUpdateLineItem = (id, key, value) => {
    setLineItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
    )
  }

  // Prefill description, HSN, unit, rate, and GST % when picking an existing catalog product
  const handleSelectCatalogProductForProposal = (rowId, selectedId) => {
    const prod = activeProducts.find((p) => p.id === selectedId)
    setLineItems((prev) =>
      prev.map((item) => {
        if (item.id !== rowId) return item
        if (!prod) {
          return { ...item, productId: '' }
        }
        return {
          ...item,
          productId: prod.id,
          description: prod.name,
          hsnCode: prod.hsnCode || '',
          unit: prod.unit || 'pcs',
          rate: String(prod.price ?? ''),
          taxRate: String(prod.taxRate ?? '18'),
        }
      }),
    )
  }

  const handleRemoveLineItem = (id) => {
    setLineItems((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev))
  }

  const resetForm = () => {
    setEditingQuotationId(null)
    setProposalTitle('')
    setCustomerId('')
    setProductId('')
    setQuantity('1')
    setValidUntil('')
    setNotes('')
    setLineItems([createEmptyProposalItem()])
  }

  const handleSwitchMode = (nextMode) => {
    if (nextMode === mode) return
    setMode(nextMode)
    if (editingQuotationId) {
      resetForm()
    }
  }

  const persistQuotations = (nextList) => {
    setQuotations(nextList)
    saveStoredRecords(QUOTATIONS_STORAGE_KEY, nextList)
  }

  const handleEditQuotation = (quotation) => {
    const targetMode = quotation.mode === 'detailed' ? 'detailed' : 'standard'
    setMode(targetMode)
    setEditingQuotationId(quotation.id)
    setProposalTitle(quotation.proposalTitle || '')
    setCustomerId(quotation.customerId || 'walk-in')
    setValidUntil(quotation.validUntil || '')
    setNotes(quotation.notes || '')

    if (targetMode === 'detailed') {
      const items =
        Array.isArray(quotation.lineItems) && quotation.lineItems.length > 0
          ? quotation.lineItems.map((item, idx) => ({
              id: `line-${idx}-${Date.now()}`,
              productId: item.productId || '',
              description: item.description || '',
              hsnCode: item.hsnCode || '',
              unit: item.unit || 'pcs',
              qty: String(item.qty || 1),
              rate: String(item.rate ?? ''),
              taxRate: String(item.taxRate ?? '0'),
            }))
          : [createEmptyProposalItem()]
      setLineItems(items)
    } else {
      const firstItem = quotation.lineItems?.[0]
      setProductId(firstItem?.productId || '')
      setQuantity(String(firstItem?.qty || 1))
    }

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return
    if (mode === 'standard' && (activeProducts.length === 0 || !selectedProduct)) return

    setIsSubmitting(true)
    const normalizedCustomerId =
      customerId && customerId !== 'walk-in' ? customerId : null

    const normalizedDetailedItems = lineItems
      .filter((item) => String(item?.description || '').trim() && Number(item?.rate) >= 0)
      .map((item) => {
        const qty = Math.max(1, Number(item.qty) || 1)
        const rate = roundCurrency(item.rate)
        const taxRate = Number.parseFloat(item.taxRate) || 0
        const lineSub = roundCurrency(qty * rate)
        const taxAmount = roundCurrency((lineSub * taxRate) / 100)
        return {
          productId: item.productId || null,
          isProposedProduct: !item.productId,
          description: String(item.description || '').trim(),
          hsnCode: item.hsnCode?.trim() || '',
          unit: item.unit || 'pcs',
          qty,
          rate,
          taxRate,
          taxAmount,
          lineTotal: roundCurrency(lineSub + taxAmount),
        }
      })

    const payload =
      mode === 'detailed'
        ? {
            mode: 'detailed',
            proposalTitle: proposalTitle.trim(),
            customerId: normalizedCustomerId,
            validUntil,
            notes: notes.trim(),
            lineItems: normalizedDetailedItems,
          }
        : {
            mode: 'standard',
            customerId: normalizedCustomerId,
            productId,
            quantity: Math.max(1, Number(quantity) || 1),
            validUntil,
            notes: notes.trim(),
          }

    // Build an optimistic/offline snapshot so the template works even if DB is disconnected
    const fallbackSnapshot = {
      id: editingQuotationId || createRecordId('qt'),
      quotationNumber:
        quotations.find((q) => q.id === editingQuotationId)?.quotationNumber ||
        `QT-${new Date().getFullYear()}-${String(quotations.length + 1).padStart(4, '0')}`,
      mode,
      proposalTitle: mode === 'detailed' ? proposalTitle.trim() : '',
      customerId: selectedCustomer ? selectedCustomer.id || selectedCustomer._id : null,
      customerName: selectedCustomer?.name || 'Walk-in Customer',
      customerContact: selectedCustomer?.contact || '',
      customerGstin:
        selectedCustomer?.gstStatus === 'Registered' ? selectedCustomer?.gstin || '' : '',
      customerAddress: selectedCustomer?.address || '',
      lineItems:
        mode === 'detailed'
          ? normalizedDetailedItems
          : [
              {
                productId: selectedProduct.id,
                isProposedProduct: false,
                description: selectedProduct.name,
                hsnCode: selectedProduct.hsnCode || '',
                unit: selectedProduct.unit || 'pcs',
                qty: payload.quantity,
                rate: pricingSummary.rate,
                taxRate: pricingSummary.taxRate,
                taxAmount: pricingSummary.taxTotal,
                lineTotal: pricingSummary.total,
              },
            ],
      subtotal: pricingSummary.subtotal,
      taxTotal: pricingSummary.taxTotal,
      total: pricingSummary.total,
      validUntil: payload.validUntil,
      notes: payload.notes,
      status: 'draft',
      preparedBy: user?.name || user?.email || 'Superadmin',
      createdAt: Date.now(),
    }

    const actionNoun = mode === 'detailed' ? 'proposal' : 'quotation'

    try {
      let savedQuotation = null
      if (editingQuotationId) {
        savedQuotation = await updateQuotation(editingQuotationId, payload)
      } else {
        savedQuotation = await createQuotation(payload)
      }

      const finalRecord = savedQuotation || fallbackSnapshot
      if (editingQuotationId) {
        persistQuotations(
          quotations.map((q) => (q.id === editingQuotationId ? finalRecord : q)),
        )
        setToastMessage(`Updated ${actionNoun} ${finalRecord.quotationNumber} successfully.`)
      } else {
        persistQuotations([finalRecord, ...quotations])
        setToastMessage(`Prepared ${actionNoun} ${finalRecord.quotationNumber} successfully.`)
      }

      resetForm()
      setTemplateQuotation(finalRecord)
    } catch {
      // Fallback to local storage when backend/DB is unavailable
      if (editingQuotationId) {
        persistQuotations(
          quotations.map((q) => (q.id === editingQuotationId ? fallbackSnapshot : q)),
        )
        setToastMessage(`Updated ${actionNoun} ${fallbackSnapshot.quotationNumber} successfully.`)
      } else {
        persistQuotations([fallbackSnapshot, ...quotations])
        setToastMessage(`Prepared ${actionNoun} ${fallbackSnapshot.quotationNumber} successfully.`)
      }
      resetForm()
      setTemplateQuotation(fallbackSnapshot)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    const targetId = deleteTarget.id
    const targetLabel = deleteTarget.quotationNumber || 'record'
    try {
      await deleteQuotation(targetId)
    } catch {
      // Fallback to local storage when backend/DB is unavailable
    }
    persistQuotations(quotations.filter((q) => q.id !== targetId))
    if (editingQuotationId === targetId) {
      resetForm()
    }
    setDeleteTarget(null)
    setToastMessage(`Deleted ${targetLabel} successfully.`)
  }

  const canSubmit =
    !isSubmitting &&
    (mode === 'detailed'
      ? lineItems.some(
          (item) =>
            String(item?.description || '').trim() &&
            Number(item?.rate) >= 0 &&
            Number(item?.qty) > 0,
        )
      : activeProducts.length > 0 && Boolean(productId) && Number(quantity) > 0)

  const isDetailed = mode === 'detailed'

  return (
    <section className="quotations-page">
      <header className="quotations-page__header">
        <p className="quotations-page__eyebrow">FY 2026–27 · INR</p>
        <h1 className="quotations-page__title">Quotations</h1>
      </header>

      <div className="quotations-tabs" role="tablist" aria-label="Quotation type">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'standard'}
          className={`quotations-tab ${mode === 'standard' ? 'quotations-tab--active' : ''}`}
          onClick={() => handleSwitchMode('standard')}
        >
          Standard quotation
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'detailed'}
          className={`quotations-tab ${mode === 'detailed' ? 'quotations-tab--active' : ''}`}
          onClick={() => handleSwitchMode('detailed')}
        >
          Detailed proposal
        </button>
      </div>

      <form className="quotations-card" onSubmit={handleSubmit}>
        <div className="quotations-card__banner">
          <h2 className="quotations-card__banner-title">
            {editingQuotationId
              ? isDetailed
                ? 'Edit detailed proposal'
                : 'Edit quotation'
              : isDetailed
                ? 'Prepare a detailed proposal'
                : 'Prepare a quotation'}
          </h2>
          <p className="quotations-card__banner-subtitle">
            From <strong>{user?.name || 'Superadmin'}</strong> · No invoice or payment is
            recorded.
          </p>
        </div>

        <div className="quotations-card__body">
          <div className="quotations-form-grid">
            {isDetailed && (
              <div className="quotations-field quotations-field--full">
                <label htmlFor="proposal-title" className="quotations-label">
                  Proposal title (optional)
                </label>
                <input
                  id="proposal-title"
                  type="text"
                  className="quotations-input"
                  placeholder="e.g. Annual Maintenance & Hardware Proposal"
                  value={proposalTitle}
                  onChange={(e) => setProposalTitle(e.target.value)}
                />
              </div>
            )}

            <div className="quotations-field">
              <label htmlFor="quotation-customer" className="quotations-label">
                Customer
              </label>
              <CustomSelect
                id="quotation-customer"
                value={customerId}
                onChange={setCustomerId}
                placeholder="Select a customer"
                options={[
                  ...allCustomers.map((customer) => {
                    const baseLabel = customer.contact
                      ? `${customer.name} (${customer.contact})`
                      : customer.name
                    return {
                      value: customer.id || customer._id,
                      label:
                        customer.status === 'inactive'
                          ? `${baseLabel} · Inactive`
                          : baseLabel,
                    }
                  }),
                  { value: 'walk-in', label: 'Walk-in Customer' },
                ]}
              />
            </div>

            {mode === 'standard' ? (
              <>
                <div className="quotations-field">
                  <label htmlFor="quotation-product" className="quotations-label">
                    Product
                  </label>
                  <CustomSelect
                    id="quotation-product"
                    value={productId}
                    onChange={setProductId}
                    placeholder="Select a product"
                    options={activeProducts.map((product) => ({
                      value: product.id,
                      label: `${product.name} (${formatINR(product.price)})`,
                    }))}
                  />
                </div>

                <div className="quotations-field">
                  <label htmlFor="quotation-qty" className="quotations-label">
                    Quantity
                  </label>
                  <input
                    id="quotation-qty"
                    type="number"
                    min="1"
                    step="1"
                    className="quotations-input"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>

                <div className="quotations-field">
                  <label htmlFor="quotation-valid-until" className="quotations-label">
                    Valid until (optional)
                  </label>
                  <CustomDatePicker
                    id="quotation-valid-until"
                    value={validUntil}
                    onChange={setValidUntil}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="quotations-field">
                  <label htmlFor="quotation-valid-until" className="quotations-label">
                    Valid until (optional)
                  </label>
                  <CustomDatePicker
                    id="quotation-valid-until"
                    value={validUntil}
                    onChange={setValidUntil}
                  />
                </div>

                <div className="quotations-field quotations-field--full">
                  <div className="quotations-line-items">
                    <div className="quotations-line-items__head">
                      <span>Proposed products &amp; line items</span>
                      <button
                        type="button"
                        className="quotations-line-items__add"
                        onClick={handleAddLineItem}
                      >
                        + Propose product
                      </button>
                    </div>
                    {lineItems.map((item) => (
                      <div key={item.id} className="quotations-line-row">
                        <select
                          className="quotations-input"
                          aria-label="Pick from catalog or custom"
                          value={item.productId}
                          onChange={(e) =>
                            handleSelectCatalogProductForProposal(item.id, e.target.value)
                          }
                        >
                          <option value="">Custom proposed product</option>
                          {activeProducts.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name} ({formatINR(product.price)})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          className="quotations-input"
                          placeholder="Proposed product / service name"
                          aria-label="Item description"
                          value={item.description}
                          onChange={(e) =>
                            handleUpdateLineItem(item.id, 'description', e.target.value)
                          }
                        />
                        <input
                          type="number"
                          min="1"
                          step="1"
                          className="quotations-input"
                          placeholder="Qty"
                          aria-label="Quantity"
                          value={item.qty}
                          onChange={(e) =>
                            handleUpdateLineItem(item.id, 'qty', e.target.value)
                          }
                        />
                        <select
                          className="quotations-input"
                          aria-label="Unit"
                          value={item.unit}
                          onChange={(e) =>
                            handleUpdateLineItem(item.id, 'unit', e.target.value)
                          }
                        >
                          {UNIT_OPTIONS.map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="quotations-input"
                          placeholder="Rate (INR)"
                          aria-label="Rate"
                          value={item.rate}
                          onChange={(e) =>
                            handleUpdateLineItem(item.id, 'rate', e.target.value)
                          }
                        />
                        <select
                          className="quotations-input"
                          aria-label="GST percentage"
                          value={item.taxRate}
                          onChange={(e) =>
                            handleUpdateLineItem(item.id, 'taxRate', e.target.value)
                          }
                        >
                          {GST_RATE_OPTIONS.map((gst) => (
                            <option key={gst} value={gst}>
                              GST {gst}%
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="quotations-line-remove"
                          onClick={() => handleRemoveLineItem(item.id)}
                          aria-label="Remove line item"
                          title="Remove line item"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="quotations-field quotations-field--full">
              <label htmlFor="quotation-notes" className="quotations-label">
                Notes or terms (optional)
              </label>
              <textarea
                id="quotation-notes"
                rows={3}
                className="quotations-textarea"
                placeholder="For example, availability or quotation validity"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          {mode === 'standard' && activeProducts.length === 0 && (
            <div className="quotations-warning" role="status">
              Add an active product to the catalog.
            </div>
          )}

          <div className="quotations-actions">
            <div className="quotations-total">
              Subtotal: {formatINR(pricingSummary.subtotal)} · GST:{' '}
              {formatINR(pricingSummary.taxTotal)} · Estimated total (incl. GST):{' '}
              <strong>{formatINR(pricingSummary.total)}</strong>
            </div>

            <div className="quotations-actions__buttons">
              {editingQuotationId && (
                <button
                  type="button"
                  className="quotations-cancel-btn"
                  onClick={resetForm}
                >
                  Cancel edit
                </button>
              )}
              <button
                type="submit"
                className="quotations-submit-btn"
                disabled={!canSubmit}
              >
                {isSubmitting
                  ? 'Saving...'
                  : editingQuotationId
                    ? isDetailed
                      ? 'Update proposal'
                      : 'Update quotation'
                    : isDetailed
                      ? 'Prepare proposal'
                      : 'Prepare quotation'}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Separated list: shows only Standard quotations OR only Detailed proposals */}
      <div className="quotations-list-card">
        <div className="quotations-list-card__header">
          <div>
            <h2 className="quotations-list-card__title">
              {isDetailed ? 'Prepared Proposals' : 'Prepared Quotations'}
            </h2>
            <p className="quotations-list-card__subtitle">
              {isDetailed
                ? 'Open any proposal in the downloadable PDF template, edit details, or remove it.'
                : 'Open any quotation in the downloadable PDF template, edit details, or remove it.'}
            </p>
          </div>
          <span className="quotations-list-card__count">
            {visibleRecords.length}{' '}
            {isDetailed
              ? visibleRecords.length === 1
                ? 'proposal'
                : 'proposals'
              : visibleRecords.length === 1
                ? 'quotation'
                : 'quotations'}
          </span>
        </div>

        {visibleRecords.length === 0 ? (
          <div className="quotations-list-empty">
            {isDetailed
              ? 'No proposals prepared yet. Propose a product above to create one.'
              : 'No quotations prepared yet. Select a customer and product above to create one.'}
          </div>
        ) : (
          <div className="quotations-table-wrap">
            <table className="quotations-table">
              <thead>
                <tr>
                  <th>{isDetailed ? 'Proposal #' : 'Quotation #'}</th>
                  <th>Customer</th>
                  <th>{isDetailed ? 'Proposal / Items' : 'Product'}</th>
                  <th>Total (incl. GST)</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleRecords.map((record) => {
                  const firstItem = record.lineItems?.[0]
                  const itemCount = record.lineItems?.length || 0
                  const itemSummary =
                    record.mode === 'detailed'
                      ? record.proposalTitle ||
                        (itemCount > 1
                          ? `${firstItem?.description || 'Items'} (+${itemCount - 1} more)`
                          : firstItem?.description || '—')
                      : firstItem?.description || record.productName || '—'
                  return (
                    <tr key={record.id}>
                      <td className="quotations-table__num">
                        {record.quotationNumber || '—'}
                      </td>
                      <td>{record.customerName || 'Walk-in Customer'}</td>
                      <td>{itemSummary}</td>
                      <td className="quotations-table__total">
                        {formatINR(record.total || 0)}
                      </td>
                      <td>
                        <div className="quotations-table__actions">
                          <button
                            type="button"
                            className="quotations-icon-btn"
                            onClick={() => setTemplateQuotation(record)}
                            aria-label={`Open template for ${record.quotationNumber}`}
                            title="View / Download PDF"
                          >
                            <DocumentIcon />
                          </button>
                          <button
                            type="button"
                            className="quotations-icon-btn"
                            onClick={() => handleEditQuotation(record)}
                            aria-label={`Edit ${record.quotationNumber}`}
                            title={isDetailed ? 'Edit proposal' : 'Edit quotation'}
                          >
                            <EditIcon />
                          </button>
                          <button
                            type="button"
                            className="quotations-icon-btn quotations-icon-btn--danger"
                            onClick={() => setDeleteTarget(record)}
                            aria-label={`Delete ${record.quotationNumber}`}
                            title={isDetailed ? 'Delete proposal' : 'Delete quotation'}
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

      <button
        type="button"
        className="quotations-calculator-fab"
        onClick={() => onNavigate?.('/finance/calculator')}
      >
        <CalculatorFabIcon />
        <span>Calculator</span>
      </button>

      {templateQuotation && (
        <QuotationTemplateModal
          quotation={templateQuotation}
          companySettings={companySettings}
          onClose={() => setTemplateQuotation(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          recordName={deleteTarget.quotationNumber || 'this record'}
          itemLabel={deleteTarget.mode === 'detailed' ? 'proposal' : 'quotation'}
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
