import { useEffect, useState } from 'react'
import { ModernSelect } from '../../components/ui/ModernSelect'
import { sweetAlert } from '../../components/common/SweetAlert'
import {
  getCompanySettings,
  updateCompanySettings,
} from '../../services/companySettingsService'

const STORAGE_KEY = 'ledgerline_company_settings_v1'

const GST_REGISTRATION_OPTIONS = [
  { value: 'Unregistered', label: 'Unregistered' },
  { value: 'Regular', label: 'Regular' },
  { value: 'Composition', label: 'Composition' },
  { value: 'SEZ', label: 'SEZ' },
]

const DEFAULT_COMPANY_SETTINGS = {
  companyName: 'test pdf',
  legalBusinessName: 'test1',
  stateUt: 'Kerala',
  pinCode: '',
  businessAddress: '',
  phone: '',
  businessEmail: '',
  gstRegistration: 'Unregistered',
  gstin: '',
  pan: '',
  invoicePrefix: 'INV',
}

function loadCompanySettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_COMPANY_SETTINGS
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return DEFAULT_COMPANY_SETTINGS
    return { ...DEFAULT_COMPANY_SETTINGS, ...parsed }
  } catch {
    return DEFAULT_COMPANY_SETTINGS
  }
}

function saveCompanySettings(settings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage errors in restricted environments
  }
}

const INPUT_BASE_CLASS =
  'h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-3 focus:ring-[#0f766e]/15'

const LABEL_CLASS = 'mb-1.5 block text-[13px] font-semibold text-slate-900'
function getInputClass(hasError, isEditing = true) {
  return `${INPUT_BASE_CLASS} ${
    !isEditing
      ? 'cursor-not-allowed border-[#d3e2e0] bg-[#f7faf9] text-slate-600'
      : hasError
      ? 'border-rose-400 focus:border-rose-500'
      : 'border-[#d3e2e0] focus:border-[#0f766e]'
  }`
}

