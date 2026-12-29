import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { BrandLogoIcon } from '../../components/layout/Icons'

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

export function LoginPage({ onLoginSuccess }) {
  const { signIn } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedEmail = email.trim()

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      return
    }

    setError('')
    setIsSubmitting(true)

    try {
      await signIn({ email: trimmedEmail, password })
      onLoginSuccess?.()
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white min-[921px]:grid-cols-2">
      <section className="relative flex flex-col justify-between overflow-hidden bg-[linear-gradient(135deg,#76c8c6_0%,#88d0cc_46%,#a1d7d7_100%)] px-6 pt-7 pb-8 text-[#16252c] min-[921px]:px-14 min-[921px]:pt-10 min-[921px]:pb-11">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-[#0f766e]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(#124f5d_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.06]"
        />

        <div className="relative z-10 inline-flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/75 bg-gradient-to-br from-[#f3fefb] to-[#c9f6ec] shadow-xs">
            <BrandLogoIcon size={27} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[20px] font-extrabold tracking-[-0.03em] text-[#0f2236]">
              Esta
            </span>
            <span className="mt-0.5 text-[11px] font-semibold tracking-[0.03em] text-[#124f5d]">
              Accounts Manager
            </span>
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-[490px] py-10 min-[921px]:py-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/72 bg-white/62 px-3.5 py-[7px] text-[11px] font-bold tracking-[0.08em] text-[#124f5d] shadow-2xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0f766e]" />
            BUILT FOR INDIAN BUSINESSES
          </span>

          <h1 className="mt-7 mb-5 text-[clamp(36px,4vw,52px)] font-bold leading-[1.06] tracking-[-0.03em] text-[#16252c]">
            A clearer view of
            <br />
            your business.
          </h1>

          <p className="m-0 max-w-[420px] text-[16px] leading-[1.6] text-[#213e44]">
            Keep your company, customer records and catalog together in one
            organized workspace.
          </p>
        </div>

        <p className="relative z-10 m-0 text-[13.5px] font-medium text-[#213e44]">
          Business essentials, without the clutter.
        </p>
      </section>

      <section className="flex items-center justify-center bg-white px-6 py-12 min-[921px]:px-10">
        <div className="w-full max-w-[380px]">
          <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-[11px] border border-[#d8e7ea] bg-[#edf7f6] text-[#124f5d]">
            <LockIcon />
          </div>

          <h2 className="mt-0 mb-1.5 text-[28px] font-bold tracking-[-0.025em] text-slate-900">
            Welcome back
          </h2>
          <p className="mt-0 mb-7 text-sm text-slate-500">
            Sign in to your Esta workspace.
          </p>

          <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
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
                disabled={isSubmitting}
                className="h-11 w-full rounded-xl border border-[#9ab0ae] bg-white px-3.5 text-sm text-slate-900 outline-none transition-[border-color,box-shadow] focus:border-[#0f766e] focus:ring-[3px] focus:ring-[#0f766e]/12 disabled:opacity-60"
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
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-[#9ab0ae] bg-white pr-[42px] pl-3.5 text-sm text-slate-900 outline-none transition-[border-color,box-shadow] focus:border-[#0f766e] focus:ring-[3px] focus:ring-[#0f766e]/12 disabled:opacity-60"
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

            {error && (
              <p className="-mt-1 mb-0 text-[13px] font-medium text-red-600" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-1.5 h-11 w-full cursor-pointer rounded-full border border-[#124f5d]/28 bg-[linear-gradient(90deg,#74c7c2_0%,#9fdad7_100%)] text-sm font-semibold text-[#0b2e2c] transition-[filter,transform] hover:brightness-97 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 mb-0 text-[12.5px] text-slate-500">
            Accounts are provisioned by your workspace administrator.
          </p>
        </div >
      </section >
    </div >
  )
}
