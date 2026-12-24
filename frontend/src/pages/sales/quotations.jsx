import { useMemo, useState } from 'react'
import { TrashIcon } from '../../components/catalog/CatalogIcons'
import { CustomDatePicker } from '../../components/common/CustomDatePicker'
import { CustomSelect } from '../../components/common/CustomSelect'
import { useAuth } from '../../context/AuthContext'
import {
  createRecordId,
  formatINR,
  loadStoredRecords,
  saveStoredRecords,
} from '../../utils/formatters'
import './quotations.css'

const PRODUCTS_STORAGE_KEY = 'ledgerline_catalog_products_v1'
const QUOTATIONS_STORAGE_KEY = 'ledgerline_sales_quotations_v1'

const DEFAULT_CUSTOMERS = [
  { id: 'cust-1', name: 'Acme Distributors Pvt Ltd' },
  { id: 'cust-2', name: 'Sunrise Retail Co.' },
  { id: 'cust-3', name: 'Vertex Enterprises' },
]

export function QuotationsPage({ onNavigate }) {
  const { user } = useAuth()
  const [mode, setMode] = useState('standard')
  const [customerId, setCustomerId] = useState('')
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [validUntil, setValidUntil] = useState('')
  const [notes, setNotes] = useState('')
  const [lineItems, setLineItems] = useState([
    { id: 'line-1', description: '', qty: '1', rate: '' },
  ])
  const [savedMessage, setSavedMessage] = useState('')

  const activeProducts = useMemo(() => {
    const stored = loadStoredRecords(PRODUCTS_STORAGE_KEY)
    return stored.filter((item) => item.status !== 'inactive')
  }, [])

  const selectedProduct = activeProducts.find((p) => p.id === productId)

  const estimatedTotal = useMemo(() => {
    if (mode === 'standard') {
      const qty = Math.max(0, Number(quantity) || 0)
      const price = Number(selectedProduct?.price || 0)
      return qty * price
    }
    return lineItems.reduce((sum, item) => {
      const q = Math.max(0, Number(item.qty) || 0)
      const r = Math.max(0, Number(item.rate) || 0)
      return sum + q * r
    }, 0)
  }, [mode, quantity, selectedProduct, lineItems])

  const handleAddLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      { id: createRecordId('line'), description: '', qty: '1', rate: '' },
    ])
  }

  const handleUpdateLineItem = (id, key, value) => {
    setLineItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
    )
  }

  const handleRemoveLineItem = (id) => {
    setLineItems((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (mode === 'standard' && activeProducts.length === 0) return

    const existing = loadStoredRecords(QUOTATIONS_STORAGE_KEY)
    const customer = DEFAULT_CUSTOMERS.find((c) => c.id === customerId)
    const newQuotation = {
      id: createRecordId('qt'),
      mode,
      customerName: customer?.name || 'Walk-in Customer',
      productName: selectedProduct?.name || '',
      quantity: Number(quantity) || 1,
      validUntil,
      notes: notes.trim(),
      lineItems: mode === 'detailed' ? lineItems : [],
      total: estimatedTotal,
      createdAt: Date.now(),
    }

    saveStoredRecords(QUOTATIONS_STORAGE_KEY, [newQuotation, ...existing])
    setSavedMessage('Quotation prepared and saved locally. No invoice or payment was recorded.')
    setNotes('')
  }

  const canSubmit =
    mode === 'detailed'
      ? lineItems.some((item) => item.description.trim() && Number(item.rate) > 0)
      : activeProducts.length > 0 && Boolean(productId)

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
          onClick={() => {
            setMode('standard')
            setSavedMessage('')
          }}
        >
          Standard quotation
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'detailed'}
          className={`quotations-tab ${mode === 'detailed' ? 'quotations-tab--active' : ''}`}
          onClick={() => {
            setMode('detailed')
            setSavedMessage('')
          }}
        >
          Detailed quotation
        </button>
      </div>

      <form className="quotations-card" onSubmit={handleSubmit}>
        <div className="quotations-card__banner">
          <h2 className="quotations-card__banner-title">Prepare a quotation</h2>
          <p className="quotations-card__banner-subtitle">
            From <strong>{user?.name || 'test1'}</strong> · No invoice or payment is recorded.
          </p>
        </div>

        <div className="quotations-card__body">
          <div className="quotations-form-grid">
            <div className="quotations-field">
              <label htmlFor="quotation-customer" className="quotations-field__label">
                Customer
              </label>
              <CustomSelect
                id="quotation-customer"
                size="lg"
                value={customerId}
                onChange={setCustomerId}
                placeholder="Select a customer"
                options={[
                  { value: '', label: 'Select a customer' },
                  ...DEFAULT_CUSTOMERS.map((cust) => ({
                    value: cust.id,
                    label: cust.name,
                  })),
                ]}
              />
            </div>

            {mode === 'standard' ? (
              <>
                <div className="quotations-field">
                  <label htmlFor="quotation-product" className="quotations-field__label">
                    Product
                  </label>
                  <CustomSelect
                    id="quotation-product"
                    size="lg"
                    value={productId}
                    onChange={setProductId}
                    placeholder="Select a product"
                    options={[
                      { value: '', label: 'Select a product' },
                      ...activeProducts.map((prod) => ({
                        value: prod.id,
                        label: `${prod.name} (${formatINR(prod.price)})`,
                      })),
                    ]}
                  />
                </div>

                <div className="quotations-field">
                  <label htmlFor="quotation-quantity" className="quotations-field__label">
                    Quantity
                  </label>
                  <input
                    id="quotation-quantity"
                    type="number"
                    min="1"
                    className="quotations-input"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <div className="quotations-field">
                <label htmlFor="quotation-validity" className="quotations-field__label">
                  Valid until
                </label>
                <CustomDatePicker
                  id="quotation-validity"
                  size="lg"
                  value={validUntil}
                  onChange={setValidUntil}
                />
              </div>
            )}

            <div className="quotations-field quotations-field--full">
              <label htmlFor="quotation-notes" className="quotations-field__label">
                Notes or terms (optional)
              </label>
              <textarea
                id="quotation-notes"
                className="quotations-textarea"
                placeholder="For example, availability or quotation validity"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          {mode === 'detailed' && (
            <div className="quotations-line-items">
              <div className="quotations-line-items__header">
                <span>Line items</span>
                <button
                  type="button"
                  className="quotations-line-items__add"
                  onClick={handleAddLineItem}
                >
                  + Add item
                </button>
              </div>
              {lineItems.map((item) => (
                <div key={item.id} className="quotations-line-row">
                  <input
                    type="text"
                    className="quotations-input"
                    placeholder="Item or service description"
                    value={item.description}
                    onChange={(e) =>
                      handleUpdateLineItem(item.id, 'description', e.target.value)
                    }
                  />
                  <input
                    type="number"
                    min="1"
                    className="quotations-input"
                    placeholder="Qty"
                    value={item.qty}
                    onChange={(e) => handleUpdateLineItem(item.id, 'qty', e.target.value)}
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="quotations-input"
                    placeholder="Rate (INR)"
                    value={item.rate}
                    onChange={(e) => handleUpdateLineItem(item.id, 'rate', e.target.value)}
                  />
                  <button
                    type="button"
                    className="quotations-line-remove"
                    onClick={() => handleRemoveLineItem(item.id)}
                    aria-label="Remove line item"
                  >
                    <TrashIcon />
                  </button>
                </div>
              ))}
            </div>
          )}

          {mode === 'standard' && activeProducts.length === 0 && (
            <div
              className="quotations-notice"
              role="status"
              onClick={() => onNavigate?.('/catalog/products')}
              style={{ cursor: onNavigate ? 'pointer' : 'default' }}
            >
              Add an active product to the catalog.
            </div>
          )}

          {savedMessage && (
            <div className="quotations-notice quotations-notice--success" role="status">
              {savedMessage}
            </div>
          )}

          {(mode === 'detailed' || activeProducts.length > 0) && (
            <div className="quotations-actions">
              <div className="quotations-total">
                Estimated total: <strong>{formatINR(estimatedTotal)}</strong>
              </div>
              <button
                type="submit"
                className="quotations-submit-btn"
                disabled={!canSubmit}
              >
                Prepare quotation
              </button>
            </div>
          )}
        </div>
      </form>
    </section>
  )
}