export function CompanySettingsPage() {
  const [savedForm, setSavedForm] = useState(loadCompanySettings)
  const [form, setForm] = useState(loadCompanySettings)
  const [isEditing, setIsEditing] = useState(false)
  const [errors, setErrors] = useState({})
  const [saveMessage, setSaveMessage] = useState('')
  const [apiError, setApiError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const remote = await getCompanySettings()
        if (active && remote) {
          const merged = { ...DEFAULT_COMPANY_SETTINGS, ...remote }
          setSavedForm(merged)
          setForm(merged)
          saveCompanySettings(merged)
        }
      } catch (err) {
        if (active) {
          setApiError(err?.message || 'Unable to load company settings.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const handleStartEdit = () => {
    setIsEditing(true)
    setSaveMessage('')
    setApiError('')
    setErrors({})
  }

  const handleCancelEdit = () => {
    setForm(savedForm)
    setErrors({})
    setApiError('')
    setSaveMessage('')
    setIsEditing(false)
  }

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (saveMessage) {
      setSaveMessage('')
    }
    if (apiError) {
      setApiError('')
    }
  }

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PIN_REGEX = /^[1-9][0-9]{5}$/
const PHONE_ALLOWED_REGEX = /^[0-9+\-\s()]+$/
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
const INVOICE_PREFIX_REGEX = /^[A-Z0-9_-]{1,10}$/

function validateCompanyForm(values) {
  const nextErrors = {}

  const companyName = String(values.companyName || '').trim()
  if (!companyName) {
    nextErrors.companyName = 'Company name is required.'
  } else if (companyName.length < 2 || companyName.length > 120) {
    nextErrors.companyName = 'Company name must be between 2 and 120 characters.'
  }

  const legalBusinessName = String(values.legalBusinessName || '').trim()
  if (!legalBusinessName) {
    nextErrors.legalBusinessName = 'Legal business name is required.'
  } else if (legalBusinessName.length < 2 || legalBusinessName.length > 160) {
    nextErrors.legalBusinessName =
      'Legal business name must be between 2 and 160 characters.'
  }

  const stateUt = String(values.stateUt || '').trim()
  if (!stateUt) {
    nextErrors.stateUt = 'State / UT is required.'
  } else if (stateUt.length < 2 || stateUt.length > 80) {
    nextErrors.stateUt = 'State / UT must be between 2 and 80 characters.'
  }

  const pinCode = String(values.pinCode || '').trim()
  if (pinCode && !PIN_REGEX.test(pinCode)) {
    nextErrors.pinCode = 'Enter a valid 6-digit PIN code.'
  }

  const phone = String(values.phone || '').trim()
  if (phone) {
    const digitsOnly = phone.replace(/\D/g, '')
    if (!PHONE_ALLOWED_REGEX.test(phone) || digitsOnly.length < 10 || digitsOnly.length > 15) {
      nextErrors.phone = 'Enter a valid 10 to 15 digit phone number.'
    }
  }

  const businessEmail = String(values.businessEmail || '').trim()
  if (businessEmail && !EMAIL_REGEX.test(businessEmail)) {
    nextErrors.businessEmail = 'Enter a valid business email address.'
  }

  const gstRegistration = String(values.gstRegistration || 'Unregistered').trim()
  const gstin = String(values.gstin || '').trim().toUpperCase()
  const pan = String(values.pan || '').trim().toUpperCase()

  if (gstRegistration !== 'Unregistered' && !gstin) {
    nextErrors.gstin = 'GSTIN is required for registered businesses.'
  } else if (gstin && !GSTIN_REGEX.test(gstin)) {
    nextErrors.gstin = 'Enter a valid 15-character GSTIN (e.g. 32ABCDE1234F1Z5).'
  }

  if (pan && !PAN_REGEX.test(pan)) {
    nextErrors.pan = 'Enter a valid 10-character PAN (e.g. ABCDE1234F).'
  } else if (gstin && GSTIN_REGEX.test(gstin) && pan && PAN_REGEX.test(pan)) {
    if (gstin.slice(2, 12) !== pan) {
      nextErrors.pan = 'PAN does not match the PAN embedded in GSTIN.'
    }
  }

  const invoicePrefix = String(values.invoicePrefix || '').trim().toUpperCase()
  if (!invoicePrefix) {
    nextErrors.invoicePrefix = 'Invoice prefix is required.'
  } else if (!INVOICE_PREFIX_REGEX.test(invoicePrefix)) {
    nextErrors.invoicePrefix =
      'Invoice prefix must be 1–10 letters, numbers, hyphens, or underscores.'
  }

  return nextErrors
}

  const validate = () => validateCompanyForm(form)

  const handleBlur = (field) => {
    const fieldErrors = validateCompanyForm(form)
    setErrors((prev) => ({ ...prev, [field]: fieldErrors[field] || '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setSaveMessage('')
      return
    }

    const cleaned = {
      ...form,
      companyName: form.companyName.trim(),
      legalBusinessName: form.legalBusinessName.trim(),
      stateUt: form.stateUt.trim(),
      pinCode: form.pinCode.trim(),
      businessAddress: form.businessAddress.trim(),
      phone: form.phone.trim(),
      businessEmail: form.businessEmail.trim(),
      gstin:
        form.gstRegistration === 'Unregistered'
          ? ''
          : form.gstin.trim().toUpperCase(),
      pan: form.pan.trim().toUpperCase(),
      invoicePrefix: form.invoicePrefix.trim().toUpperCase(),
    }

    setIsSaving(true)
    setApiError('')
    setSaveMessage('')
    try {
      const saved = await updateCompanySettings(cleaned)
      const next = { ...DEFAULT_COMPANY_SETTINGS, ...(saved || cleaned) }
      setSavedForm(next)
      setForm(next)
      saveCompanySettings(next)
      setIsEditing(false)
      setSaveMessage('Company settings saved.')
      await sweetAlert.success('Saved', 'Company settings have been updated.')
    } catch (err) {
      const msg = err?.message || 'Unable to save company settings.'
      setApiError(msg)
      await sweetAlert.error('Save failed', msg)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="mx-auto max-w-[1200px]">
      <header className="mb-4">
        <p className="m-0 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
          FY 2026–27 · INR
        </p>
        <h1 className="my-1 text-[28px] font-bold leading-[1.15] tracking-[-0.025em] text-slate-900">
          Company settings
        </h1>
        <p className="m-0 text-[14px] text-slate-500">
          Maintain your business identity and invoice defaults.
        </p>
      </header>

      <div className="flex min-h-[calc(100vh-190px)] w-full flex-col rounded-[20px] border border-[#e3eceb] bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)] sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#edf3f2] pb-4">
          <h2 className="m-0 text-[16px] font-semibold text-slate-900">
            Business details
          </h2>

          {!isEditing && (
            <button
              type="button"
              disabled={isLoading}
              onClick={handleStartEdit}
              aria-label="Edit company settings"
              title="Edit company settings"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#e3eceb] bg-white text-slate-600 transition-colors hover:border-[#cddfdc] hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col justify-between">
          <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="company-name"
                className={LABEL_CLASS}
              >
                Company name <span className="text-slate-700">*</span>
              </label>
              <input
                id="company-name"
                type="text"
                value={form.companyName}
                disabled={!isEditing}
                onChange={(e) => handleChange('companyName', e.target.value)}
                onBlur={() => handleBlur('companyName')}
                className={getInputClass(errors.companyName, isEditing)}
                required
              />
              {errors.companyName && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">{errors.companyName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="legal-business-name"
                className={LABEL_CLASS}
              >
                Legal business name <span className="text-slate-700">*</span>
              </label>
              <input
                id="legal-business-name"
                type="text"
                value={form.legalBusinessName}
                disabled={!isEditing}
                onChange={(e) => handleChange('legalBusinessName', e.target.value)}
                onBlur={() => handleBlur('legalBusinessName')}
                className={getInputClass(errors.legalBusinessName, isEditing)}
                required
              />
              {errors.legalBusinessName && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">
                  {errors.legalBusinessName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="state-ut"
                className={LABEL_CLASS}
              >
                State / UT <span className="text-slate-700">*</span>
              </label>
              <input
                id="state-ut"
                type="text"
                value={form.stateUt}
                disabled={!isEditing}
                onChange={(e) => handleChange('stateUt', e.target.value)}
                onBlur={() => handleBlur('stateUt')}
                className={getInputClass(errors.stateUt, isEditing)}
                required
              />
              {errors.stateUt && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">{errors.stateUt}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="pin-code"
                className={LABEL_CLASS}
              >
                PIN code
              </label>
              <input
                id="pin-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={form.pinCode}
                disabled={!isEditing}
                onChange={(e) => handleChange('pinCode', e.target.value)}
                onBlur={() => handleBlur('pinCode')}
                className={getInputClass(errors.pinCode, isEditing)}
              />
              {errors.pinCode && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">{errors.pinCode}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="business-address"
                className={LABEL_CLASS}
              >
                Business address
              </label>
              <input
                id="business-address"
                type="text"
                value={form.businessAddress}
                disabled={!isEditing}
                onChange={(e) => handleChange('businessAddress', e.target.value)}
                className={getInputClass(false, isEditing)}
              />
            </div>

            <div>
              <label
                htmlFor="business-phone"
                className={LABEL_CLASS}
              >
                Phone
              </label>
              <input
                id="business-phone"
                type="tel"
                value={form.phone}
                disabled={!isEditing}
                onChange={(e) => handleChange('phone', e.target.value)}
                onBlur={() => handleBlur('phone')}
                className={getInputClass(errors.phone, isEditing)}
              />
              {errors.phone && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">{errors.phone}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="business-email"
                className={LABEL_CLASS}
              >
                Business email
              </label>
              <input
                id="business-email"
                type="email"
                value={form.businessEmail}
                disabled={!isEditing}
                onChange={(e) => handleChange('businessEmail', e.target.value)}
                onBlur={() => handleBlur('businessEmail')}
                className={getInputClass(errors.businessEmail, isEditing)}
              />
              {errors.businessEmail && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">
                  {errors.businessEmail}
                </p>
              )}
            </div>

            <div>
              <ModernSelect
                id="gst-registration"
                label="GST registration"
                value={form.gstRegistration}
                disabled={!isEditing}
                onChange={(val) => {
                  handleChange('gstRegistration', val)
                  if (val === 'Unregistered') {
                    setForm((prev) => ({
                      ...prev,
                      gstRegistration: val,
                      gstin: '',
                    }))
                    setErrors((prev) => ({ ...prev, gstin: '' }))
                  }
                }}
                options={GST_REGISTRATION_OPTIONS}
              />
            </div>

            <div>
              <label
                htmlFor="gstin"
                className={LABEL_CLASS}
              >
                GSTIN{' '}
                {form.gstRegistration !== 'Unregistered' && (
                  <span className="text-slate-700">*</span>
                )}
              </label>
              <input
                id="gstin"
                type="text"
                maxLength={15}
                value={form.gstin}
                disabled={!isEditing || form.gstRegistration === 'Unregistered'}
                placeholder={
                  form.gstRegistration === 'Unregistered'
                    ? 'Not required for unregistered'
                    : ''
                }
                onChange={(e) => handleChange('gstin', e.target.value.toUpperCase())}
                onBlur={() => handleBlur('gstin')}
                className={getInputClass(
                  errors.gstin,
                  isEditing && form.gstRegistration !== 'Unregistered'
                )}
              />
              {errors.gstin && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">{errors.gstin}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="pan"
                className={LABEL_CLASS}
              >
                PAN
              </label>
              <input
                id="pan"
                type="text"
                maxLength={10}
                value={form.pan}
                disabled={!isEditing}
                onChange={(e) => handleChange('pan', e.target.value.toUpperCase())}
                onBlur={() => handleBlur('pan')}
                className={getInputClass(errors.pan, isEditing)}
              />
              {errors.pan && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">{errors.pan}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="invoice-prefix"
                className={LABEL_CLASS}
              >
                Invoice prefix <span className="text-slate-700">*</span>
              </label>
              <input
                id="invoice-prefix"
                type="text"
                maxLength={10}
                value={form.invoicePrefix}
                disabled={!isEditing}
                onChange={(e) =>
                  handleChange('invoicePrefix', e.target.value.toUpperCase())
                }
                onBlur={() => handleBlur('invoicePrefix')}
                className={getInputClass(errors.invoicePrefix, isEditing)}
                required
              />
              {errors.invoicePrefix && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">
                  {errors.invoicePrefix}
                </p>
              )}
            </div>
          </div>

          {(isEditing || isLoading || saveMessage || apiError) && (
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#edf3f2] pt-5">
              {isEditing && (
                <>
                  <button
                    type="submit"
                    disabled={isSaving || isLoading}
                    className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-5 py-2.5 text-[13.5px] font-semibold text-[#0b2e2c] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[filter,transform] hover:brightness-97 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSaving ? 'Saving...' : 'Save company'}
                  </button>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleCancelEdit}
                    className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-5 py-2.5 text-[13.5px] font-semibold text-slate-700 hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Cancel
                  </button>
                </>
              )}

              {isLoading && (
                <span className="text-[13px] text-slate-500" role="status">
                  Loading settings...
                </span>
              )}

              {saveMessage && (
                <span className="text-[13px] font-medium text-[#0f766e]" role="status">
                  {saveMessage}
                </span>
              )}

              {apiError && (
                <span className="text-[13px] font-medium text-rose-600" role="alert">
                  {apiError}
                </span>
              )}
            </div>
          )}
        </form>
      </div>
    </section>
  )
}

export default CompanySettingsPage
