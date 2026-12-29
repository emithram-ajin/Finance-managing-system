import { useState } from 'react'
import { ModernSelect } from '../../../components/ui/ModernSelect'

const ROLE_OPTIONS = [
  { value: 'Viewer', label: 'Viewer' },
  { value: 'Billing staff', label: 'Billing staff' },
  { value: 'Accounts manager', label: 'Accounts manager' },
  { value: 'Operations', label: 'Operations' },
  { value: 'Admin', label: 'Admin' },
]

const PERMISSION_ITEMS = [
  { key: 'onboardStaff', label: 'Onboard staff' },
  { key: 'generateInvoices', label: 'Generate invoices' },
  { key: 'editProformaNotes', label: 'Edit proforma notes' },
  { key: 'voidProformaInvoices', label: 'Void proforma invoices' },
  { key: 'recordIncomeExpenses', label: 'Record income and expenses' },
  { key: 'recordCustomerPayments', label: 'Record customer payments' },
  { key: 'manageCustomersCatalog', label: 'Manage customers and catalog' },
  { key: 'recordViewPayroll', label: 'Record and view payroll' },
]

function ToggleSwitch({ id, label, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e3eceb] bg-white px-4 py-3">
      <label
        htmlFor={id}
        className="cursor-pointer select-none text-[13.5px] font-medium text-slate-900"
      >
        {label}
      </label>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-[24px] w-[42px] shrink-0 cursor-pointer items-center rounded-full border-none p-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0f766e]/20 ${
          checked ? 'bg-[#0f766e]' : 'bg-[#64748b]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform duration-150 ${
            checked ? 'translate-x-[18px]' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}

const INITIAL_FORM = {
  fullName: '',
  employeeCode: '',
  email: '',
  role: 'Viewer',
  active: true,
  createSignupCode: false,
  permissions: {
    onboardStaff: false,
    generateInvoices: false,
    editProformaNotes: false,
    voidProformaInvoices: false,
    recordIncomeExpenses: false,
    recordCustomerPayments: false,
    manageCustomersCatalog: false,
    recordViewPayroll: false,
  },
}

