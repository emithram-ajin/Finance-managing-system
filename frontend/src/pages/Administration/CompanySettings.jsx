import { useState } from 'react'
import { ModernSelect } from '../../components/ui/ModernSelect'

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
function getInputClass(hasError) {
  return `${INPUT_BASE_CLASS} ${
    hasError
      ? 'border-rose-400 focus:border-rose-500'
      : 'border-[#d3e2e0] focus:border-[#0f766e]'
  }`
}

export function CompanySettingsPage() {
  const [form, setForm] = useState(loadCompanySettings)
  const [errors, setErrors] = useState({})
  const [saveMessage, setSaveMessage] = useState('')

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (saveMessage) {
      setSaveMessage('')
    }
  }

  const validate = () => {
    const nextErrors = {}
    if (!form.companyName.trim()) {
      nextErrors.companyName = 'Company name is required.'
    }
    if (!form.legalBusinessName.trim()) {
      nextErrors.legalBusinessName = 'Legal business name is required.'
    }
    if (!form.stateUt.trim()) {
      nextErrors.stateUt = 'State / UT is required.'
    }
    if (!form.invoicePrefix.trim()) {
      nextErrors.invoicePrefix = 'Invoice prefix is required.'
    }
    if (
      form.businessEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.businessEmail.trim())
    ) {
      nextErrors.businessEmail = 'Enter a valid email address.'
    }
    return nextErrors
  }

  const handleSubmit = (e) => {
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
      gstin: form.gstin.trim().toUpperCase(),
      pan: form.pan.trim().toUpperCase(),
      invoicePrefix: form.invoicePrefix.trim().toUpperCase(),
    }

    setForm(cleaned)
    saveCompanySettings(cleaned)
    setSaveMessage('Company settings saved.')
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
                onChange={(e) => handleChange('companyName', e.target.value)}
                className={getInputClass(errors.companyName)}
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
                onChange={(e) => handleChange('legalBusinessName', e.target.value)}
                className={getInputClass(errors.legalBusinessName)}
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
                onChange={(e) => handleChange('stateUt', e.target.value)}
                className={getInputClass(errors.stateUt)}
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
                value={form.pinCode}
                onChange={(e) => handleChange('pinCode', e.target.value)}
                className={getInputClass(false)}
              />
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
                onChange={(e) => handleChange('businessAddress', e.target.value)}
                className={getInputClass(false)}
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
                onChange={(e) => handleChange('phone', e.target.value)}
                className={getInputClass(false)}
              />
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
                onChange={(e) => handleChange('businessEmail', e.target.value)}
                className={getInputClass(errors.businessEmail)}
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
                onChange={(val) => handleChange('gstRegistration', val)}
                options={GST_REGISTRATION_OPTIONS}
              />
            </div>

            <div>
              <label
                htmlFor="gstin"
                className={LABEL_CLASS}
              >
                GSTIN
              </label>
              <input
                id="gstin"
                type="text"
                value={form.gstin}
                onChange={(e) => handleChange('gstin', e.target.value)}
                className={getInputClass(false)}
              />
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
                value={form.pan}
                onChange={(e) => handleChange('pan', e.target.value)}
                className={getInputClass(false)}
              />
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
                value={form.invoicePrefix}
                onChange={(e) => handleChange('invoicePrefix', e.target.value)}
                className={getInputClass(errors.invoicePrefix)}
                required
              />
              {errors.invoicePrefix && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">
                  {errors.invoicePrefix}
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#edf3f2] pt-5">
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-5 py-2.5 text-[13.5px] font-semibold text-[#0b2e2c] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[filter,transform] hover:brightness-97 active:translate-y-px"
            >
              Save company
            </button>

            {saveMessage && (
              <span className="text-[13px] font-medium text-[#0f766e]" role="status">
                {saveMessage}
              </span>
            )}
          </div>
        </form>
      </div>
    </section>
  )
}

export default CompanySettingsPage
