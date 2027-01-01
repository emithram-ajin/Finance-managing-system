import { useEffect, useState } from 'react'
import { formatINR } from '../../utils/formatters'
import { CloseModalIcon, PlusIcon } from './CatalogIcons'
import { CustomSelect } from '../common/CustomSelect'
import { CustomDatePicker } from '../common/CustomDatePicker'

function buildInitialValues(fields, defaultValues, initialRecord) {
  const base = { ...defaultValues }
  if (!initialRecord) return base

  for (const field of fields) {
    const val = initialRecord[field.name]
    base[field.name] = val !== undefined && val !== null ? String(val) : ''
  }
  return base
}

function getFieldSpanClass(span) {
  if (span === 2 || span === 'full') return 'col-span-full'
  if (span === 'third') return 'col-span-full sm:col-span-2'
  return 'col-span-full sm:col-span-3'
}

function generateCatalogCode(fieldName) {
  const prefix = fieldName === 'sku' ? 'PRD' : 'SRV'
  const randomDigits = Math.floor(1000 + Math.random() * 9000)
  return `${prefix}-${randomDigits}`
}

export function CatalogModal({
  isOpen,
  title,
  eyebrow = 'Catalog record · INR',
  fields,
  defaultValues,
  initialRecord,
  isEditMode = false,
  submitLabel,
  onClose,
  onSubmit,
}) {
  const [values, setValues] = useState(() =>
    buildInitialValues(fields, defaultValues, initialRecord),
  )
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleChange = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const validate = () => {
    const nextErrors = {}
    for (const field of fields) {
      if (field.showWhen && !field.showWhen(values)) {
        continue
      }
      const raw = (values[field.name] ?? '').toString().trim()
      if (field.required && !raw) {
        nextErrors[field.name] = `${field.label} is required.`
        continue
      }
      if (field.type === 'number' && raw !== '') {
        const numeric = Number(raw)
        if (!Number.isFinite(numeric) || numeric < 0) {
          nextErrors[field.name] = `Enter a valid non-negative number.`
        }
      }
    }
    return nextErrors
  }

  const handleFormSubmit = (event) => {
    event.preventDefault()
    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    const normalized = {}
    for (const field of fields) {
      const raw = (values[field.name] ?? '').toString().trim()
      if (field.type === 'number') {
        normalized[field.name] = raw === '' ? null : Number(raw)
      } else {
        normalized[field.name] = raw
      }
    }

    onSubmit(normalized)
  }

  // Live GST & margin calculation preview (only shown for catalog price/tax forms)
  const hasPriceField = fields.some((f) => f.name === 'price')
  const sellingPrice = Number(values.price) || 0
  const costPriceRaw = values.costPrice
  const hasCostField = fields.some((f) => f.name === 'costPrice')
  const hasCostPrice = hasCostField && costPriceRaw !== '' && Number.isFinite(Number(costPriceRaw))
  const costPrice = hasCostPrice ? Number(costPriceRaw) : 0
  const gstRate = Number(values.taxRate) || 0
  const gstAmount = (sellingPrice * gstRate) / 100
  const totalWithGst = sellingPrice + gstAmount
  const unitMargin = sellingPrice - costPrice
  const marginPct =
    sellingPrice > 0 ? Math.round((unitMargin / sellingPrice) * 1000) / 10 : 0

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-[18px] backdrop-blur-[3px]"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        className="flex max-h-[calc(100vh-36px)] w-full max-w-[660px] flex-col overflow-hidden rounded-[18px] border border-[#d8e7ea] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.18),0_4px_16px_rgba(15,23,42,0.06)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="catalog-modal-title"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#d8e7ea] bg-[#f5fbfc] px-4 pt-4 pb-3.5 sm:px-6">
          <div>
            <p className="m-0 mb-[3px] text-[11px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
              {eyebrow}
            </p>
            <h2
              id="catalog-modal-title"
              className="m-0 text-[19px] font-bold leading-[1.25] tracking-[-0.02em] text-slate-900"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center justify-center rounded-[9px] border border-transparent bg-transparent p-1.5 text-[#124f5d] transition-colors hover:border-[#cfe3e6] hover:bg-[#e6f3f5] hover:text-slate-900"
            onClick={onClose}
            aria-label="Close modal"
          >
            <CloseModalIcon />
          </button>
        </div>

        <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleFormSubmit} noValidate>
          <div className="flex-1 overflow-y-auto px-4 pt-[18px] pb-5 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin] sm:px-6 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-track]:bg-transparent">
            <div className="grid grid-cols-1 gap-x-3.5 gap-y-[13px] sm:grid-cols-6">
              {fields.map((field) => {
                if (field.showWhen && !field.showWhen(values)) {
                  return null
                }
                const fieldId = `catalog-field-${field.name}`
                const error = errors[field.name]
                const spanClass = getFieldSpanClass(field.span)
                const isCodeField = field.name === 'sku' || field.name === 'code'
                const inputBorderClass = error
                  ? 'border-red-600'
                  : 'border-[#d3e2e0] hover:border-[#b7d0cd]'

                return (
                  <div key={field.name} className={`flex flex-col gap-[5px] ${spanClass}`}>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={fieldId}
                        className="text-[12.5px] font-semibold text-[#124f5d]"
                      >
                        {field.label}
                        {field.required && <span className="text-red-600"> *</span>}
                      </label>

                      {isCodeField && (
                        <button
                          type="button"
                          onClick={() =>
                            handleChange(field.name, generateCatalogCode(field.name))
                          }
                          className="cursor-pointer rounded-md border border-[#d8e7ea] bg-[#f5fbfc] px-2 py-0.5 text-[11px] font-semibold text-[#124f5d] transition-colors hover:border-[#b7d0cd] hover:bg-[#e6f3f5]"
                        >
                          Auto-generate
                        </button>
                      )}
                    </div>

                    {field.type === 'select' ? (
                      <CustomSelect
                        id={fieldId}
                        size="sm"
                        hasError={Boolean(error)}
                        value={values[field.name] ?? ''}
                        options={field.options}
                        onChange={(val) => handleChange(field.name, val)}
                      />
                    ) : field.type === 'date' ? (
                      <CustomDatePicker
                        id={fieldId}
                        size="sm"
                        hasError={Boolean(error)}
                        value={values[field.name] ?? ''}
                        placeholder={field.placeholder}
                        onChange={(val) => handleChange(field.name, val)}
                      />
                    ) : field.type === 'textarea' ? (
                      <textarea
                        id={fieldId}
                        rows={2}
                        className={`min-h-[62px] w-full resize-y rounded-[10px] border bg-white px-3 py-[9px] text-[13.5px] leading-[1.45] text-slate-900 outline-none transition-all duration-150 placeholder:text-slate-500 focus:border-[#0f766e] focus:ring-[3px] focus:ring-[#0f766e]/12 ${inputBorderClass}`}
                        placeholder={field.placeholder}
                        value={values[field.name] ?? ''}
                        onChange={(e) => handleChange(field.name, e.target.value)}
                      />
                    ) : (
                      <input
                        id={fieldId}
                        type={field.type}
                        min={field.min}
                        step={field.step}
                        className={`h-[38px] w-full rounded-[10px] border bg-white px-3 text-[13.5px] text-slate-900 outline-none transition-all duration-150 placeholder:text-slate-500 focus:border-[#0f766e] focus:ring-[3px] focus:ring-[#0f766e]/12 ${inputBorderClass}`}
                        placeholder={field.placeholder}
                        value={values[field.name] ?? ''}
                        onChange={(e) => handleChange(field.name, e.target.value)}
                        autoFocus={field.name === 'name'}
                      />
                    )}

                    {error && <p className="m-0 text-xs text-red-600">{error}</p>}
                  </div>
                )
              })}
            </div>

            {/* Live GST & Profit Margin Preview */}
            {hasPriceField && (
              <div className="mt-4 rounded-xl border border-[#d8e7ea] bg-[#f5fbfc] px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
                    <div>
                      <span className="text-slate-500">Base: </span>
                      <span className="font-semibold text-slate-800">
                        {formatINR(sellingPrice)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">GST ({gstRate}%): </span>
                      <span className="font-semibold text-[#124f5d]">
                        +{formatINR(gstAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Total incl. GST: </span>
                      <span className="font-bold text-slate-900">
                        {formatINR(totalWithGst)}
                      </span>
                    </div>
                  </div>

                  {hasCostPrice && sellingPrice > 0 && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${
                        unitMargin > 0
                          ? 'bg-[#edf7f6] text-[#0d6e68]'
                          : unitMargin === 0
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-red-50 text-red-700'
                      }`}
                    >
                      Margin: {formatINR(unitMargin)} ({marginPct}%)
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[#d8e7ea] bg-[#f8fbfb] px-4 py-3.5 sm:px-6">
            <button
              type="button"
              className="inline-flex cursor-pointer items-center justify-center gap-[7px] rounded-full border border-[#d3e2e0] bg-white px-[18px] py-[9px] text-[13.5px] font-semibold text-slate-900 transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9]"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center justify-center gap-[7px] rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-[18px] py-[9px] text-[13.5px] font-semibold text-[#0b2e2c] transition-[filter] hover:brightness-97"
            >
              {!isEditMode && <PlusIcon />}
              <span>{submitLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function ConfirmDeleteModal({ recordName, itemLabel, onCancel, onConfirm }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCancel()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/45 p-[18px] backdrop-blur-[3px]"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCancel()
        }
      }}
    >
      <div
        className="flex max-h-[calc(100vh-36px)] w-full max-w-[440px] flex-col overflow-hidden rounded-[18px] border border-[#d8e7ea] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.18),0_4px_16px_rgba(15,23,42,0.06)]"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#d8e7ea] bg-[#f5fbfc] px-4 pt-4 pb-3.5 sm:px-6">
          <div>
            <p className="m-0 mb-[3px] text-[11px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
              Confirm removal
            </p>
            <h2
              id="confirm-delete-title"
              className="m-0 text-[19px] font-bold leading-[1.25] tracking-[-0.02em] text-slate-900"
            >
              Delete {itemLabel}
            </h2>
          </div>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center justify-center rounded-[9px] border border-transparent bg-transparent p-1.5 text-[#124f5d] transition-colors hover:border-[#cfe3e6] hover:bg-[#e6f3f5] hover:text-slate-900"
            onClick={onCancel}
            aria-label="Close confirmation"
          >
            <CloseModalIcon />
          </button>
        </div>

        <div className="px-4 py-5 text-[14.5px] leading-[1.55] text-slate-700 sm:px-6">
          Are you sure you want to remove <strong>{recordName}</strong>? This action cannot be
          undone.
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[#d8e7ea] bg-[#f8fbfb] px-4 py-3.5 sm:px-6">
          <button
            type="button"
            className="inline-flex cursor-pointer items-center justify-center gap-[7px] rounded-full border border-[#d3e2e0] bg-white px-[18px] py-[9px] text-[13.5px] font-semibold text-slate-900 transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9]"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center justify-center gap-[7px] rounded-full border border-red-600 bg-red-600 px-[18px] py-[9px] text-[13.5px] font-semibold text-white transition-colors hover:bg-red-700"
            onClick={onConfirm}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}
