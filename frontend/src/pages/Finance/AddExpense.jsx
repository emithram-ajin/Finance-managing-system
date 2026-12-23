import { useMemo, useRef, useState } from 'react'
import { ModernDatePicker } from '../../components/ui/ModernDatePicker'
import { ModernSelect } from '../../components/ui/ModernSelect'

const EXPENSE_CATEGORY_GROUPS = [
  { value: 'ungrouped', label: 'Ungrouped' },
  { value: 'operating', label: 'Operating Expenses' },
  { value: 'payroll', label: 'Staff & Admin' },
  { value: 'marketing', label: 'Marketing & Sales' },
]

const EXPENSE_CATEGORIES_BY_GROUP = {
  ungrouped: [
    { value: 'office-rent', label: 'Office Rent' },
    { value: 'utilities', label: 'Utilities & Internet' },
    { value: 'travel', label: 'Travel & Conveyance' },
    { value: 'software', label: 'Software & Subscriptions' },
    { value: 'miscellaneous', label: 'Miscellaneous Expense' },
  ],
  operating: [
    { value: 'office-rent', label: 'Office Rent' },
    { value: 'utilities', label: 'Utilities & Internet' },
    { value: 'software', label: 'Software & Subscriptions' },
  ],
  payroll: [
    { value: 'travel', label: 'Travel & Conveyance' },
    { value: 'welfare', label: 'Staff Welfare' },
  ],
  marketing: [
    { value: 'ads', label: 'Digital Ads' },
    { value: 'events', label: 'Events & Print' },
  ],
}

const EXPENSE_SUBCATEGORIES = {
  'office-rent': [
    { value: 'monthly-lease', label: 'Monthly Lease' },
    { value: 'maintenance', label: 'Building Maintenance' },
  ],
  utilities: [
    { value: 'electricity', label: 'Electricity' },
    { value: 'internet', label: 'Internet & Phone' },
  ],
  travel: [
    { value: 'fuel', label: 'Fuel & Cab' },
    { value: 'flights', label: 'Flights & Hotel' },
  ],
  software: [
    { value: 'cloud', label: 'Cloud Hosting' },
    { value: 'saas', label: 'SaaS Tools' },
  ],
  welfare: [{ value: 'meals', label: 'Meals & Refreshments' }],
  ads: [{ value: 'campaigns', label: 'Paid Campaigns' }],
  events: [{ value: 'sponsorship', label: 'Sponsorship' }],
  miscellaneous: [{ value: 'general', label: 'General' }],
}

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank Transfer (NEFT / RTGS / IMPS)' },
  { value: 'card', label: 'Card (Debit / Credit)' },
  { value: 'cheque', label: 'Cheque' },
]

const BANK_ACCOUNTS = [
  { value: 'hdfc-4821', label: 'HDFC Bank — •••• 4821', sublabel: 'Current Account' },
  { value: 'icici-9104', label: 'ICICI Bank — •••• 9104', sublabel: 'Business Current' },
  { value: 'sbi-3319', label: 'SBI Current — •••• 3319', sublabel: 'Primary Treasury' },
]

const CATALOG_ITEMS = [
  { value: '', label: 'No catalog item' },
  { value: 'cloud-server', label: 'Cloud Server Subscription' },
  { value: 'office-supplies', label: 'Office Supplies Pack' },
  { value: 'amc', label: 'Annual Maintenance Contract' },
]

const CUSTOMERS = [
  { value: 'acme-corp', label: 'Acme Corporation', sublabel: 'cust_001' },
  { value: 'horizon-retail', label: 'Horizon Retail Pvt Ltd', sublabel: 'cust_002' },
  { value: 'nova-labs', label: 'Nova Labs India', sublabel: 'cust_003' },
]

const MAX_FILE_BYTES = 512 * 1024
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg']

function getTodayISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const INITIAL_FORM = {
  customer: '',
  amount: '',
  transactionDate: getTodayISO(),
  categoryGroup: 'ungrouped',
  category: '',
  subcategory: '',
  paymentMethod: '',
  bankAccount: '',
  description: '',
  paymentReference: '',
  catalogItem: '',
  document: null,
}

