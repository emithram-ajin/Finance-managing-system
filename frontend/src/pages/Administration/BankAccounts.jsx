import { useEffect, useState } from 'react'
import { sweetAlert } from '../../components/common/SweetAlert'
import {
  createBankAccount,
  deleteBankAccount,
  getBankAccounts,
  updateBankAccount,
} from '../../services/bankAccountService'

const STORAGE_KEY = 'ledgerline_bank_accounts_v1'

const INITIAL_ACCOUNTS = [
  { id: 'bank-1', bankName: 'hdfc', nickname: 'HDFC' },
  { id: 'bank-2', bankName: 'KOTAK MAHINDHRA', nickname: 'KOTAK' },
  { id: 'bank-3', bankName: 'South Indian', nickname: 'SIB' },
]

function loadBankAccounts() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_ACCOUNTS
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_ACCOUNTS
  } catch {
    return INITIAL_ACCOUNTS
  }
}

function saveBankAccounts(accounts) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts))
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function validateBankForm(
  { bankName, nickname },
  existingAccounts,
  excludeId = null
) {
  const nextErrors = {}
  const trimmedBank = String(bankName || '').trim()
  const trimmedNickname = String(nickname || '').trim()

  if (!trimmedBank) {
    nextErrors.bankName = 'Bank name is required.'
  } else if (trimmedBank.length < 2 || trimmedBank.length > 100) {
    nextErrors.bankName = 'Bank name must be between 2 and 100 characters.'
  } else if (/^\d+$/.test(trimmedBank)) {
    nextErrors.bankName = 'Enter a bank name, not an account number.'
  }

  if (trimmedNickname.length > 60) {
    nextErrors.nickname = 'Account nickname must be 60 characters or fewer.'
  }

  if (!nextErrors.bankName && !nextErrors.nickname) {
    const isDuplicate = existingAccounts.some(
      (item) =>
        (!excludeId || item.id !== excludeId) &&
        item.bankName.toLowerCase() === trimmedBank.toLowerCase() &&
        (item.nickname || '').toLowerCase() === trimmedNickname.toLowerCase()
    )
    if (isDuplicate) {
      nextErrors.bankName =
        'A bank account with this name and nickname already exists.'
    }
  }

  return nextErrors
}

function EditIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  )
}

const INPUT_BASE_CLASS =
  'h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-3 focus:ring-[#0f766e]/15'

const LABEL_CLASS = 'mb-[7px] block text-[13px] font-semibold text-slate-900'

const ICON_BTN_CLASS =
  'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#e3eceb] bg-white text-slate-600 transition-colors hover:border-[#cddfdc] hover:bg-[#f5faf9]'

