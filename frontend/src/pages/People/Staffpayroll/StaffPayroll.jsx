import { useEffect, useMemo, useRef, useState } from 'react'
import { ModernDatePicker } from '../../../components/ui/ModernDatePicker'
import { ModernSelect } from '../../../components/ui/ModernSelect'
import { sweetAlert } from '../../../components/common/SweetAlert'
import {
  createPayrollEntry,
  getPayrollEntries,
} from '../../../services/payrollService'

const PAYMENT_TYPE_OPTIONS = [
  { value: 'Salary payment', label: 'Salary payment' },
  { value: 'Advance payment', label: 'Advance payment' },
]

const PAYMENT_METHOD_OPTIONS = [
  { value: 'Cash', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'Bank Transfer', label: 'Bank Transfer' },
  { value: 'Cheque', label: 'Cheque' },
]

const PAGE_SIZE_OPTIONS = [
  { value: 5, label: '5' },
  { value: 10, label: '10' },
  { value: 25, label: '25' },
  { value: 50, label: '50' },
]

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function getTodayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getCurrentMonthValue() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

function formatMonthDisplay(ym) {
  if (!ym) return 'Select month'
  const [y, m] = ym.split('-').map(Number)
  if (!y || !m) return ym
  return `${MONTHS[m - 1]}, ${y}`
}

