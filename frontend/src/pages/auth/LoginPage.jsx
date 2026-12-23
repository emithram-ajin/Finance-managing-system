import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { BrandLogoIcon, NavIcon } from '../../components/layout/Icons'
import { ArrowRightIcon } from '../../components/catalog/CatalogIcons'
import './LoginPage.css'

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
    <div className="login-page">
      <section className="login-hero">
        <div className="login-hero__brand">
          <span className="login-hero__logo">
            <BrandLogoIcon />
          </span>
          <span className="login-hero__brand-name">
            Ledgerline<span className="login-hero__brand-dot">.</span>
          </span>
        </div>

        <div className="login-hero__content">
          <span className="login-hero__pill">BUILT FOR INDIAN BUSINESSES</span>

          <h1 className="login-hero__title">
            A clearer view of
            <br />
            your business.
          </h1>

          <p className="login-hero__subtitle">
            Keep your company, customer records and catalog
            <br />
            together in one organized workspace.
          </p>

          <div className="login-essentials">
            <div className="login-essentials__header">
              <span className="login-essentials__title">Workspace essentials</span>
              <span className="login-essentials__badge">INDIA · INR</span>
            </div>

            <ul className="login-essentials__list">
              {ESSENTIALS.map((item) => (
                <li key={item.id} className="login-essentials__item">
                  <button
                    type="button"
                    className="login-essentials__btn"
                    onClick={() => handlePreviewJump(item.path)}
                  >
                    <span className="login-essentials__left">
                      <span className="login-essentials__icon">
                        <NavIcon name={item.icon} />
                      </span>
                      <span className="login-essentials__label">{item.label}</span>
                    </span>
                    <span className="login-essentials__arrow">
                      <ArrowRightIcon />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="login-hero__footer">Business essentials, without the clutter.</p>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          {/* <button
            type="button"
            className="login-back-link"
            onClick={() => handlePreviewJump('/overview')}
          >
            ← Back to accounts preview
          </button> */}

          <div className="login-lock-badge">
            <LockIcon />
          </div>

          <h2 className="login-heading">
            {isSignUp ? 'Create an account' : 'Welcome back'}
          </h2>
          <p className="login-subheading">
            {isSignUp
              ? 'Set up your Ledgerline workspace.'
              : 'Sign in to your Ledgerline workspace.'}
          </p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {isSignUp && (
              <div className="login-field">
                <label htmlFor="login-fullname" className="login-field__label">
                  Full name
                </label>
                <input
                  id="login-fullname"
                  type="text"
                  autoComplete="name"
                  className="login-field__input"
                  placeholder="Enter your name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value)
                    if (error) setError('')
                  }}
                />
              </div>
            )}

            <div className="login-field">
              <label htmlFor="login-email" className="login-field__label">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className="login-field__input"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError('')
                }}
              />
            </div>

            <div className="login-field">
              <label htmlFor="login-password" className="login-field__label">
                Password
              </label>
              <div className="login-password-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  className="login-field__input login-field__input--password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
            </div>

            {error && <p className="login-error">{error}</p>}

            <button type="submit" className="login-submit-btn">
              {isSignUp ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="login-switch">
            {isSignUp ? 'Already have an account?' : 'New to Ledgerline?'}{' '}
            <button
              type="button"
              className="login-switch__btn"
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
