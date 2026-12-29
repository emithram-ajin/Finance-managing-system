import { useEffect } from 'react'

function CheckCircleIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="m8.5 12.2 2.4 2.4 4.8-5" />
    </svg>
  )
}

function AlertCircleIcon() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <line x1="12" y1="8" x2="12" y2="12.5" />
      <circle cx="12" cy="16" r="0.6" fill="currentColor" />
    </svg>
  )
}

const CONFIRM_STYLES = {
  teal: 'border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] text-[#063d38] hover:brightness-97',
  success:
    'border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] text-[#063d38] hover:brightness-97',
  danger:
    'border-red-700/30 bg-red-600 text-white hover:bg-red-700',
}

export function ConfirmModal({
  isOpen,
  variant = 'teal',
  eyebrow,
  title,
  description,
  children,
  error,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  hideCancel = false,
  isLoading = false,
  loadingLabel = 'Please wait...',
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) {
        onCancel?.()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isLoading, onCancel])

  if (!isOpen) return null

  const hasCustomBody = Boolean(children)
  const showCenteredBadge = !hasCustomBody && (variant === 'success' || variant === 'danger')

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/35 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isLoading) onCancel?.()
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-[500px] overflow-hidden rounded-[22px] border border-[#dceae8] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
        {showCenteredBadge ? (
          <div className="px-6 pt-7 pb-6 text-center">
            <div
              className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border ${
                variant === 'danger'
                  ? 'border-red-200 bg-red-50 text-red-600'
                  : 'border-[#bfe3de] bg-[#edf7f6] text-[#0f766e]'
              }`}
            >
              {variant === 'danger' ? <AlertCircleIcon /> : <CheckCircleIcon />}
            </div>
            {title && (
              <h3 className="m-0 text-[21px] font-bold text-slate-900">{title}</h3>
            )}
            {description && (
              <p className="m-0 mt-2 text-[14px] leading-relaxed text-slate-600">
                {description}
              </p>
            )}
            {error && (
              <div
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-left text-[13px] font-medium text-red-900"
                role="alert"
              >
                {error}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="border-b border-[#e3eceb] bg-[#f4faf9] px-6 py-4">
              {eyebrow && (
                <p className="m-0 text-[11px] font-bold tracking-[0.08em] text-[#0f766e] uppercase">
                  {eyebrow}
                </p>
              )}
              {title && (
                <h3 className={`m-0 text-[19px] font-bold text-slate-900 ${eyebrow ? 'mt-1' : ''}`}>
                  {title}
                </h3>
              )}
              {description && (
                <p className="m-0 mt-1 text-[13px] text-slate-500">{description}</p>
              )}
            </div>

            <div className="space-y-4 px-6 py-5">
              {error && (
                <div
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-900"
                  role="alert"
                >
                  {error}
                </div>
              )}
              {children}
            </div>
          </>
        )}

        <div
          className={`flex flex-col-reverse items-center gap-2.5 border-t border-[#e3eceb] bg-[#fafdfd] px-6 py-4 sm:flex-row ${
            showCenteredBadge ? 'justify-center' : 'justify-end'
          }`}
        >
          {!hideCancel && (
            <button
              type="button"
              disabled={isLoading}
              onClick={onCancel}
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-full border border-[#d3e2e0] bg-white px-5 text-[13px] font-semibold text-slate-700 transition hover:bg-[#f5faf9] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={`inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-full border px-5 text-[13px] font-semibold shadow-xs transition disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto ${
              CONFIRM_STYLES[variant] || CONFIRM_STYLES.teal
            }`}
          >
            {isLoading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
