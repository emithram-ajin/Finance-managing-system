import { useState } from 'react'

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

const INPUT_BASE_CLASS =
  'h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-3 focus:ring-[#0f766e]/15'

const LABEL_CLASS = 'mb-[7px] block text-[13px] font-semibold text-slate-900'

export function BankAccountsPage() {
  const [accounts, setAccounts] = useState(loadBankAccounts)
  const [bankName, setBankName] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmedBank = bankName.trim()
    const trimmedNickname = nickname.trim()

    if (!trimmedBank) {
      setError('Bank name is required.')
      return
    }

    const nextAccount = {
      id: `bank-${Date.now()}`,
      bankName: trimmedBank,
      nickname: trimmedNickname,
    }

    const nextAccounts = [...accounts, nextAccount]
    setAccounts(nextAccounts)
    saveBankAccounts(nextAccounts)
    setBankName('')
    setNickname('')
    setError('')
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
            Add a bank account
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
                value={bankName}
                placeholder="e.g. State Bank of India"
                onChange={(e) => {
                  setBankName(e.target.value)
                  if (error) setError('')
                }}
                className={`${INPUT_BASE_CLASS} ${
                  error
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-[#d3e2e0] focus:border-[#0f766e]'
                }`}
              />
              {error && (
                <p className="mt-1 mb-0 text-[12px] text-rose-600">{error}</p>
              )}
            </div>

            <div>
              <label htmlFor="account-nickname" className={LABEL_CLASS}>
                Account nickname (optional)
              </label>
              <input
                id="account-nickname"
                type="text"
                value={nickname}
                placeholder="e.g. Operating account"
                onChange={(e) => setNickname(e.target.value)}
                className={`${INPUT_BASE_CLASS} border-[#d3e2e0] focus:border-[#0f766e]`}
              />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-5 py-2.5 text-[13.5px] font-semibold text-[#0b2e2c] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[filter,transform] hover:brightness-97 active:translate-y-px"
              >
                Save bank account
              </button>
            </div>
          </form>
        </div>

        <div className="overflow-hidden rounded-[20px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
          <div className="px-6 pt-5 pb-4">
            <h2 className="m-0 text-[18px] font-semibold text-slate-900">
              Saved accounts
            </h2>
            <p className="mt-1 mb-0 text-[13.5px] text-slate-500">
              {accounts.length} {accounts.length === 1 ? 'account' : 'accounts'}{' '}
              available for transactions
            </p>
          </div>

          <ul className="m-0 list-none divide-y divide-[#edf3f2] border-t border-[#edf3f2] p-0">
            {accounts.map((account) => (
              <li
                key={account.id}
                className="px-6 py-4 text-[14px] font-semibold text-slate-900"
              >
                {account.nickname
                  ? `${account.bankName} · ${account.nickname}`
                  : account.bankName}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default BankAccountsPage
