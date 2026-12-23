import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { BrandLogoIcon, NavIcon } from '../../components/layout/Icons'
import { ArrowRightIcon } from '../../components/catalog/CatalogIcons'

const ESSENTIALS = [
  { id: 'customers', label: 'Customer Book', icon: 'users', path: '/sales/customers' },
  { id: 'products', label: 'Products', icon: 'box', path: '/catalog/products' },
  { id: 'services', label: 'Services', icon: 'briefcase', path: '/catalog/services' },
]

function LockIcon() {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

function EyeIcon({ visible }) {
  return visible ? (
    <svg
      width={17}
      height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-6.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19" />
      <path d="m1 1 22 22" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    </svg>
  ) : (
    <svg
      width={17}
      height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function LoginPage({ onPreviewNavigate }) {
  const { signIn, enterPreview } = useAuth()

  const [mode, setMode] = useState('signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const isSignUp = mode === 'signup'

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmedEmail = email.trim()
    const trimmedName = fullName.trim()

    if (isSignUp && !trimmedName) {
      setError('Please enter your full name.')
      return
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (!password || password.length < 4) {
      setError('Password must be at least 4 characters.')
      return
    }

    setError('')
    signIn({
      email: trimmedEmail,
      name: isSignUp ? trimmedName : trimmedEmail.split('@')[0],
    })
  }

  const handlePreviewJump = (targetPath) => {
    enterPreview()
    if (targetPath) {
      onPreviewNavigate?.(targetPath)
    }
  }

  const toggleMode = () => {
    setMode((prev) => (prev === 'signin' ? 'signup' : 'signin'))
    setError('')
  }

  return (
            <div className="grid min-h-screen grid-cols-1 bg-white min-[921px]:grid-cols-2">
              <section className="relative flex flex-col justify-between bg-[linear-gradient(135deg,#76c8c6_0%,#88d0cc_46%,#a1d7d7_100%)] px-6 pt-7 pb-8 text-[#16252c] min-[921px]:px-14 min-[921px]:pt-9 min-[921px]:pb-[52px]">
                <div className="inline-flex items-center gap-[11px]">
                  <span className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] border border-white/52 bg-white/38 text-[#124f5d]">
                    <BrandLogoIcon />
                  </span>
                    <span className="text-[19px] font-bold tracking-[-0.02em] text-[#16252c]">
                      Ledgerline<span className="text-[#0d6e68]">.</span>
                    </span>
                </div>

                  <div className="my-auto max-w-[510px] pt-6 pb-0 min-[921px]:pt-8 min-[921px]:pb-3">
                    <span className="inline-flex items-center rounded-full border border-white/72 bg-white/62 px-3.5 py-[7px] text-[11px] font-bold tracking-[0.08em] text-[#124f5d]">
                      BUILT FOR INDIAN BUSINESSES
                    </span>

                      <h1 className="mt-6 mb-[18px] text-[clamp(34px,3.6vw,48px)] font-bold leading-[1.08] tracking-[-0.03em] text-[#16252c]">
                        A clearer view of
                        <br />
                        your business.
                      </h1>

                        <p className="mt-0 mb-6 text-[15.5px] leading-[1.55] text-[#213e44] min-[921px]:mb-[38px]">
                          Keep your company, customer records and catalog
                          <br />
                          together in one organized workspace.
                        </p>

                            <div className="rounded-[18px] border border-white/68 bg-[#f2fbfb]/48 px-5 pt-[18px] pb-2.5 backdrop-blur-[8px]">
                              <div className="flex items-center justify-between gap-3 pb-3">
                                <span className="text-sm font-semibold text-[#16252c]">
                                  Workspace essentials
                                </span>
                                <span className="rounded-full border border-[#124f5d]/12 bg-white/70 px-2.5 py-1 text-[10.5px] font-bold tracking-[0.06em] text-[#124f5d]">
                                  INDIA · INR
                                </span>
                              </div>

                                <ul className="m-0 list-none p-0">
                                  {ESSENTIALS.map((item) => (
                <li key={item.id} className="border-t border-[#124f5d]/10">
                  <button
                    type="button"
                    className="group flex w-full cursor-pointer items-center justify-between rounded-[10px] border-none bg-transparent px-1 py-3 text-[#16252c] transition-colors hover:bg-white/34"
                    onClick={() => handlePreviewJump(item.path)}
                  >
                    <span className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#124f5d]/10 bg-white/68 text-[#124f5d]">
                        <NavIcon name={item.icon} />
                      </span>
                      <span className="text-sm font-medium text-[#16252c]">
                        {item.label}
                      </span>
                    </span>
                    <span className="inline-flex text-[#124f5d] transition-transform duration-150 group-hover:translate-x-[3px]">
                      <ArrowRightIcon />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-7 mb-0 text-[13.5px] font-medium text-[#213e44]">
          Business essentials, without the clutter.
        </p>
      </section>

      <section className="flex items-center justify-center bg-white px-6 pt-9 pb-12 min-[921px]:px-8 min-[921px]:py-10">
        <div className="w-full max-w-[380px]">
          <button
            type="button"
            className="mb-6 inline-block cursor-pointer border-none bg-transparent p-0 text-[13.5px] font-semibold text-[#124f5d] no-underline hover:text-[#0f766e] hover:underline hover:underline-offset-4"
            onClick={() => handlePreviewJump('/overview')}
          >
            ← Back to accounts preview
          </button>

          <div className="mb-[18px] flex h-10 w-10 items-center justify-center rounded-[11px] border border-[#d8e7ea] bg-[#edf7f6] text-[#124f5d]">
            <LockIcon />
          </div>

          <h2 className="mt-0 mb-1.5 text-[28px] font-bold tracking-[-0.025em] text-slate-900">
            {isSignUp ? 'Create an account' : 'Welcome back'}
          </h2>
          <p className="mt-0 mb-6 text-sm text-slate-500">
            {isSignUp
              ? 'Set up your Ledgerline workspace.'
              : 'Sign in to your Ledgerline workspace.'}
          </p>

          <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
            {isSignUp && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-fullname"
                  className="text-[13px] font-semibold text-slate-700"
                >
                  Full name
                </label>
                <input
                  id="login-fullname"
                  type="text"
                  autoComplete="name"
                  className="h-11 w-full rounded-xl border border-[#9ab0ae] bg-white px-3.5 text-sm text-slate-900 outline-none transition-[border-color,box-shadow] focus:border-[#0f766e] focus:ring-[3px] focus:ring-[#0f766e]/12"
                  placeholder="Enter your name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value)
                    if (error) setError('')
                  }}
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-email"
                className="text-[13px] font-semibold text-slate-700"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className="h-11 w-full rounded-xl border border-[#9ab0ae] bg-white px-3.5 text-sm text-slate-900 outline-none transition-[border-color,box-shadow] focus:border-[#0f766e] focus:ring-[3px] focus:ring-[#0f766e]/12"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError('')
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-password"
                className="text-[13px] font-semibold text-slate-700"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  className="h-11 w-full rounded-xl border border-[#9ab0ae] bg-white pr-[42px] pl-3.5 text-sm text-slate-900 outline-none transition-[border-color,box-shadow] focus:border-[#0f766e] focus:ring-[3px] focus:ring-[#0f766e]/12"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                />
                <button
                  type="button"
                  className="absolute right-2.5 inline-flex cursor-pointer items-center justify-center rounded-lg border-none bg-transparent p-[5px] text-slate-500 hover:bg-[#f5faf9] hover:text-[#124f5d]"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
            </div>

            {error && <p className="-mt-1 mb-0 text-[13px] text-red-600">{error}</p>}

            <button
              type="submit"
              className="mt-1.5 h-11 w-full cursor-pointer rounded-full border border-[#124f5d]/28 bg-[linear-gradient(90deg,#74c7c2_0%,#9fdad7_100%)] text-sm font-semibold text-[#0b2e2c] transition-[filter,transform] hover:brightness-97 active:translate-y-px"
            >
              {isSignUp ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="mt-[22px] mb-0 text-[13.5px] text-slate-500">
            {isSignUp ? 'Already have an account?' : 'New to Ledgerline?'}{' '}
            <button
              type="button"
              className="cursor-pointer border-none bg-transparent p-0 text-[13.5px] font-bold text-[#124f5d] hover:underline"
              onClick={toggleMode}
            >
              {isSignUp ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        </div>
      </section>
    </div>
  )
}
