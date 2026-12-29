import { useState } from 'react'

export default function StaffRoles({
  staffList = [],
  staffLoading = false,
  staffError = '',
  salespeople = [],
  onAddSalesperson,
  onUpdateSalesperson,
  onManageAccess,
  onNavigate,
}) {
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [name, setName] = useState('')
  const [bdoCode, setBdoCode] = useState('')
  const [territory, setTerritory] = useState('')
  const [errors, setErrors] = useState({})

  const resetForm = () => {
    setName('')
    setBdoCode('')
    setTerritory('')
    setErrors({})
    setEditingId(null)
  }

  const handleToggleForm = () => {
    if (isFormOpen) {
      setIsFormOpen(false)
      resetForm()
    } else {
      resetForm()
      setIsFormOpen(true)
    }
  }

  const handleStartEdit = (person) => {
    setEditingId(person.id)
    setName(person.name || '')
    setBdoCode(person.bdoCode || '')
    setTerritory(person.territory || '')
    setErrors({})
    setIsFormOpen(true)
  }

  const handleSaveSalesperson = (e) => {
    e.preventDefault()
    const nextErrors = {}
    if (!name.trim()) nextErrors.name = 'Name is required.'
    if (!bdoCode.trim()) nextErrors.bdoCode = 'BDO code is required.'

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const payload = {
      name: name.trim(),
      bdoCode: bdoCode.trim().toUpperCase(),
      territory: territory.trim(),
    }

    if (editingId && onUpdateSalesperson) {
      onUpdateSalesperson(editingId, payload)
    } else if (onAddSalesperson) {
      onAddSalesperson({
        id: `sp-${Date.now()}`,
        ...payload,
      })
    }

    setIsFormOpen(false)
    resetForm()
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] pb-8">
      <header className="mb-[22px]">
        <p className="m-0 mb-1.5 text-xs font-bold tracking-[0.08em] text-[#0f766e] uppercase">
          FY 2026–27 · INR
        </p>
        <h1 className="m-0 text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-slate-900">
          Staff &amp; roles
        </h1>
      </header>

      {/* Team directory card */}
      <section
        className="mb-[18px] rounded-[20px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
        aria-labelledby="team-directory-heading"
      >
        <div className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center sm:px-6 sm:py-5">
          <div>
            <h2
              id="team-directory-heading"
              className="m-0 mb-1 text-[19px] font-semibold text-slate-900"
            >
              Team directory
            </h2>
            <p className="m-0 text-[13.5px] text-slate-500">
              Onboard employees and control what each staff account can do.
            </p>
          </div>

          <button
            type="button"
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-5 text-[13.5px] font-semibold text-[#063d38] shadow-xs transition-all hover:brightness-97"
            onClick={() => {
              if (onNavigate) onNavigate('/people/staff-roles/onboard')
            }}
          >
            <span aria-hidden="true">+</span>
            <span>Onboard staff</span>
          </button>
        </div>

        <div className="border-t border-[#e3eceb]">
          {staffError ? (
            <div className="px-6 py-6 text-sm font-medium text-red-600" role="alert">
              {staffError}
            </div>
          ) : staffLoading ? (
            <div className="px-6 py-6 text-sm text-slate-500">
              Loading staff directory...
            </div>
          ) : staffList.length === 0 ? (
            <div className="px-6 py-6 text-sm text-slate-500">
              No staff accounts onboarded yet.
            </div>
          ) : (
            <ul className="m-0 list-none divide-y divide-[#e3eceb] p-0">
              {staffList.map((member) => (
                <li
                  key={member.id}
                  className="flex flex-col items-start justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-slate-900">
                      {member.fullName}
                    </div>
                    <div className="mt-0.5 text-[13px] text-slate-500">
                      {[member.employeeCode, member.role, member.email]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                        member.active
                          ? 'bg-[#e6f6ec] text-[#0d6e68]'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {member.active ? 'Active' : 'Disabled'}
                    </span>

                    <button
                      type="button"
                      className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full border border-[#d3e2e0] bg-white px-4 text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#9ec4bf] hover:bg-[#f5faf9]"
                      onClick={() => {
                        if (onManageAccess) onManageAccess(member.id)
                      }}
                    >
                      Manage access
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Salespeople & BDOs card */}
      <section
        className="rounded-[20px] border border-[#e3eceb] bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.03)] sm:p-6"
        aria-labelledby="salespeople-heading"
      >
        <div className="mb-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2
              id="salespeople-heading"
              className="m-0 mb-1 text-[19px] font-semibold text-slate-900"
            >
              Salespeople &amp; BDOs
            </h2>
            <p className="m-0 text-[13.5px] text-slate-500">
              People in this directory can be selected on Income and Franchise sales. Adding
              someone here does not create a login.
            </p>
          </div>

          {isFormOpen ? (
            <button
              type="button"
              className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#d3e2e0] bg-white px-4 text-[13.5px] font-semibold text-slate-900 shadow-xs transition-colors hover:border-[#9ec4bf] hover:bg-[#f5faf9]"
              onClick={handleToggleForm}
            >
              <span aria-hidden="true">×</span>
              <span>Cancel</span>
            </button>
          ) : (
            <button
              type="button"
              className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-5 text-[13.5px] font-semibold text-[#063d38] shadow-xs transition-all hover:brightness-97"
              onClick={handleToggleForm}
            >
              <span aria-hidden="true">+</span>
              <span>Add</span>
            </button>
          )}
        </div>

        <div
          className={`grid transition-all duration-300 ease-in-out ${
            isFormOpen ? 'mb-5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <form
              onSubmit={handleSaveSalesperson}
              className="rounded-2xl border border-[#d3e2e0] bg-[#f4faf9] p-5"
              noValidate
            >
              <h3 className="m-0 mb-3.5 text-[15px] font-semibold text-slate-900">
                {editingId ? 'Edit salesperson / BDO' : 'New salesperson / BDO'}
              </h3>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="salesperson-name"
                    className="text-[13px] font-semibold text-slate-900"
                  >
                    Name
                  </label>
                  <input
                    id="salesperson-name"
                    type="text"
                    placeholder="Full name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value)
                      if (errors.name) setErrors((p) => ({ ...p, name: '' }))
                    }}
                    className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${
                      errors.name
                        ? 'border-red-600 ring-3 ring-red-600/10'
                        : 'border-[#d3e2e0] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15'
                    }`}
                  />
                  {errors.name && (
                    <p className="m-0 text-xs font-medium text-red-600">{errors.name}</p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="salesperson-bdo-code"
                    className="text-[13px] font-semibold text-slate-900"
                  >
                    BDO code
                  </label>
                  <input
                    id="salesperson-bdo-code"
                    type="text"
                    placeholder="e.g. BDO-001"
                    value={bdoCode}
                    onChange={(e) => {
                      setBdoCode(e.target.value)
                      if (errors.bdoCode) setErrors((p) => ({ ...p, bdoCode: '' }))
                    }}
                    className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${
                      errors.bdoCode
                        ? 'border-red-600 ring-3 ring-red-600/10'
                        : 'border-[#d3e2e0] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15'
                    }`}
                  />
                  {errors.bdoCode && (
                    <p className="m-0 text-xs font-medium text-red-600">{errors.bdoCode}</p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="salesperson-territory"
                    className="text-[13px] font-semibold text-slate-900"
                  >
                    Territory (optional)
                  </label>
                  <input
                    id="salesperson-territory"
                    type="text"
                    placeholder="e.g. North Kerala"
                    value={territory}
                    onChange={(e) => setTerritory(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#d3e2e0] bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="submit"
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-5 text-[13.5px] font-semibold text-[#063d38] shadow-xs transition-all hover:brightness-97"
                >
                  {editingId ? 'Update salesperson / BDO' : 'Save salesperson / BDO'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {salespeople.length === 0 ? (
          <div className="rounded-xl bg-[#f1f6f5] px-4 py-3.5 text-[13.5px] text-slate-500">
            No salespeople or BDOs yet.
          </div>
        ) : (
          <ul className="m-0 list-none divide-y divide-[#e3eceb] border-t border-[#e3eceb] p-0">
            {salespeople.map((person) => (
              <li
                key={person.id}
                className="flex items-center justify-between gap-3 py-3.5 first:pt-4 last:pb-1"
              >
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-slate-900">
                    {person.name}
                  </div>
                  <div className="mt-0.5 text-[13px] text-slate-500">
                    {[person.bdoCode, person.territory].filter(Boolean).join(' · ')}
                  </div>
                </div>

                <button
                  type="button"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#d3e2e0] bg-white text-slate-600 transition-colors hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e]"
                  onClick={() => handleStartEdit(person)}
                  aria-label={`Edit ${person.name}`}
                  title="Edit"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
