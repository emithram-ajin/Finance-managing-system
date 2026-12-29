import { useState } from 'react'
import { ConfirmModal } from '../../../components/common/ConfirmModal'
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
  password: '',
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

function EyeIcon({ visible }) {
  return visible ? (
    <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-6.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
      <path d="m1 1 22 22" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    </svg>
  ) : (
    <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export default function OnBoardStaff({ onNavigate, onOnboardStaff }) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [showPassword, setShowPassword] = useState(false)
  const [showPreviewPassword, setShowPreviewPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [banner, setBanner] = useState(null)
  const [previewPayload, setPreviewPayload] = useState(null)
  const [previewError, setPreviewError] = useState('')
  const [successStaff, setSuccessStaff] = useState(null)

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
    if (name === 'password') {
      if (!value) return 'Password is required.'
      if (value.length < 6) return 'Password must be at least 6 characters.'
      if (value.length > 128) return 'Password must be 128 characters or fewer.'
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

    const fields = ['fullName', 'employeeCode', 'email', 'password']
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

    setBanner(null)
    setPreviewError('')
    setShowPreviewPassword(false)
    setPreviewPayload({
      fullName: form.fullName.trim(),
      employeeCode: form.employeeCode.trim().toUpperCase(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
      active: form.active,
      createSignupCode: false,
      permissions: { ...form.permissions },
    })
  }

  const handleConfirmOnboard = async () => {
    if (!previewPayload || isSubmitting) return

    setIsSubmitting(true)
    setPreviewError('')

    try {
      if (onOnboardStaff) {
        await onOnboardStaff(previewPayload)
      }

      setSuccessStaff({
        fullName: previewPayload.fullName,
        employeeCode: previewPayload.employeeCode,
        email: previewPayload.email,
        role: previewPayload.role,
      })
      setPreviewPayload(null)
      setForm(INITIAL_FORM)
      setShowPassword(false)
      setShowPreviewPassword(false)
      setTouched({})
      setErrors({})
      setBanner(null)
    } catch (err) {
      setPreviewError(err.message || 'Failed to onboard staff member.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const enabledPermissions = previewPayload
    ? PERMISSION_ITEMS.filter((item) => previewPayload.permissions[item.key])
    : []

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

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="staff-password" className="text-[13px] font-semibold text-slate-900">
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={(e) => handleFieldChange('password', e.target.value)}
                  onBlur={() => handleBlur('password')}
                  className={`h-11 w-full rounded-xl border bg-white pr-[42px] pl-3.5 text-sm text-slate-900 transition-all hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none ${
                    errors.password ? 'border-red-600 ring-3 ring-red-600/10' : 'border-[#d3e2e0]'
                  }`}
                  aria-invalid={Boolean(errors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 inline-flex cursor-pointer items-center justify-center rounded-lg border-none bg-transparent p-[5px] text-slate-500 hover:bg-[#f5faf9] hover:text-[#124f5d]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
              {errors.password && (
                <p className="m-0 text-xs font-medium text-red-600" role="alert">
                  {errors.password}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            <ToggleSwitch
              id="toggle-active-employee"
              label="Active employee and access enabled"
              checked={form.active}
              onChange={(val) => handleFieldChange('active', val)}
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
              disabled={isSubmitting}
              className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-6 text-sm font-semibold text-[#063d38] shadow-xs transition-all hover:brightness-97 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65"
            >
              Review &amp; onboard
            </button>
          </div>
        </form>
      </section>

      {/* Preview & Confirm Modal */}
      <ConfirmModal
        isOpen={Boolean(previewPayload)}
        variant="teal"
        eyebrow="Preview profile"
        title="Confirm staff onboarding"
        description="Review the details below before creating this account."
        error={previewError}
        cancelLabel="Edit details"
        confirmLabel="Confirm & onboard"
        loadingLabel="Onboarding..."
        isLoading={isSubmitting}
        onCancel={() => setPreviewPayload(null)}
        onConfirm={handleConfirmOnboard}
      >
        {previewPayload && (
          <>
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#e3eceb] bg-[#fafdfd] p-4 sm:grid-cols-2">
              <div>
                <div className="text-[11.5px] font-semibold text-slate-500">Full name</div>
                <div className="mt-0.5 text-[14px] font-semibold text-slate-900">
                  {previewPayload.fullName}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] font-semibold text-slate-500">Employee code</div>
                <div className="mt-0.5 text-[14px] font-semibold text-slate-900">
                  {previewPayload.employeeCode}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11.5px] font-semibold text-slate-500">Work email</div>
                <div className="mt-0.5 break-all text-[14px] font-semibold text-slate-900">
                  {previewPayload.email}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] font-semibold text-slate-500">Role</div>
                <div className="mt-0.5 text-[14px] font-semibold text-slate-900">
                  {previewPayload.role}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] font-semibold text-slate-500">Status</div>
                <span
                  className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                    previewPayload.active
                      ? 'bg-[#e6f6ec] text-[#0d6e68]'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {previewPayload.active ? 'Active' : 'Disabled'}
                </span>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11.5px] font-semibold text-slate-500">Password</div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-slate-900">
                    {showPreviewPassword
                      ? previewPayload.password
                      : '•'.repeat(Math.min(previewPayload.password.length, 14))}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPreviewPassword((prev) => !prev)}
                    className="cursor-pointer border-none bg-transparent p-0 text-[12px] font-semibold text-[#0f766e] hover:underline"
                  >
                    {showPreviewPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2 text-[12px] font-semibold text-slate-600">
                Workspace permissions ({enabledPermissions.length})
              </div>
              {enabledPermissions.length === 0 ? (
                <div className="rounded-xl border border-[#e3eceb] bg-[#f8fbfb] px-3.5 py-2.5 text-[13px] text-slate-500">
                  No action permissions enabled yet.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {enabledPermissions.map((perm) => (
                    <span
                      key={perm.key}
                      className="inline-flex items-center rounded-full border border-[#c8e4e0] bg-[#edf7f6] px-3 py-1 text-[12px] font-semibold text-[#0d6e68]"
                    >
                      {perm.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </ConfirmModal>

      {/* Success Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(successStaff)}
        variant="success"
        title="Staff onboarded"
        description={
          successStaff ? (
            <>
              <strong className="font-semibold text-slate-900">
                {successStaff.fullName}
              </strong>{' '}
              ({successStaff.employeeCode}) has been added to the team directory as{' '}
              <strong className="font-semibold text-slate-900">
                {successStaff.role}
              </strong>{' '}
              and can now sign in with{' '}
              <span className="font-medium text-slate-800">{successStaff.email}</span>.
            </>
          ) : null
        }
        cancelLabel="Onboard another"
        confirmLabel="Back to directory"
        onCancel={() => setSuccessStaff(null)}
        onConfirm={() => {
          setSuccessStaff(null)
          onNavigate?.('/people/staff-roles')
        }}
      />
    </div>
  )
}
