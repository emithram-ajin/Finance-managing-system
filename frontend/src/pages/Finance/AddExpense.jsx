import { useEffect, useMemo, useRef, useState } from 'react'
import { ModernDatePicker } from '../../components/ui/ModernDatePicker'
import { ModernSelect } from '../../components/ui/ModernSelect'
import { getBankAccounts } from '../../services/bankAccountService'
import { getCategories } from '../../services/categoryService'

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank Transfer (NEFT / RTGS / IMPS)' },
  { value: 'card', label: 'Card (Debit / Credit)' },
  { value: 'cheque', label: 'Cheque' },
]

const CATALOG_ITEMS = [{ value: '', label: 'No catalog item' }]

const CUSTOMERS = [
  { value: 'Acme Corporation', label: 'Acme Corporation' },
  { value: 'Horizon Retail Pvt Ltd', label: 'Horizon Retail Pvt Ltd' },
  { value: 'Nova Labs India', label: 'Nova Labs India' },
]

const MAX_FILE_BYTES = 512 * 1024
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg']

function getTodayISO() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

const INITIAL_FORM = {
  customer: '',
  amount: '',
  transactionDate: getTodayISO(),
  categoryGroup: '',
  category: '',
  subcategory: '',
  paymentMethod: '',
  bankAccount: '',
  description: '',
  paymentReference: '',
  catalogItem: '',
  document: null,
}

function buildFormSnapshot(form) {
  return JSON.stringify({
    customer: form.customer || '',
    amount: String(form.amount ?? '').trim(),
    transactionDate: form.transactionDate || '',
    categoryGroup: form.categoryGroup || '',
    category: form.category || '',
    subcategory: form.subcategory || '',
    paymentMethod: form.paymentMethod || '',
    bankAccount: form.bankAccount || '',
    description: String(form.description ?? '').trim(),
    paymentReference: String(form.paymentReference ?? '').trim(),
    catalogItem: form.catalogItem || '',
    hasDocument: Boolean(form.document),
  })
}