function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function downloadCSV(filename, headers, rows) {
  const escape = (val) => {
    const str = String(val ?? '')
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function normalizeCSVDate(raw) {
  const val = String(raw || '').trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val
  const ddmmyyyy = val.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/)
  if (ddmmyyyy) {
    return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`
  }
  return ''
}

function ModernMonthPicker({ id, label, value, onChange, disabled = false }) {
  const [isOpen, setIsOpen] = useState(false)
  const initialYear = value ? Number(value.split('-')[0]) : new Date().getFullYear()
  const [viewYear, setViewYear] = useState(initialYear)
  const containerRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="flex flex-col gap-[7px]" ref={containerRef}>
      <label htmlFor={id} className="text-[13px] font-semibold text-slate-900">
        {label}
      </label>

      <div className="relative w-full">
        <button
          id={id}
          type="button"
          disabled={disabled}
          onClick={() => {
            if (!disabled) setIsOpen((p) => !p)
          }}
          className={`flex h-11 w-full items-center justify-between rounded-xl border px-3.5 text-sm transition-all ${
            disabled
              ? 'cursor-not-allowed border-[#d3e2e0] bg-[#f7faf9] text-slate-400 opacity-80'
              : isOpen
              ? 'cursor-pointer border-[#0f766e] bg-white font-medium text-slate-900 ring-3 ring-[#0f766e]/15'
              : 'cursor-pointer border-[#d3e2e0] bg-white font-medium text-slate-900 hover:border-[#9ec4bf] hover:bg-[#fcfefe]'
          }`}
          aria-expanded={isOpen}
        >
          <span>{disabled ? 'Not applicable for advance' : formatMonthDisplay(value)}</span>
          <svg
            className="shrink-0 text-slate-700"
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </button>

        {isOpen && !disabled && (
          <div
            className="absolute right-0 top-[calc(100%+6px)] z-45 w-[264px] rounded-2xl border border-[#d3e2e0] bg-white p-3.5 shadow-xl"
            role="dialog"
            aria-label="Choose salary month"
          >
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                className="inline-flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-lg border border-[#e3eceb] bg-white text-slate-700 hover:bg-[#edf7f6] hover:text-[#0f766e]"
                onClick={() => setViewYear((y) => y - 1)}
                aria-label="Previous year"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <span className="text-sm font-semibold text-slate-900">{viewYear}</span>
              <button
                type="button"
                className="inline-flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-lg border border-[#e3eceb] bg-white text-slate-700 hover:bg-[#edf7f6] hover:text-[#0f766e]"
                onClick={() => setViewYear((y) => y + 1)}
                aria-label="Next year"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {SHORT_MONTHS.map((labelShort, idx) => {
                const ym = `${viewYear}-${String(idx + 1).padStart(2, '0')}`
                const isSelected = ym === value
                return (
                  <button
                    key={ym}
                    type="button"
                    className={`h-9 cursor-pointer rounded-lg text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-[#0f766e] text-white'
                        : 'bg-[#f7fbfa] text-slate-800 hover:bg-[#edf7f6] hover:text-[#0f766e]'
                    }`}
                    onClick={() => {
                      onChange(ym)
                      setIsOpen(false)
                    }}
                  >
                    {labelShort}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const INITIAL_REGISTER = [
  {
    id: 'pay-1',
    paidOn: '2026-12-28',
    employee: 'sreehari',
    type: 'Salary payment',
    salaryMonth: '2026-12',
    reference: 'Cash · bbdhb',
    amount: 2,
  },
]

export default function StaffPayroll({ staffList = [] }) {
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [showCsvHelp, setShowCsvHelp] = useState(false)
  const [csvFile, setCsvFile] = useState(null)
  const [csvReview, setCsvReview] = useState(null)
  const csvInputRef = useRef(null)

  const [registerEntries, setRegisterEntries] = useState(INITIAL_REGISTER)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [employee, setEmployee] = useState('')
  const [paymentType, setPaymentType] = useState('Salary payment')
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [amount, setAmount] = useState('')
  const [paidOn, setPaidOn] = useState(getTodayISO())
  const [salaryMonth, setSalaryMonth] = useState(getCurrentMonthValue())
  const [reference, setReference] = useState('')
  const [errors, setErrors] = useState({})
  const [formBanner, setFormBanner] = useState(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const remote = await getPayrollEntries()
        if (active && Array.isArray(remote)) {
          setRegisterEntries(remote)
        }
      } catch {
        // Keep initial entries if API is unavailable
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const employeeOptions = useMemo(
    () =>
      staffList.map((m) => ({
        value: m.fullName,
        label: m.fullName,
        sublabel: [m.employeeCode, m.role].filter(Boolean).join(' · '),
      })),
    [staffList]
  )

  const handleDownloadTemplate = () => {
    downloadCSV(
      'staff-salary-template.csv',
      ['paidOn', 'employee', 'type', 'salaryMonth', 'paymentMethod', 'reference', 'amount'],
      [['29-12-2026', 'sreehari', 'Salary payment', '2026-12', 'Cash', 'Dec salary', '35000.00']]
    )
  }

  const handleReviewCSV = async () => {
    if (!csvFile) {
      setCsvReview({ ok: false, message: 'Please choose a CSV file first.' })
      return
    }
    if (!csvFile.name.toLowerCase().endsWith('.csv')) {
      setCsvReview({ ok: false, message: 'Only .csv files are supported.' })
      return
    }

    const text = await csvFile.text()
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)

    if (lines.length < 2) {
      setCsvReview({
        ok: false,
        message: 'CSV must include a header row and at least 1 data row.',
      })
      return
    }

    const dataRows = lines.slice(1)
    if (dataRows.length > 100) {
      setCsvReview({
        ok: false,
        message: `Found ${dataRows.length} rows. Maximum 100 rows allowed per import.`,
      })
      return
    }

    const parsed = []
    for (let i = 0; i < dataRows.length; i++) {
      const cols = dataRows[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''))
      const [rawDate, empName, typeVal, monthVal, method, ref, rawAmount] = cols
      const isoDate = normalizeCSVDate(rawDate)
      const amt = Number(rawAmount)

      if (!isoDate || !empName || !typeVal || !method || Number.isNaN(amt) || amt <= 0) {
        setCsvReview({
          ok: false,
          message: `Row ${i + 2} is invalid. Check paidOn, employee, type, paymentMethod, and amount.`,
        })
        return
      }

      parsed.push({
        id: `pay-csv-${Date.now()}-${i}`,
        paidOn: isoDate,
        employee: empName,
        type: typeVal,
        salaryMonth: monthVal || '—',
        reference: ref ? `${method} · ${ref}` : method,
        amount: amt,
      })
    }

    setCsvReview({
      ok: true,
      message: `${parsed.length} valid salary row(s) ready to import.`,
      rows: parsed,
    })
  }

  const handleConfirmImport = () => {
    if (!csvReview?.ok || !csvReview.rows?.length) return
    setRegisterEntries((prev) => [...csvReview.rows, ...prev])
    setCsvReview({
      ok: true,
      message: `Imported ${csvReview.rows.length} staff payment entry(s).`,
      rows: null,
    })
    setCsvFile(null)
    if (csvInputRef.current) csvInputRef.current.value = ''
  }

  const handleSavePayment = async (e) => {
    e.preventDefault()
    setFormBanner(null)

    const nextErrors = {}
    if (!employee) nextErrors.employee = 'Please choose an employee.'
    const amtNum = Number(amount)
    if (!String(amount).trim() || Number.isNaN(amtNum) || amtNum <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than 0.'
    }
    if (!paidOn) {
      nextErrors.paidOn = 'Payment date is required.'
    } else if (paidOn > getTodayISO()) {
      nextErrors.paidOn = 'Payment date cannot be in the future.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setFormBanner({
        type: 'error',
        message: 'Please fix the highlighted fields before saving.',
      })
      return
    }

    const isSalary = paymentType === 'Salary payment'
    setIsSaving(true)
    try {
      const created = await createPayrollEntry({
        paidOn,
        employee,
        type: paymentType,
        salaryMonth: isSalary ? salaryMonth : '',
        paymentMethod,
        reference: reference.trim(),
        amount: amtNum,
      })

      const newEntry = created || {
        id: `pay-${Date.now()}`,
        paidOn,
        employee,
        type: paymentType,
        salaryMonth: isSalary ? salaryMonth : '—',
        reference: reference.trim()
          ? `${paymentMethod} · ${reference.trim()}`
          : paymentMethod,
        amount: amtNum,
      }

      setRegisterEntries((prev) => [newEntry, ...prev])
      setCurrentPage(1)
      setAmount('')
      setReference('')
      setErrors({})
      const msg = `${paymentType} of ${formatINR(amtNum)} recorded for ${employee}.`
      setFormBanner({
        type: 'success',
        message: msg,
      })
      await sweetAlert.success('Saved', msg)
    } catch (err) {
      const msg = err?.message || 'Unable to save payroll entry.'
      setFormBanner({
        type: 'error',
        message: msg,
      })
      await sweetAlert.error('Save failed', msg)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] pb-8">
      <header className="mb-[22px]">
        <p className="m-0 mb-1.5 text-xs font-bold tracking-[0.08em] text-[#0f766e] uppercase">
          FY 2026–27 · INR
        </p>
        <h1 className="m-0 text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-slate-900">
          Staff payroll
        </h1>
      </header>

      {/* Card 1: Import staff salary CSV */}
      <section
        className="mb-[18px] rounded-[20px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
        aria-labelledby="import-salary-heading"
      >
        <button
          type="button"
          className="flex w-full cursor-pointer items-center justify-between border-none bg-transparent px-5 py-4 text-left sm:px-6 sm:py-[18px]"
          onClick={() => setIsImportOpen((prev) => !prev)}
          aria-expanded={isImportOpen}
        >
          <span className="inline-flex items-center gap-2.5">
            <svg
              className="shrink-0 text-slate-800"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span
              id="import-salary-heading"
              className="text-[16.5px] font-semibold text-slate-900"
            >
              Import staff salary CSV
            </span>
          </span>

          <svg
            className="shrink-0 text-slate-600"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            {isImportOpen ? (
              <polyline points="18 15 12 9 6 15" />
            ) : (
              <polyline points="6 9 12 15 18 9" />
            )}
          </svg>
        </button>

        {isImportOpen && (
          <div className="border-t border-[#e3eceb] px-5 pt-4 pb-6 sm:px-6">
            <p className="m-0 mb-3.5 text-[13.5px] text-slate-600">
              Use the template to prepare up to 100 rows, then review the file before importing.
            </p>

            <button
              type="button"
              className="mb-4 inline-flex cursor-pointer items-center gap-1.5 border-none bg-transparent p-0 text-[13px] font-semibold text-slate-700 hover:text-[#0f766e]"
              onClick={() => setShowCsvHelp((prev) => !prev)}
              aria-expanded={showCsvHelp}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {showCsvHelp ? (
                  <polyline points="18 15 12 9 6 15" />
                ) : (
                  <polyline points="6 9 12 15 18 9" />
                )}
              </svg>
              <span>CSV formatting help</span>
            </button>

            {showCsvHelp && (
              <div className="mb-4 rounded-xl border border-[#e3eceb] bg-[#f6faf9] px-4 py-3 text-xs leading-relaxed text-slate-700">
                Columns: <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">paidOn</code> (DD-MM-YYYY or YYYY-MM-DD),{' '}
                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">employee</code>,{' '}
                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">type</code>,{' '}
                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">salaryMonth</code>,{' '}
                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">paymentMethod</code>,{' '}
                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">reference</code>,{' '}
                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">amount</code>. Maximum 100 rows per upload.
              </div>
            )}

            <label
              htmlFor="payroll-csv-upload"
              className="mb-2 block text-[13px] font-semibold text-slate-900"
            >
              Choose CSV file
            </label>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex h-11 min-w-0 flex-[1_1_320px] items-center gap-3 rounded-xl border border-[#d3e2e0] bg-white px-3">
                <input
                  ref={csvInputRef}
                  id="payroll-csv-upload"
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null
                    setCsvFile(file)
                    setCsvReview(null)
                  }}
                />
                <button
                  type="button"
                  className="cursor-pointer whitespace-nowrap rounded-md border-none bg-transparent px-1.5 py-1 text-[13px] font-semibold text-[#0d6e68] hover:bg-[#edf7f6]"
                  onClick={() => csvInputRef.current?.click()}
                >
                  Choose File
                </button>
                <span
                  className={`truncate text-[13px] ${
                    !csvFile ? 'text-slate-700' : 'text-slate-900'
                  }`}
                >
                  {csvFile ? csvFile.name : 'No file chosen'}
                </span>
              </div>

              <button
                type="button"
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-5 text-[13.5px] font-semibold text-[#063d38] shadow-xs transition-all hover:brightness-97"
                onClick={handleReviewCSV}
              >
                Review CSV
              </button>

              <button
                type="button"
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[#d3e2e0] bg-white px-4 text-[13.5px] font-semibold text-slate-900 transition-colors hover:border-[#0f766e] hover:bg-[#edf7f6] hover:text-[#0d6e68]"
                onClick={handleDownloadTemplate}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>Template</span>
              </button>
            </div>

            {csvReview && (
              <div
                className={`mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-[13px] ${
                  csvReview.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
                role={csvReview.ok ? 'status' : 'alert'}
              >
                <span>{csvReview.message}</span>
                {csvReview.ok && csvReview.rows && (
                  <button
                    type="button"
                    className="inline-flex h-[34px] cursor-pointer items-center rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-4 text-[13px] font-semibold text-[#063d38]"
                    onClick={handleConfirmImport}
                  >
                    Import {csvReview.rows.length} row(s)
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Card 2: Record staff payment */}
      <section
        className="mb-[18px] rounded-[20px] border border-[#e3eceb] bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.03)] sm:p-6"
        aria-labelledby="record-payment-heading"
      >
        <h2 id="record-payment-heading" className="m-0 mb-1.5 text-[19px] font-semibold text-slate-900">
          Record staff payment
        </h2>
        <p className="m-0 mb-5 text-[13.5px] leading-relaxed text-slate-500">
          Record salary already paid or an advance disbursed to an employee. Advances are
          tracked separately from salary; no payroll taxes, deductions or advance recovery
          are calculated here.
        </p>

        {formBanner && (
          <div
            className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
              formBanner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
            role={formBanner.type === 'error' ? 'alert' : 'status'}
          >
            <span>{formBanner.message}</span>
            <button
              type="button"
              className="cursor-pointer rounded-md border-none bg-transparent px-1.5 py-0.5 text-base leading-none text-current"
              onClick={() => setFormBanner(null)}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}

        <form className="flex flex-col gap-4" onSubmit={handleSavePayment} noValidate>
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-3">
            <ModernSelect
              id="payroll-employee"
              label="Employee"
              value={employee}
              onChange={(val) => {
                setEmployee(val)
                if (errors.employee) setErrors((p) => ({ ...p, employee: '' }))
              }}
              options={employeeOptions}
              placeholder="Choose an employee"
              searchable
              searchPlaceholder="Search by name, code, or role..."
              error={errors.employee}
            />

            <ModernSelect
              id="payroll-payment-type"
              label="Payment type"
              value={paymentType}
              onChange={setPaymentType}
              options={PAYMENT_TYPE_OPTIONS}
            />

            <ModernSelect
              id="payroll-payment-method"
              label="Payment method"
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={PAYMENT_METHOD_OPTIONS}
            />

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="payroll-amount" className="text-[13px] font-semibold text-slate-900">
                Amount (INR)
              </label>
              <input
                id="payroll-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value)
                  if (errors.amount) setErrors((p) => ({ ...p, amount: '' }))
                }}
                className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:outline-none ${
                  errors.amount
                    ? 'border-red-600 ring-3 ring-red-600/10'
                    : 'border-[#d3e2e0] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15'
                }`}
                aria-invalid={Boolean(errors.amount)}
              />
              {errors.amount && (
                <p className="m-0 text-xs font-medium text-red-600" role="alert">
                  {errors.amount}
                </p>
              )}
            </div>

            <ModernDatePicker
              id="payroll-paid-on"
              label="Paid on"
              value={paidOn}
              maxDate={getTodayISO()}
              onChange={(val) => {
                setPaidOn(val)
                if (errors.paidOn) setErrors((p) => ({ ...p, paidOn: '' }))
              }}
              error={errors.paidOn}
            />

            <ModernMonthPicker
              id="payroll-salary-month"
              label="Salary month (for salary only)"
              value={salaryMonth}
              onChange={setSalaryMonth}
              disabled={paymentType !== 'Salary payment'}
            />

            <div className="flex flex-col gap-[7px]">
              <label htmlFor="payroll-reference" className="text-[13px] font-semibold text-slate-900">
                Reference / narration
              </label>
              <input
                id="payroll-reference"
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#d3e2e0] bg-white px-3.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-6 text-sm font-semibold text-[#063d38] shadow-xs transition-all hover:brightness-97 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : 'Save staff payment'}
            </button>
          </div>
        </form>
      </section>

      {/* Card 3: Salary and advance register */}
      <section
        className="overflow-hidden rounded-[20px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
        aria-labelledby="salary-register-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4 sm:px-6">
          <div>
            <h2 id="salary-register-heading" className="m-0 text-[18px] font-semibold text-slate-900">
              Salary and advance register
            </h2>
            <p className="mt-0.5 mb-0 text-[13px] text-slate-500">
              {registerEntries.length}{' '}
              {registerEntries.length === 1 ? 'entry' : 'entries'} recorded
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-medium text-slate-500">
              Rows per page
            </span>
            <ModernSelect
              id="payroll-page-size"
              value={pageSize}
              onChange={(val) => {
                setPageSize(Number(val))
                setCurrentPage(1)
              }}
              options={PAGE_SIZE_OPTIONS}
              compact
            />
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[#e9f5f0]">
                <th className="whitespace-nowrap px-5 py-3 text-left text-[13px] font-semibold text-slate-900 sm:px-6">
                  Paid on
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left text-[13px] font-semibold text-slate-900">
                  Employee
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left text-[13px] font-semibold text-slate-900">
                  Type
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left text-[13px] font-semibold text-slate-900">
                  Salary month
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left text-[13px] font-semibold text-slate-900">
                  Reference
                </th>
                <th className="whitespace-nowrap px-5 py-3 text-right text-[13px] font-semibold text-slate-900 sm:px-6">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {registerEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-slate-500">
                    No salary or advance payments recorded yet.
                  </td>
                </tr>
              ) : (
                (() => {
                  const totalPages = Math.max(1, Math.ceil(registerEntries.length / pageSize))
                  const safePage = Math.min(currentPage, totalPages)
                  const startIdx = (safePage - 1) * pageSize
                  return registerEntries
                    .slice(startIdx, startIdx + pageSize)
                    .map((row) => (
                      <tr key={row.id} className="border-t border-[#e3eceb]">
                        <td className="whitespace-nowrap px-5 py-4 text-slate-900 sm:px-6">
                          {row.paidOn}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 font-medium text-slate-900">
                          {row.employee}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-slate-700">
                          {row.type}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-slate-700">
                          {row.salaryMonth}
                        </td>
                        <td className="px-4 py-4 text-slate-700">
                          {row.reference}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-right font-medium text-slate-900 sm:px-6">
                          {formatINR(row.amount)}
                        </td>
                      </tr>
                    ))
                })()
              )}
            </tbody>
          </table>
        </div>

        {registerEntries.length > 0 && (() => {
          const totalPages = Math.max(1, Math.ceil(registerEntries.length / pageSize))
          const safePage = Math.min(currentPage, totalPages)
          const startItem = (safePage - 1) * pageSize + 1
          const endItem = Math.min(safePage * pageSize, registerEntries.length)

          return (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e3eceb] px-5 py-3.5 sm:px-6">
              <span className="text-[12.5px] text-slate-500">
                Showing {startItem}–{endItem} of {registerEntries.length}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-4 py-1.5 text-[13px] font-semibold text-slate-700 transition-colors hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Previous
                </button>
                <span className="px-1 text-[13px] font-medium text-slate-600">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-4 py-1.5 text-[13px] font-semibold text-slate-700 transition-colors hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Next
                </button>
              </div>
            </div>
          )
        })()}
      </section>
    </div>
  )
}
