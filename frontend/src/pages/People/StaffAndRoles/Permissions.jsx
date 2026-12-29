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

export default function Permissions({ member, onSaveAccess, onNavigate }) {
  const [role, setRole] = useState(member?.role || 'Billing staff')
  const [active, setActive] = useState(member?.active ?? true)
  const [permissions, setPermissions] = useState(() => ({
    onboardStaff: Boolean(member?.permissions?.onboardStaff),
    generateInvoices: Boolean(member?.permissions?.generateInvoices),
    editProformaNotes: Boolean(member?.permissions?.editProformaNotes),
    voidProformaInvoices: Boolean(member?.permissions?.voidProformaInvoices),
    recordIncomeExpenses: Boolean(member?.permissions?.recordIncomeExpenses),
    recordCustomerPayments: Boolean(member?.permissions?.recordCustomerPayments),
    manageCustomersCatalog: Boolean(member?.permissions?.manageCustomersCatalog),
    recordViewPayroll: Boolean(member?.permissions?.recordViewPayroll),
  }))
  const [errorMessage, setErrorMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)

  const enabledPermissions = PERMISSION_ITEMS.filter((item) => permissions[item.key])

  const handlePermissionToggle = (key, nextVal) => {
    setErrorMessage('')
    setPermissions((prev) => ({ ...prev, [key]: nextVal }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!member) return
    setErrorMessage('')
    setShowPreview(true)
  }

  const handleConfirmSave = async () => {
    if (!member || isSaving) return
    setErrorMessage('')
    setIsSaving(true)

    try {
      if (onSaveAccess) {
        await onSaveAccess(member.id, { role, active, permissions })
      }
      setShowPreview(false)
      setShowSuccess(true)
    } catch (err) {
      setErrorMessage(err.message || 'Failed to save access settings.')
    } finally {
      setIsSaving(false)
    }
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
        aria-labelledby="manage-access-heading"
      >
        <div className="mb-5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <h2 id="manage-access-heading" className="m-0 text-[19px] font-semibold text-slate-900">
            {member?.fullName || 'Staff member'}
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

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ModernSelect
              id="perm-staff-role"
              label="Role"
              value={role}
              onChange={(val) => {
                setErrorMessage('')
                setRole(val)
              }}
              options={ROLE_OPTIONS}
              placeholder="Select a role"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ToggleSwitch
              id="perm-active-employee"
              label="Active employee and access enabled"
              checked={active}
              onChange={(val) => {
                setErrorMessage('')
                setActive(val)
              }}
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
                  id={`access-perm-${perm.key}`}
                  label={perm.label}
                  checked={permissions[perm.key]}
                  onChange={(val) => handlePermissionToggle(perm.key, val)}
                />
              ))}
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={isSaving || !member}
              className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-6 text-sm font-semibold text-[#063d38] shadow-xs transition-all hover:brightness-97 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65"
            >
              Review &amp; save
            </button>
          </div>
        </form>
      </section>

      {/* Preview & Confirm Access Update Modal */}
      <ConfirmModal
        isOpen={showPreview}
        variant="teal"
        eyebrow="Review changes"
        title="Confirm access update"
        description={`Review the updated settings for ${member?.fullName || 'this staff member'} before saving.`}
        error={errorMessage}
        cancelLabel="Keep editing"
        confirmLabel="Confirm & save"
        loadingLabel="Saving..."
        isLoading={isSaving}
        onCancel={() => {
          setShowPreview(false)
          setErrorMessage('')
        }}
        onConfirm={handleConfirmSave}
      >
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#e3eceb] bg-[#fafdfd] p-4 sm:grid-cols-2">
          <div>
            <div className="text-[11.5px] font-semibold text-slate-500">Staff member</div>
            <div className="mt-0.5 text-[14px] font-semibold text-slate-900">
              {member?.fullName || '—'}
            </div>
          </div>
          <div>
            <div className="text-[11.5px] font-semibold text-slate-500">Role</div>
            <div className="mt-0.5 text-[14px] font-semibold text-slate-900">{role}</div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-[11.5px] font-semibold text-slate-500">Status</div>
            <span
              className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                active
                  ? 'bg-[#e6f6ec] text-[#0d6e68]'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {active ? 'Active' : 'Disabled'}
            </span>
          </div>
        </div>

        <div>
          <div className="mb-2 text-[12px] font-semibold text-slate-600">
            Workspace permissions ({enabledPermissions.length})
          </div>
          {enabledPermissions.length === 0 ? (
            <div className="rounded-xl border border-[#e3eceb] bg-[#f8fbfb] px-3.5 py-2.5 text-[13px] text-slate-500">
              No action permissions enabled.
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
      </ConfirmModal>

      {/* Success Confirmation Modal */}
      <ConfirmModal
        isOpen={showSuccess}
        variant="success"
        title="Access updated"
        description={
          <>
            Role and permissions for{' '}
            <strong className="font-semibold text-slate-900">
              {member?.fullName || 'staff member'}
            </strong>{' '}
            have been saved.
          </>
        }
        cancelLabel="Stay here"
        confirmLabel="Back to directory"
        onCancel={() => setShowSuccess(false)}
        onConfirm={() => {
          setShowSuccess(false)
          onNavigate?.('/people/staff-roles')
        }}
      />
    </div>
  )
}