export default function OnBoardStaff({ onNavigate, onOnboardStaff }) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [banner, setBanner] = useState(null)

  const validateField = (name, value) => {
    const trimmed = String(value || '').trim()
    if (name === 'fullName') {
      if (!trimmed) return 'Full name is required.'
      if (trimmed.length < 2) return 'Enter at least 2 characters.'
      return ''
    }
    if (name === 'employeeCode') {
      if (!trimmed) return 'Employee code is required.'
      return ''
    }
    if (name === 'email') {
      if (!trimmed) return 'Work email is required.'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return 'Enter a valid email address.'
      }
      return ''
    }
    return ''
  }

  const handleFieldChange = (name, value) => {
    setBanner(null)
    setForm((prev) => ({ ...prev, [name]: value }))
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }))
    }
  }

  const handleBlur = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }))
    setErrors((prev) => ({ ...prev, [name]: validateField(name, form[name]) }))
  }

  const handlePermissionToggle = (key, nextVal) => {
    setForm((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: nextVal },
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const fields = ['fullName', 'employeeCode', 'email']
    const nextErrors = {}
    const nextTouched = { ...touched }

    for (const f of fields) {
      nextTouched[f] = true
      const err = validateField(f, form[f])
      if (err) nextErrors[f] = err
    }

    setTouched(nextTouched)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      setBanner({
        type: 'error',
        message: 'Please fix the highlighted fields before onboarding.',
      })
      return
    }

    if (onOnboardStaff) {
      onOnboardStaff({
        id: `staff-${Date.now()}`,
        fullName: form.fullName.trim(),
        employeeCode: form.employeeCode.trim().toUpperCase(),
        email: form.email.trim(),
        role: form.role,
        active: form.active,
        createSignupCode: form.createSignupCode,
        permissions: form.permissions,
      })
    }

    setBanner({
      type: 'success',
      message: `${form.fullName.trim()} has been onboarded to the team directory.`,
    })
    setForm(INITIAL_FORM)
    setTouched({})
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] pb-8">
      <header className="mb-[22px]">
        <p className="m-0 mb-1.5 text-xs font-bold tracking-[0.08em] text-[#0f766e] uppercase">
          FY 2026–27 · INR
        </p>
        <h1 className="m-0 text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-slate-900">
          Staff &amp; roles
        </h1>
      </header>

      <section
        className="rounded-[20px] border border-[#e3eceb] bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.03)] sm:p-7"
        aria-labelledby="new-staff-heading"
      >
        <div className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <h2 id="new-staff-heading" className="m-0 text-[19px] font-semibold text-slate-900">
            New staff profile
          </h2>

          <button
            type="button"
            className="inline-flex h-10 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#e3eceb] bg-white px-[18px] text-[13px] font-semibold text-slate-900 shadow-xs transition-colors hover:border-[#d3e2e0] hover:bg-[#f5faf9]"
            onClick={() => {
              if (onNavigate) onNavigate('/people/staff-roles')
            }}
          >
            Back to directory
          </button>
        </div>

        {banner && (
          <div
            className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
              banner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
            role={banner.type === 'error' ? 'alert' : 'status'}
          >
            <span>{banner.message}</span>
            <button
              type="button"
              className="cursor-pointer rounded-md border-none bg-transparent px-1.5 py-0.5 text-base leading-none text-current"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}

        <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
            <div className="flex flex-col gap-[7px]">
              <label htmlFor="staff-full-name" className="text-[13px] font-semibold text-slate-900">
                Full name
              </label>
              <input
                id="staff-full-name"
                type="text"
                value={form.fullName}
                onChange={(e) => handleFieldChange('fullName', e.target.value)}
                onBlur={() => handleBlur('fullName')}
                className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 transition-all hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none ${
                  errors.fullName ? 'border-red-600 ring-3 ring-red-600/10' : 'border-[#d3e2e0]'
                }`}
                aria-invalid={Boolean(errors.fullName)}
              />
              {errors.fullName && (
                <p className="m-0 text-xs font-medium text-red-600" role="alert">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="staff-code" className="text-[13px] font-semibold text-slate-900">
                Employee code
              </label>
              <input
                id="staff-code"
                type="text"
                value={form.employeeCode}
                onChange={(e) => handleFieldChange('employeeCode', e.target.value)}
                onBlur={() => handleBlur('employeeCode')}
                className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 transition-all hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none ${
                  errors.employeeCode
                    ? 'border-red-600 ring-3 ring-red-600/10'
                    : 'border-[#d3e2e0]'
                }`}
                aria-invalid={Boolean(errors.employeeCode)}
              />
              {errors.employeeCode && (
                <p className="m-0 text-xs font-medium text-red-600" role="alert">
                  {errors.employeeCode}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="staff-email" className="text-[13px] font-semibold text-slate-900">
                Work email
              </label>
              <input
                id="staff-email"
                type="email"
                value={form.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                onBlur={() => handleBlur('email')}
                className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 transition-all hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none ${
                  errors.email ? 'border-red-600 ring-3 ring-red-600/10' : 'border-[#d3e2e0]'
                }`}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && (
                <p className="m-0 text-xs font-medium text-red-600" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            <ModernSelect
              id="staff-role"
              label="Role"
              value={form.role}
              onChange={(val) => handleFieldChange('role', val)}
              options={ROLE_OPTIONS}
              placeholder="Viewer"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <ToggleSwitch
              id="toggle-active-employee"
              label="Active employee and access enabled"
              checked={form.active}
              onChange={(val) => handleFieldChange('active', val)}
            />

            <ToggleSwitch
              id="toggle-signup-code"
              label="Create one-time sign-up code"
              checked={form.createSignupCode}
              onChange={(val) => handleFieldChange('createSignupCode', val)}
            />
          </div>

          <div className="pt-1">
            <h3 className="m-0 mb-1 text-base font-semibold text-slate-900">
              Workspace permissions
            </h3>
            <p className="m-0 mb-4 text-[13.5px] leading-relaxed text-slate-500">
              Role labels do not grant access by themselves. Turn on each action the person
              should be able to perform. Staff with access can view workspace records.
            </p>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {PERMISSION_ITEMS.map((perm) => (
                <ToggleSwitch
                  key={perm.key}
                  id={`perm-${perm.key}`}
                  label={perm.label}
                  checked={form.permissions[perm.key]}
                  onChange={(val) => handlePermissionToggle(perm.key, val)}
                />
              ))}
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-6 text-sm font-semibold text-[#063d38] shadow-xs transition-all hover:brightness-97 active:translate-y-px"
            >
              Onboard staff
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