export default function AddExpense({ mode = 'expense', onNavigate, onAddExpense }) {
  const isRefund = mode === 'refund'
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitBanner, setSubmitBanner] = useState(null)
  const fileInputRef = useRef(null)

  const categoryOptions = useMemo(
    () =>
      EXPENSE_CATEGORIES_BY_GROUP[form.categoryGroup] ||
      EXPENSE_CATEGORIES_BY_GROUP.ungrouped,
    [form.categoryGroup]
  )

  const subcategoryOptions = useMemo(
    () => (form.category ? EXPENSE_SUBCATEGORIES[form.category] || [] : []),
    [form.category]
  )

  const isCashPayment = form.paymentMethod === 'cash'
  const isBankDisabled = !form.paymentMethod || isCashPayment

  const validateField = (name, value, nextForm = form) => {
    switch (name) {
      case 'customer':
        if (isRefund && !value) return 'Please select a customer.'
        return ''
      case 'amount': {
        if (!String(value).trim()) {
          return isRefund ? 'Refund amount is required.' : 'Amount is required.'
        }
        const num = Number(value)
        if (Number.isNaN(num) || num <= 0) return 'Enter a valid amount greater than 0.'
        if (!/^\d+(\.\d{1,2})?$/.test(String(value).trim())) {
          return 'Use up to 2 decimal places.'
        }
        return ''
      }
      case 'transactionDate':
        return value ? '' : 'Transaction date is required.'
      case 'category':
        if (!isRefund && !value) return 'Please select a category.'
        return ''
      case 'paymentMethod':
        return value ? '' : 'Please select a payment method.'
      case 'bankAccount':
        if (nextForm.paymentMethod && nextForm.paymentMethod !== 'cash' && !value) {
          return 'Paying bank account is required for non-cash payments.'
        }
        return ''
      case 'description': {
        const trimmed = String(value).trim()
        if (!trimmed) {
          return isRefund ? 'Refund reason is required.' : 'Description is required.'
        }
        if (trimmed.length < 3) {
          return isRefund
            ? 'Refund reason must be at least 3 characters.'
            : 'Description must be at least 3 characters.'
        }
        return ''
      }
      case 'paymentReference': {
        const trimmed = String(value).trim()
        if (trimmed && trimmed.length < 3) {
          return 'Reference must be at least 3 characters if provided.'
        }
        return ''
      }
      case 'document': {
        if (isRefund || !value) return ''
        if (!ALLOWED_MIME_TYPES.includes(value.type)) {
          return 'Only PDF, PNG, or JPG files are allowed.'
        }
        if (value.size > MAX_FILE_BYTES) {
          return 'File size must be 512 KB or less.'
        }
        return ''
      }
      default:
        return ''
    }
  }

  const updateField = (name, value) => {
    setSubmitBanner(null)
    setForm((prev) => {
      const next = { ...prev, [name]: value }

      if (name === 'categoryGroup') {
        const validCats = EXPENSE_CATEGORIES_BY_GROUP[value] || []
        if (!validCats.some((c) => c.value === prev.category)) {
          next.category = ''
          next.subcategory = ''
        }
      }

      if (name === 'category') {
        next.subcategory = ''
      }

      if (name === 'paymentMethod' && value === 'cash') {
        next.bankAccount = ''
      }

      if (touched[name]) {
        setErrors((errPrev) => ({
          ...errPrev,
          [name]: validateField(name, value, next),
        }))
      }

      if (name === 'paymentMethod' && touched.bankAccount) {
        setErrors((errPrev) => ({
          ...errPrev,
          bankAccount: validateField('bankAccount', next.bankAccount, next),
        }))
      }

      return next
    })
  }

  const handleBlur = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }))
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, form[name], form),
    }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null
    const fileError = validateField('document', file, form)
    setTouched((prev) => ({ ...prev, document: true }))
    setErrors((prev) => ({ ...prev, document: fileError }))
    setForm((prev) => ({ ...prev, document: fileError ? null : file }))
    if (fileError && fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleClearFile = () => {
    setForm((prev) => ({ ...prev, document: null }))
    setErrors((prev) => ({ ...prev, document: '' }))
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const fieldsToValidate = isRefund
      ? [
          'customer',
          'amount',
          'transactionDate',
          'paymentMethod',
          'bankAccount',
          'description',
          'paymentReference',
        ]
      : [
          'amount',
          'transactionDate',
          'category',
          'paymentMethod',
          'bankAccount',
          'description',
          'paymentReference',
          'document',
        ]

    const nextErrors = {}
    const nextTouched = { ...touched }

    for (const field of fieldsToValidate) {
      nextTouched[field] = true
      const err = validateField(field, form[field], form)
      if (err) nextErrors[field] = err
    }

    setTouched(nextTouched)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      setSubmitBanner({
        type: 'error',
        message: 'Please fix the highlighted fields before saving.',
      })
      return
    }

    const groupObj = EXPENSE_CATEGORY_GROUPS.find((g) => g.value === form.categoryGroup)
    const catObj = categoryOptions.find((c) => c.value === form.category)
    const subcatObj = subcategoryOptions.find((s) => s.value === form.subcategory)
    const methodObj = PAYMENT_METHODS.find((m) => m.value === form.paymentMethod)
    const bankObj = BANK_ACCOUNTS.find((b) => b.value === form.bankAccount)
    const customerObj = CUSTOMERS.find((c) => c.value === form.customer)

    if (onAddExpense) {
      onAddExpense({
        id: `exp-${Date.now()}`,
        date: form.transactionDate,
        description: isRefund
          ? `Refund (${customerObj?.label || 'Customer'}): ${form.description.trim()}`
          : form.description.trim(),
        category: isRefund ? 'Customer Refund' : catObj?.label || form.category,
        categoryGroup: isRefund
          ? ''
          : form.categoryGroup === 'ungrouped'
          ? ''
          : groupObj?.label || '',
        subcategory: isRefund ? '' : subcatObj?.label || '',
        paymentMethod: methodObj?.label || form.paymentMethod,
        bankAccount: isCashPayment ? '' : bankObj?.label || 'Bank not recorded',
        amount: Number(form.amount),
        entryType: isCashPayment ? 'Cash' : 'Non-cash',
        locked: false,
      })
    }

    setSubmitBanner({
      type: 'success',
      message: `${isRefund ? 'Customer refund' : 'Expense'} of INR ${Number(
        form.amount
      ).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} recorded successfully.`,
    })
    setForm(INITIAL_FORM)
    setTouched({})
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] pb-8">
      <header className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row">
        <div>
          <p className="m-0 mb-1.5 text-xs font-bold tracking-[0.08em] text-[#0f766e] uppercase">
            FY 2026–27 · INR
          </p>
          <h1 className="m-0 mb-1.5 text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-slate-900">
            {isRefund ? 'Expense refund' : 'Add expense'}
          </h1>
          <p className="m-0 text-sm text-slate-500">
            Record and review manual cash and bank transactions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isRefund && (
            <button
              type="button"
              className="inline-flex h-10 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#e3eceb] bg-white px-[18px] text-[13px] font-semibold text-slate-900 shadow-xs transition-colors hover:border-[#d3e2e0] hover:bg-[#f5faf9]"
              onClick={() => {
                if (onNavigate) onNavigate('/finance/expenses/refund')
              }}
            >
              Expense refund
            </button>
          )}

          <button
            type="button"
            className="inline-flex h-10 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#e3eceb] bg-white px-[18px] text-[13px] font-semibold text-slate-900 shadow-xs transition-colors hover:border-[#d3e2e0] hover:bg-[#f5faf9]"
            onClick={() => {
              if (onNavigate) onNavigate('/finance/expenses')
            }}
          >
            Back to register
          </button>
        </div>
      </header>

      <section
        className="rounded-[20px] border border-[#e3eceb] bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.03)] sm:p-7"
        aria-labelledby="expense-details-heading"
      >
        <h2 id="expense-details-heading" className="m-0 mb-1.5 text-xl font-semibold text-slate-900">
          {isRefund ? 'Customer refund' : 'Transaction details'}
        </h2>
        <p className="m-0 mb-6 text-sm text-slate-500">
          {isRefund
            ? 'Record money already returned to a customer. This creates an expense; it does not send a payment, modify an invoice or issue a credit note.'
            : 'Record money already paid out. No GST or input tax is calculated here.'}
        </p>

        {submitBanner && (
          <div
            className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
              submitBanner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
            role={submitBanner.type === 'error' ? 'alert' : 'status'}
          >
            <span>{submitBanner.message}</span>
            <button
              type="button"
              className="cursor-pointer rounded-md border-none bg-transparent px-1.5 py-0.5 text-base leading-none text-current"
              onClick={() => setSubmitBanner(null)}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        )}

        <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
          {isRefund ? (
            <>
              <ModernSelect
                id="refund-customer"
                label="Customer"
                value={form.customer}
                onChange={(val) => {
                  setTouched((prev) => ({ ...prev, customer: true }))
                  updateField('customer', val)
                }}
                options={CUSTOMERS}
                placeholder="Select customer"
                error={errors.customer}
                required
              />

              <div className="grid grid-cols-1 gap-x-5 gap-y-[18px] md:grid-cols-2">
                <div className="flex flex-col gap-[7px]">
                  <label htmlFor="refund-amount" className="text-[13px] font-semibold text-slate-900">
                    Refund amount (INR)<span className="text-red-600" aria-hidden="true"> *</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3.5 text-sm font-semibold text-slate-500" aria-hidden="true">
                      ₹
                    </span>
                    <input
                      id="refund-amount"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={form.amount}
                      onChange={(e) => updateField('amount', e.target.value)}
                      onBlur={() => handleBlur('amount')}
                      className={`h-11 w-full rounded-xl border bg-white pr-3.5 pl-[30px] text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none ${
                        errors.amount ? 'border-red-600 ring-3 ring-red-600/10' : 'border-[#d3e2e0]'
                      }`}
                      aria-invalid={Boolean(errors.amount)}
                    />
                  </div>
                  {errors.amount && (
                    <p className="m-0 text-xs font-medium text-red-600" role="alert">
                      {errors.amount}
                    </p>
                  )}
                </div>

                <ModernDatePicker
                  id="refund-date"
                  label="Transaction date"
                  value={form.transactionDate}
                  onChange={(val) => {
                    setTouched((prev) => ({ ...prev, transactionDate: true }))
                    updateField('transactionDate', val)
                  }}
                  error={errors.transactionDate}
                  required
                />

                <ModernSelect
                  id="refund-payment-method"
                  label="Payment method"
                  value={form.paymentMethod}
                  onChange={(val) => {
                    setTouched((prev) => ({ ...prev, paymentMethod: true }))
                    updateField('paymentMethod', val)
                  }}
                  options={PAYMENT_METHODS}
                  placeholder="Select a payment method"
                  error={errors.paymentMethod}
                  required
                />

                <ModernSelect
                  id="refund-bank-account"
                  label="Paying bank account"
                  value={form.bankAccount}
                  onChange={(val) => {
                    setTouched((prev) => ({ ...prev, bankAccount: true }))
                    updateField('bankAccount', val)
                  }}
                  options={BANK_ACCOUNTS}
                  placeholder={
                    !form.paymentMethod
                      ? 'Select a payment method first'
                      : isCashPayment
                      ? 'Not required for cash payments'
                      : 'Select a bank account'
                  }
                  disabled={isBankDisabled}
                  error={errors.bankAccount}
                  helperText="Required for non-cash payments only."
                  required={!isCashPayment && Boolean(form.paymentMethod)}
                />
              </div>

              <div className="flex flex-col gap-[7px]">
                <label htmlFor="refund-reason" className="text-[13px] font-semibold text-slate-900">
                  Refund reason<span className="text-red-600" aria-hidden="true"> *</span>
                </label>
                <input
                  id="refund-reason"
                  type="text"
                  placeholder="Why was this payment refunded?"
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  onBlur={() => handleBlur('description')}
                  className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none ${
                    errors.description ? 'border-red-600 ring-3 ring-red-600/10' : 'border-[#d3e2e0]'
                  }`}
                  aria-invalid={Boolean(errors.description)}
                />
                {errors.description && (
                  <p className="m-0 text-xs font-medium text-red-600" role="alert">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-x-5 gap-y-[18px] md:grid-cols-2">
                <div className="flex flex-col gap-[7px]">
                  <label htmlFor="refund-reference" className="text-[13px] font-semibold text-slate-900">
                    Payment reference (optional)
                  </label>
                  <input
                    id="refund-reference"
                    type="text"
                    placeholder="UPI, bank or receipt reference"
                    value={form.paymentReference}
                    onChange={(e) => updateField('paymentReference', e.target.value)}
                    onBlur={() => handleBlur('paymentReference')}
                    className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none ${
                      errors.paymentReference ? 'border-red-600 ring-3 ring-red-600/10' : 'border-[#d3e2e0]'
                    }`}
                    aria-invalid={Boolean(errors.paymentReference)}
                  />
                  {errors.paymentReference && (
                    <p className="m-0 text-xs font-medium text-red-600" role="alert">
                      {errors.paymentReference}
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-x-5 gap-y-[18px] md:grid-cols-2">
                <div className="flex flex-col gap-[7px]">
                  <label htmlFor="expense-amount" className="text-[13px] font-semibold text-slate-900">
                    Amount (INR)<span className="text-red-600" aria-hidden="true"> *</span>
                  </label>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3.5 text-sm font-semibold text-slate-500" aria-hidden="true">
                      ₹
                    </span>
                    <input
                      id="expense-amount"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={form.amount}
                      onChange={(e) => updateField('amount', e.target.value)}
                      onBlur={() => handleBlur('amount')}
                      className={`h-11 w-full rounded-xl border bg-white pr-3.5 pl-[30px] text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none ${
                        errors.amount ? 'border-red-600 ring-3 ring-red-600/10' : 'border-[#d3e2e0]'
                      }`}
                      aria-invalid={Boolean(errors.amount)}
                    />
                  </div>
                  {errors.amount && (
                    <p className="m-0 text-xs font-medium text-red-600" role="alert">
                      {errors.amount}
                    </p>
                  )}
                </div>

                <ModernDatePicker
                  id="expense-date"
                  label="Transaction date"
                  value={form.transactionDate}
                  onChange={(val) => {
                    setTouched((prev) => ({ ...prev, transactionDate: true }))
                    updateField('transactionDate', val)
                  }}
                  error={errors.transactionDate}
                  required
                />

                <ModernSelect
                  id="expense-category-group"
                  label="Category group"
                  value={form.categoryGroup}
                  onChange={(val) => updateField('categoryGroup', val)}
                  options={EXPENSE_CATEGORY_GROUPS}
                  placeholder="Ungrouped"
                />

                <ModernSelect
                  id="expense-category"
                  label="Category"
                  value={form.category}
                  onChange={(val) => {
                    setTouched((prev) => ({ ...prev, category: true }))
                    updateField('category', val)
                  }}
                  options={categoryOptions}
                  placeholder="Select a category"
                  error={errors.category}
                  required
                />

                <ModernSelect
                  id="expense-subcategory"
                  label="Subcategory (optional)"
                  value={form.subcategory}
                  onChange={(val) => updateField('subcategory', val)}
                  options={subcategoryOptions}
                  placeholder={
                    form.category ? 'Select a subcategory' : 'Select a category first'
                  }
                  disabled={!form.category}
                />

                <ModernSelect
                  id="expense-payment-method"
                  label="Payment method"
                  value={form.paymentMethod}
                  onChange={(val) => {
                    setTouched((prev) => ({ ...prev, paymentMethod: true }))
                    updateField('paymentMethod', val)
                  }}
                  options={PAYMENT_METHODS}
                  placeholder="Select a payment method"
                  error={errors.paymentMethod}
                  required
                />

                <ModernSelect
                  id="expense-bank-account"
                  label="Paying bank account"
                  value={form.bankAccount}
                  onChange={(val) => {
                    setTouched((prev) => ({ ...prev, bankAccount: true }))
                    updateField('bankAccount', val)
                  }}
                  options={BANK_ACCOUNTS}
                  placeholder={
                    !form.paymentMethod
                      ? 'Select a payment method first'
                      : isCashPayment
                      ? 'Not required for cash payments'
                      : 'Select a bank account'
                  }
                  disabled={isBankDisabled}
                  error={errors.bankAccount}
                  helperText="Required for non-cash payments only."
                  required={!isCashPayment && Boolean(form.paymentMethod)}
                />
              </div>

              <div className="flex flex-col gap-[7px]">
                <label htmlFor="expense-description" className="text-[13px] font-semibold text-slate-900">
                  Description<span className="text-red-600" aria-hidden="true"> *</span>
                </label>
                <input
                  id="expense-description"
                  type="text"
                  placeholder="What did your organisation pay for?"
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  onBlur={() => handleBlur('description')}
                  className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none ${
                    errors.description ? 'border-red-600 ring-3 ring-red-600/10' : 'border-[#d3e2e0]'
                  }`}
                  aria-invalid={Boolean(errors.description)}
                />
                {errors.description && (
                  <p className="m-0 text-xs font-medium text-red-600" role="alert">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-x-5 gap-y-[18px] md:grid-cols-2">
                <div className="flex flex-col gap-[7px]">
                  <label htmlFor="expense-reference" className="text-[13px] font-semibold text-slate-900">
                    Payment reference (optional)
                  </label>
                  <input
                    id="expense-reference"
                    type="text"
                    placeholder="UPI, bank or receipt reference"
                    value={form.paymentReference}
                    onChange={(e) => updateField('paymentReference', e.target.value)}
                    onBlur={() => handleBlur('paymentReference')}
                    className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-[#9ec4bf] hover:bg-[#fcfefe] focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none ${
                      errors.paymentReference ? 'border-red-600 ring-3 ring-red-600/10' : 'border-[#d3e2e0]'
                    }`}
                    aria-invalid={Boolean(errors.paymentReference)}
                  />
                  {errors.paymentReference && (
                    <p className="m-0 text-xs font-medium text-red-600" role="alert">
                      {errors.paymentReference}
                    </p>
                  )}
                </div>

                <ModernSelect
                  id="expense-catalog-item"
                  label="Product or service (optional)"
                  value={form.catalogItem}
                  onChange={(val) => updateField('catalogItem', val)}
                  options={CATALOG_ITEMS}
                  placeholder="No catalog item"
                />
              </div>

              <div className="flex flex-col gap-[7px]">
                <label htmlFor="expense-document" className="text-[13px] font-semibold text-slate-900">
                  Supporting document (optional)
                </label>
                <div
                  className={`flex min-h-[46px] items-center justify-between gap-3 rounded-xl border bg-white px-3 py-1.5 transition-colors hover:border-[#9ec4bf] ${
                    errors.document ? 'border-red-600 ring-3 ring-red-600/10' : 'border-[#d3e2e0]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <input
                      ref={fileInputRef}
                      id="expense-document"
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      className="inline-flex h-8 cursor-pointer items-center whitespace-nowrap rounded-lg border border-[#d3e2e0] bg-[#f5faf9] px-3.5 text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#0f766e] hover:bg-[#edf7f6] hover:text-[#0d6e68]"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Choose File
                    </button>
                    <span
                      className={`truncate text-[13px] ${
                        !form.document ? 'text-slate-500' : 'text-slate-700'
                      }`}
                    >
                      {form.document
                        ? `${form.document.name} (${Math.ceil(form.document.size / 1024)} KB)`
                        : 'No file chosen'}
                    </span>
                  </div>

                  {form.document && (
                    <button
                      type="button"
                      className="shrink-0 cursor-pointer rounded-md border-none bg-transparent px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-red-100 hover:text-red-600"
                      onClick={handleClearFile}
                    >
                      Remove
                    </button>
                  )}
                </div>
                {errors.document ? (
                  <p className="m-0 text-xs font-medium text-red-600" role="alert">
                    {errors.document}
                  </p>
                ) : (
                  <p className="m-0 text-xs leading-snug text-slate-500">
                    One PDF, PNG, or JPG up to 512 KB. Only your company owner can download it.
                  </p>
                )}
              </div>
            </>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-6 text-sm font-semibold text-[#063d38] shadow-sm transition-all hover:brightness-97 active:translate-y-px"
            >
              {isRefund ? 'Save refund' : 'Save expense'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
