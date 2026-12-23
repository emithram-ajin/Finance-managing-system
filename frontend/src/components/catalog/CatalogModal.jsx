import { useEffect, useState } from 'react'
import { CloseModalIcon, PlusIcon } from './CatalogIcons'
import { CustomSelect } from '../common/CustomSelect'
import './CatalogModal.css'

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
  if (span === 2 || span === 'full') return 'catalog-modal__field--full'
  if (span === 'third') return 'catalog-modal__field--third'
  return 'catalog-modal__field--half'
}

export function CatalogModal({
  isOpen,
  title,
  eyebrow = 'Catalog record · INR',
  fields,
  defaultValues,
  initialRecord,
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

  const isEditMode = Boolean(initialRecord)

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

  return (
    <div
      className="catalog-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        className="catalog-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="catalog-modal-title"
      >
        <div className="catalog-modal__header">
          <div>
            <p className="catalog-modal__eyebrow">{eyebrow}</p>
            <h2 id="catalog-modal-title" className="catalog-modal__title">
              {title}
            </h2>
          </div>
          <button
            type="button"
            className="catalog-modal__close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <CloseModalIcon />
          </button>
        </div>

        <form className="catalog-modal__form" onSubmit={handleFormSubmit} noValidate>
          <div className="catalog-modal__body">
            <div className="catalog-modal__grid">
              {fields.map((field) => {
                const fieldId = `catalog-field-${field.name}`
                const error = errors[field.name]
                const spanClass = getFieldSpanClass(field.span)

                return (
                  <div key={field.name} className={`catalog-modal__field ${spanClass}`}>
                    <label htmlFor={fieldId} className="catalog-modal__label">
                      {field.label}
                      {field.required && <span className="catalog-modal__req"> *</span>}
                    </label>

                    {field.type === 'select' ? (
                      <CustomSelect
                        id={fieldId}
                        size="sm"
                        hasError={Boolean(error)}
                        value={values[field.name] ?? ''}
                        options={field.options}
                        onChange={(val) => handleChange(field.name, val)}
                      />
                    ) : field.type === 'textarea' ? (
                      <textarea
                        id={fieldId}
                        rows={2}
                        className={`catalog-modal__input catalog-modal__textarea ${error ? 'catalog-modal__input--error' : ''}`}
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
                        className={`catalog-modal__input ${error ? 'catalog-modal__input--error' : ''}`}
                        placeholder={field.placeholder}
                        value={values[field.name] ?? ''}
                        onChange={(e) => handleChange(field.name, e.target.value)}
                        autoFocus={field.name === 'name'}
                      />
                    )}

                    {error && <p className="catalog-modal__error">{error}</p>}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="catalog-modal__footer">
            <button
              type="button"
              className="catalog-modal__btn catalog-modal__btn--secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="catalog-modal__btn catalog-modal__btn--primary"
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
      className="catalog-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCancel()
        }
      }}
    >
      <div
        className="catalog-modal catalog-modal--compact"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
      >
        <div className="catalog-modal__header">
          <div>
            <p className="catalog-modal__eyebrow">Confirm removal</p>
            <h2 id="confirm-delete-title" className="catalog-modal__title">
              Delete {itemLabel}
            </h2>
          </div>
          <button
            type="button"
            className="catalog-modal__close"
            onClick={onCancel}
            aria-label="Close confirmation"
          >
            <CloseModalIcon />
          </button>
        </div>

        <div className="catalog-modal__confirm-body">
          Are you sure you want to remove <strong>{recordName}</strong>? This action cannot be
          undone.
        </div>

        <div className="catalog-modal__footer">
          <button
            type="button"
            className="catalog-modal__btn catalog-modal__btn--secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="catalog-modal__btn catalog-modal__btn--danger"
            onClick={onConfirm}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}