export function BankAccountsPage() {
  const [accounts, setAccounts] = useState(loadBankAccounts)
  const [bankName, setBankName] = useState('')
  const [nickname, setNickname] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState({})
  const [saveMessage, setSaveMessage] = useState('')
  const [apiError, setApiError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const remote = await getBankAccounts()
        if (active && Array.isArray(remote)) {
          setAccounts(remote)
          saveBankAccounts(remote)
        }
      } catch (err) {
        if (active) {
          setApiError(err?.message || 'Unable to load bank accounts.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const resetForm = () => {
    setEditingId(null)
    setBankName('')
    setNickname('')
    setErrors({})
  }

  const handleStartEdit = (account) => {
    setEditingId(account.id)
    setBankName(account.bankName)
    setNickname(account.nickname || '')
    setErrors({})
    setSaveMessage('')
    setApiError('')
  }

  const handleDelete = async (account) => {
    const label = account.nickname
      ? `${account.bankName} · ${account.nickname}`
      : account.bankName

    const { isConfirmed } = await sweetAlert.confirm(
      'Delete bank account?',
      `Remove "${label}" from active accounts?`,
      'Delete'
    )
    if (!isConfirmed) return

    setApiError('')
    setSaveMessage('')
    try {
      await deleteBankAccount(account.id)
      const nextAccounts = accounts.filter((item) => item.id !== account.id)
      setAccounts(nextAccounts)
      saveBankAccounts(nextAccounts)
      if (editingId === account.id) {
        resetForm()
      }
      await sweetAlert.success('Deleted', `${account.bankName} has been removed.`)
    } catch (err) {
      const msg = err?.message || 'Unable to delete bank account.'
      setApiError(msg)
      await sweetAlert.error('Delete failed', msg)
    }
  }

  const handleBlur = (field) => {
    const nextErrors = validateBankForm({ bankName, nickname }, accounts, editingId)
    setErrors((prev) => ({ ...prev, [field]: nextErrors[field] || '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmedBank = bankName.trim()
    const trimmedNickname = nickname.trim()

    const nextErrors = validateBankForm(
      { bankName: trimmedBank, nickname: trimmedNickname },
      accounts,
      editingId
    )
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setSaveMessage('')
      return
    }

    setIsSaving(true)
    setApiError('')
    setSaveMessage('')
    try {
      if (editingId) {
        const updated = await updateBankAccount(editingId, {
          bankName: trimmedBank,
          nickname: trimmedNickname,
        })
        const nextAccount = updated || {
          id: editingId,
          bankName: trimmedBank,
          nickname: trimmedNickname,
        }
        const nextAccounts = accounts.map((item) =>
          item.id === editingId ? nextAccount : item
        )
        setAccounts(nextAccounts)
        saveBankAccounts(nextAccounts)
        resetForm()
        setSaveMessage('Bank account updated.')
        await sweetAlert.success('Updated', `${nextAccount.bankName} has been updated.`)
      } else {
        const created = await createBankAccount({
          bankName: trimmedBank,
          nickname: trimmedNickname,
        })
        const nextAccount = created || {
          id: `bank-${Date.now()}`,
          bankName: trimmedBank,
          nickname: trimmedNickname,
        }
        const nextAccounts = [...accounts, nextAccount]
        setAccounts(nextAccounts)
        saveBankAccounts(nextAccounts)
        resetForm()
        setSaveMessage('Bank account saved.')
        await sweetAlert.success('Saved', `${nextAccount.bankName} has been added.`)
      }
    } catch (err) {
      const msg = err?.message || 'Unable to save bank account.'
      setApiError(msg)
      await sweetAlert.error('Save failed', msg)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="mx-auto max-w-[1200px]">
      <header className="mb-5">
        <p className="m-0 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
          FY 2026–27 · INR
        </p>
        <h1 className="my-1.5 text-[31px] font-bold leading-[1.15] tracking-[-0.025em] text-slate-900">
          Bank accounts
        </h1>
      </header>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="rounded-[20px] border border-[#e3eceb] bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)] sm:p-6">
          <h2 className="m-0 text-[18px] font-semibold text-slate-900">
            {editingId ? 'Edit bank account' : 'Add a bank account'}
          </h2>
          <p className="mt-1.5 mb-5 text-[13.5px] leading-[1.45] text-slate-500">
            Use a nickname to distinguish accounts at the same bank. Do not enter
            account numbers or login details.
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="bank-name" className={LABEL_CLASS}>
                Bank name
              </label>
              <input
                id="bank-name"
                type="text"
                maxLength={100}
                value={bankName}
                placeholder="e.g. State Bank of India"
                onChange={(e) => {
                  setBankName(e.target.value)
                  if (errors.bankName) setErrors((prev) => ({ ...prev, bankName: '' }))
                  if (saveMessage) setSaveMessage('')
                  if (apiError) setApiError('')
                }}
                onBlur={() => handleBlur('bankName')}
                className={`${INPUT_BASE_CLASS} ${
                  errors.bankName
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-[#d3e2e0] focus:border-[#0f766e]'
                }`}
              />
              {errors.bankName && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">{errors.bankName}</p>
              )}
            </div>

            <div>
              <label htmlFor="account-nickname" className={LABEL_CLASS}>
                Account nickname (optional)
              </label>
              <input
                id="account-nickname"
                type="text"
                maxLength={60}
                value={nickname}
                placeholder="e.g. Operating account"
                onChange={(e) => {
                  setNickname(e.target.value)
                  if (errors.nickname) setErrors((prev) => ({ ...prev, nickname: '' }))
                  if (saveMessage) setSaveMessage('')
                  if (apiError) setApiError('')
                }}
                onBlur={() => handleBlur('nickname')}
                className={`${INPUT_BASE_CLASS} ${
                  errors.nickname
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-[#d3e2e0] focus:border-[#0f766e]'
                }`}
              />
              {errors.nickname && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">{errors.nickname}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-5 py-2.5 text-[13.5px] font-semibold text-[#0b2e2c] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[filter,transform] hover:brightness-97 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving
                  ? 'Saving...'
                  : editingId
                  ? 'Update bank account'
                  : 'Save bank account'}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-[#f5faf9]"
                >
                  Cancel
                </button>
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
          </form>
        </div>

        <div className="overflow-hidden rounded-[20px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
          <div className="px-6 pt-5 pb-4">
            <h2 className="m-0 text-[18px] font-semibold text-slate-900">
              Saved accounts
            </h2>
            <p className="mt-1 mb-0 text-[13.5px] text-slate-500">
              {isLoading
                ? 'Loading bank accounts...'
                : `${accounts.length} ${accounts.length === 1 ? 'account' : 'accounts'} available for transactions`}
            </p>
          </div>

          <ul className="m-0 list-none divide-y divide-[#edf3f2] border-t border-[#edf3f2] p-0">
            {accounts.length === 0 ? (
              <li className="px-6 py-4 text-[13.5px] text-slate-500">
                No bank accounts saved yet.
              </li>
            ) : (
              accounts.map((account) => (
                <li
                  key={account.id}
                  className="flex items-center justify-between gap-3 px-6 py-3.5"
                >
                  <span className="text-[14px] font-semibold text-slate-900">
                    {account.nickname
                      ? `${account.bankName} · ${account.nickname}`
                      : account.bankName}
                  </span>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Edit ${account.bankName}`}
                      onClick={() => handleStartEdit(account)}
                      className={ICON_BTN_CLASS}
                    >
                      <EditIcon />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${account.bankName}`}
                      onClick={() => handleDelete(account)}
                      className={`${ICON_BTN_CLASS} text-rose-500 hover:border-rose-200 hover:bg-rose-50`}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default BankAccountsPage