export default function AddExpense({
  mode = 'expense',
  onNavigate,
  onAddExpense,
  onUpdateExpense,
  onDirtyChange,
  editingEntry = null,
}) {
  const isRefund = mode === 'refund'
  const isEditing = !isRefund && Boolean(editingEntry?.id)
  const initialValues = useMemo(
    () =>
      isEditing
        ? {
            customer: '',
            amount: String(editingEntry.amount ?? ''),
            transactionDate: editingEntry.date || getTodayISO(),
            categoryGroup: editingEntry.categoryGroupId || '',
            category: editingEntry.categoryId || '',
            subcategory: editingEntry.subcategoryId || '',
            paymentMethod: editingEntry.paymentMethodKey || '',
            bankAccount: editingEntry.bankAccountId || '',
            description: editingEntry.description || '',
            paymentReference: editingEntry.paymentReference || '',
            catalogItem: editingEntry.productOrService || '',
            document: null,
          }
        : INITIAL_FORM,
    [isEditing, editingEntry]
  )
  const [form, setForm] = useState(initialValues)
  const [baselineSnapshot, setBaselineSnapshot] = useState(() =>
    buildFormSnapshot(initialValues)
  )
  const isDirty = isEditing && buildFormSnapshot(form) !== baselineSnapshot

  useEffect(() => {
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])

  useEffect(() => {
    return () => {
      onDirtyChange?.(false)
    }
  }, [onDirtyChange])
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitBanner, setSubmitBanner] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [categoryGroups, setCategoryGroups] = useState([])
  const [bankAccounts, setBankAccounts] = useState([])
  const [isLoadingOptions, setIsLoadingOptions] = useState(true)
  const fileInputRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    async function loadOptions() {
      try {
        const [cats, accounts] = await Promise.all([
          getCategories(),
          getBankAccounts(),
        ])
        if (cancelled) return
        const expenseGroups = cats?.expenses || []
        setCategoryGroups(expenseGroups)
        setBankAccounts(accounts || [])
        if (!isEditing && !isRefund && expenseGroups.length > 0) {
          setForm((prev) =>
            prev.categoryGroup ? prev : { ...prev, categoryGroup: expenseGroups[0].id }
          )
        }
      } catch (err) {
        if (!cancelled) {
          setSubmitBanner({
            type: 'error',
            message: err.message || 'Unable to load categories or bank accounts.',
          })
        }
      } finally {
        if (!cancelled) setIsLoadingOptions(false)
      }
    }

    loadOptions()
    return () => {
      cancelled = true
    }
  }, [isEditing, isRefund])

  const groupOptions = useMemo(
    () =>
      categoryGroups.map((group) => ({
        value: group.id,
        label: group.name,
      })),
    [categoryGroups]
  )

  const selectedGroup = useMemo(
    () => categoryGroups.find((g) => g.id === form.categoryGroup) || null,
    [categoryGroups, form.categoryGroup]
  )

  const categoryOptions = useMemo(
    () =>
      (selectedGroup?.categories || []).map((cat) => ({
        value: cat.id,
        label: cat.name,
      })),
    [selectedGroup]
  )

  const selectedCategory = useMemo(
    () =>
      (selectedGroup?.categories || []).find((cat) => cat.id === form.category) ||
      null,
    [selectedGroup, form.category]
  )

  const subcategoryOptions = useMemo(
    () =>
      (selectedCategory?.subcategoryItems || []).map((sub) => ({
        value: sub.id,
        label: sub.name,
      })),
    [selectedCategory]
  )

  const bankAccountOptions = useMemo(
    () =>
      bankAccounts.map((acc) => ({
        value: acc.id,
        label: acc.bankName,
        sublabel: acc.nickname || '',
      })),
    [bankAccounts]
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
      case 'categoryGroup':
        if (!isRefund && !value) return 'Please select a category group.'
        return ''
      case 'category':
        if (!isRefund && !value) return 'Please select a category.'
        return ''
      case 'subcategory':
        if (!isRefund && !value) return 'Please select a subcategory.'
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
        const nextGroup = categoryGroups.find((g) => g.id === value)
        const validCats = nextGroup?.categories || []
        if (!validCats.some((c) => c.id === prev.category)) {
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

  const handleSubmit = async (e) => {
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
          'categoryGroup',
          'category',
          'subcategory',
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

    const payload = isRefund
      ? {
          isRefund: true,
          customer: form.customer,
          refundAmount: Number(form.amount).toFixed(2),
          transactionDate: form.transactionDate,
          paymentMethod: form.paymentMethod,
          payingBankAccount: isCashPayment ? null : form.bankAccount || null,
          refundReason: form.description.trim(),
          paymentReference: form.paymentReference.trim(),
        }
      : {
          amount: Number(form.amount).toFixed(2),
          transactionDate: form.transactionDate,
          categoryGroup: form.categoryGroup,
          category: form.category,
          subcategory: form.subcategory,
          paymentMethod: form.paymentMethod,
          payingBankAccount: isCashPayment ? null : form.bankAccount || null,
          description: form.description.trim(),
          paymentReference: form.paymentReference.trim(),
          productOrService: form.catalogItem || null,
          bdo: null,
          document: '',
        }

    setIsSubmitting(true)
    setSubmitBanner(null)

    try {
      if (isEditing && onUpdateExpense) {
        await onUpdateExpense(editingEntry.id, payload)
        setBaselineSnapshot(buildFormSnapshot(form))
        setSubmitBanner({
          type: 'success',
          message: `Expense updated to INR ${Number(form.amount).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}.`,
        })
      } else if (onAddExpense) {
        await onAddExpense(payload)
        setSubmitBanner({
          type: 'success',
          message: `${isRefund ? 'Customer refund' : 'Expense'} of INR ${Number(
            form.amount
          ).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} recorded successfully.`,
        })
        setForm({
          ...INITIAL_FORM,
          categoryGroup: isRefund ? '' : form.categoryGroup || categoryGroups[0]?.id || '',
        })
        setTouched({})
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      }
    } catch (err) {
      setSubmitBanner({
        type: 'error',
        message: err.message || `Unable to save ${isRefund ? 'refund' : 'expense'}.`,
      })
    } finally {
      setIsSubmitting(false)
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
            {isRefund ? 'Expense refund' : isEditing ? 'Edit expense' : 'Add expense'}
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
                  options={bankAccountOptions}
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
                  required
                  value={form.categoryGroup}
                  onChange={(val) => updateField('categoryGroup', val)}
                  options={groupOptions}
                  disabled={isLoadingOptions}
                  placeholder={isLoadingOptions ? 'Loading groups...' : 'Select a group'}
                  error={errors.categoryGroup}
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
                  label="Subcategory"
                  required
                  value={form.subcategory}
                  onChange={(val) => updateField('subcategory', val)}
                  options={subcategoryOptions}
                  placeholder={
                    !form.category
                      ? 'Select a category first'
                      : subcategoryOptions.length === 0
                      ? 'No subcategories found'
                      : 'Select a subcategory'
                  }
                  disabled={!form.category || subcategoryOptions.length === 0}
                  error={errors.subcategory}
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
                  options={bankAccountOptions}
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
              disabled={isSubmitting || isLoadingOptions || (isEditing && !isDirty)}
              className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-6 text-sm font-semibold text-[#063d38] shadow-sm transition-all hover:brightness-97 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? 'Saving...'
                : isRefund
                  ? 'Save refund'
                  : isEditing
                    ? 'Save changes'
                    : 'Save expense'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
