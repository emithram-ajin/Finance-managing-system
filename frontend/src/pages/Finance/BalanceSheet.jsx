import { useCallback, useEffect, useState } from 'react'
import { ConfirmModal } from '../../components/common/ConfirmModal'
import { ModernDatePicker } from '../../components/ui/ModernDatePicker'
import { useAuth } from '../../context/AuthContext'
import {
  closeBalanceSheetDay,
  getDailyBalanceSheet,
  reopenBalanceSheetDay,
} from '../../services/balanceSheetService'
import { formatDate, formatINR } from '../../utils/formatters'

function getTodayIST() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function shiftISO(iso, deltaDays) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays))
  const ny = dt.getUTCFullYear()
  const nm = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const nd = String(dt.getUTCDate()).padStart(2, '0')
  return `${ny}-${nm}-${nd}`
}

function formatDateTimeIST(iso) {
  if (!iso) return ''
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return ''
  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(dt)
  return `${formatDate(dt)} at ${time}`
}

export default function BalanceSheet() {
  const { isSuperadmin, hasPermission } = useAuth()
  const canCloseDay = hasPermission('recordIncomeExpenses')
  const canReopenDay = isSuperadmin

  const [selectedDate, setSelectedDate] = useState(getTodayIST)
  const [pickerDate, setPickerDate] = useState(getTodayIST)
  const [sheet, setSheet] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [closeModalOpen, setCloseModalOpen] = useState(false)
  const [closeNote, setCloseNote] = useState('')
  const [reopenModalOpen, setReopenModalOpen] = useState(false)
  const [reopenReason, setReopenReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState('')

  const fetchSheet = useCallback(async (date) => {
    setIsLoading(true)
    setLoadError('')
    try {
      const data = await getDailyBalanceSheet(date)
      setSheet(data)
    } catch (err) {
      setLoadError(err.message || 'Unable to load balance sheet.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await getDailyBalanceSheet(selectedDate)
        if (!cancelled) {
          setSheet(data)
          setLoadError('')
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err.message || 'Unable to load balance sheet.')
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [selectedDate])

  const handleSelectDate = (iso) => {
    if (!iso) return
    setIsLoading(true)
    setSelectedDate(iso)
    setPickerDate(iso)
  }

  const handleConfirmCloseDay = async () => {
    setActionLoading(true)
    setActionError('')
    try {
      await closeBalanceSheetDay({ date: selectedDate, note: closeNote.trim() })
      setCloseModalOpen(false)
      setCloseNote('')
      await fetchSheet(selectedDate)
    } catch (err) {
      setActionError(err.message || 'Unable to close this day.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleConfirmReopenDay = async () => {
    setActionLoading(true)
    setActionError('')
    try {
      await reopenBalanceSheetDay({ date: selectedDate, reason: reopenReason.trim() })
      setReopenModalOpen(false)
      setReopenReason('')
      await fetchSheet(selectedDate)
    } catch (err) {
      setActionError(err.message || 'Unable to reopen this day.')
    } finally {
      setActionLoading(false)
    }
  }

  const summary = sheet?.summary || {
    openingBalance: 0,
    incomeTotal: 0,
    expenseTotal: 0,
    refundTotal: 0,
    difference: 0,
    closingBalance: 0,
    cashClosingBalance: 0,
    bankClosingBalance: 0,
    entryCount: 0,
  }
  const weekStrip = sheet?.weekStrip || []
  const incomeEntries = sheet?.incomeEntries || []
  const expenseEntries = sheet?.expenseEntries || []
  const isDayClosed = Boolean(sheet?.isClosed)
  const closeout = sheet?.closeout || null
  const combinedOut = summary.expenseTotal + summary.refundTotal

  return (
    <div className="mx-auto w-full max-w-[1400px] pb-8">
      <header className="mb-[22px]">
        <p className="m-0 mb-1.5 text-xs font-bold tracking-[0.08em] text-[#0f766e] uppercase">
          FY 2026–27 · INR
        </p>
        <h1 className="m-0 text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-slate-900">
          Balance sheet
        </h1>
      </header>

      <section
        className="mb-[18px] rounded-[18px] border border-[#e3eceb] bg-white p-[18px] shadow-[0_4px_20px_rgba(15,23,42,0.03)] sm:p-6"
        aria-labelledby="daily-closeout-heading"
      >
        <h2 id="daily-closeout-heading" className="m-0 mb-1.5 text-xl font-semibold text-slate-900">
          Daily cash closeout
        </h2>
        <p className="m-0 mb-[18px] text-sm leading-relaxed text-slate-500">
          Balances reflect recorded manual income, expenses, and refunds paid, starting from zero.
          They do not include bank opening balances, invoice receipts or payroll. Dates use India time (IST).
        </p>

        <label htmlFor="bs-date-picker" className="mb-2 block text-[13px] font-semibold text-slate-900">
          Select date
        </label>
        <div className="mb-[18px] flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-[175px]">
            <ModernDatePicker
              id="bs-date-picker"
              value={pickerDate}
              onChange={(val) => {
                setPickerDate(val)
                setSelectedDate(val)
              }}
            />
          </div>

          <button
            type="button"
            className="inline-flex h-[42px] cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#d3e2e0] bg-white px-[18px] text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e]"
            onClick={() => handleSelectDate(pickerDate)}
          >
            View day
          </button>

          <button
            type="button"
            className="inline-flex h-[42px] cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#d3e2e0] bg-white px-[18px] text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e]"
            onClick={() => handleSelectDate(getTodayIST())}
          >
            Today
          </button>

          <button
            type="button"
            className="inline-flex h-[42px] cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#d3e2e0] bg-white px-[18px] text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e]"
            onClick={() => handleSelectDate(shiftISO(getTodayIST(), -1))}
          >
            Yesterday
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {weekStrip.map((day) => {
            const isSelected = day.date === selectedDate
            return (
              <button
                key={day.date}
                type="button"
                className={`flex cursor-pointer flex-col items-start gap-1 rounded-[14px] border px-3.5 py-3 text-left transition-colors ${
                  isSelected
                    ? 'border-[#0f766e] bg-[#f4faf9]'
                    : 'border-[#e3eceb] bg-white hover:border-[#9ec4bf] hover:bg-[#f8fbfb]'
                }`}
                onClick={() => handleSelectDate(day.date)}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-[13px] font-semibold text-slate-900 tabular-nums">
                    {formatDate(day.date)}
                  </span>
                  {day.isClosed && (
                    <span
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#e0f2ef] text-[9px] font-bold text-[#0d6e68]"
                      title="Day closed"
                    >
                      ✓
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500">
                  {day.count === 0
                    ? 'No entries'
                    : `${day.count} ${day.count === 1 ? 'entry' : 'entries'}`}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {loadError && (
        <div
          className="mb-[18px] rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
          role="alert"
        >
          {loadError}
        </div>
      )}

      <section
        className="mb-[18px] rounded-[18px] border border-[#e3eceb] bg-white p-[18px] shadow-[0_4px_20px_rgba(15,23,42,0.03)] sm:p-6"
        aria-labelledby="selected-date-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="selected-date-heading" className="m-0 text-xl font-semibold text-slate-900 tabular-nums">
            {formatDate(selectedDate)}
          </h2>
          {isLoading && (
            <span className="text-xs font-medium text-slate-500">Refreshing...</span>
          )}
        </div>

        <div className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="flex flex-col gap-1.5 rounded-[14px] bg-[#f2f8f7] px-[18px] py-4">
            <span className="text-[13px] text-slate-700">Opening balance</span>
            <span className="text-lg font-bold text-slate-900 tabular-nums">
              {formatINR(summary.openingBalance)}
            </span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-[14px] bg-[#f2f8f7] px-[18px] py-4">
            <span className="text-[13px] text-slate-700">Income</span>
            <span className="text-lg font-bold text-[#0d6e68] tabular-nums">
              {formatINR(summary.incomeTotal)}
            </span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-[14px] bg-[#f2f8f7] px-[18px] py-4">
            <span className="text-[13px] text-slate-700">Expenses &amp; refunds</span>
            <span className="text-lg font-bold text-[#be123c] tabular-nums">
              {formatINR(combinedOut)}
            </span>
            {summary.refundTotal > 0 && (
              <span className="text-[11px] text-slate-500 tabular-nums">
                Includes {formatINR(summary.refundTotal)} refunds
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5 rounded-[14px] bg-[#f2f8f7] px-[18px] py-4">
            <span className="text-[13px] text-slate-700">Difference</span>
            <span className="text-lg font-bold text-slate-900 tabular-nums">
              {formatINR(summary.difference)}
            </span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-[14px] bg-[#e9f6f3] px-[18px] py-4">
            <span className="text-[13px] font-medium text-[#0d6e68]">Closing balance</span>
            <span className="text-lg font-bold text-[#0b2e2c] tabular-nums">
              {formatINR(summary.closingBalance)}
            </span>
          </div>
        </div>

        {/* Cash vs Bank Split */}
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-[14px] border border-[#e3eceb] bg-[#fafdfd] px-4 py-3">
            <div>
              <div className="text-[12.5px] font-semibold text-slate-700">Cash closing balance</div>
              <div className="text-[11.5px] text-slate-500">Physical cash entries only</div>
            </div>
            <span className="text-[16px] font-bold text-slate-900 tabular-nums">
              {formatINR(summary.cashClosingBalance)}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-[14px] border border-[#e3eceb] bg-[#fafdfd] px-4 py-3">
            <div>
              <div className="text-[12.5px] font-semibold text-slate-700">Bank / Digital closing balance</div>
              <div className="text-[11.5px] text-slate-500">UPI, transfer, card &amp; cheque</div>
            </div>
            <span className="text-[16px] font-bold text-slate-900 tabular-nums">
              {formatINR(summary.bankClosingBalance)}
            </span>
          </div>
        </div>

        <p className="m-0 mb-3.5 text-[13px] text-slate-500">
          {summary.entryCount === 0
            ? 'No entries for this date.'
            : `${summary.entryCount} ${summary.entryCount === 1 ? 'entry' : 'entries'} for this date.`}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {!isDayClosed && canCloseDay && (
            <button
              type="button"
              disabled={isLoading}
              className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e]/35 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-[20px] text-[13px] font-semibold text-[#063d38] shadow-xs transition hover:brightness-97 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => {
                setActionError('')
                setCloseModalOpen(true)
              }}
            >
              Close day
            </button>
          )}

          {isDayClosed && canReopenDay && (
            <button
              type="button"
              disabled={isLoading}
              className="inline-flex h-[42px] cursor-pointer items-center justify-center rounded-full border border-[#0f766e] bg-[#edf7f6] px-[20px] text-[13px] font-semibold text-[#0d6e68] transition hover:bg-[#e1f2ef] disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => {
                setActionError('')
                setReopenModalOpen(true)
              }}
            >
              Reopen day
            </button>
          )}

          {isDayClosed && (
            <span className="rounded-full bg-[#edf7f6] px-3 py-1 text-xs font-semibold text-[#0d6e68]">
              Day closed
              {closeout?.closedByName ? ` by ${closeout.closedByName}` : ''}
              {closeout?.closedAt ? ` · ${formatDateTimeIST(closeout.closedAt)}` : ''}
            </span>
          )}
        </div>

        {isDayClosed && closeout?.note && (
          <p className="m-0 mt-3 rounded-xl border border-[#e3eceb] bg-[#fafdfd] px-3.5 py-2.5 text-[13px] text-slate-600">
            <strong className="font-semibold text-slate-800">Closing note:</strong> {closeout.note}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2">
        <section
          className="overflow-hidden rounded-[18px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
          aria-label="Income entries for selected date"
        >
          <div className="flex items-center justify-between bg-[#e9f6f0] px-5 py-4 text-[17px] font-semibold text-[#0d6e68]">
            <span>Income entries</span>
            <span className="tabular-nums">{formatINR(summary.incomeTotal)}</span>
          </div>
          <div className="px-5 py-[18px]">
            {incomeEntries.length === 0 ? (
              <p className="m-0 text-[13px] text-slate-500">No income entries for this date.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {incomeEntries.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 border-b border-[#e3eceb] pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{entry.description}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {entry.category} · {entry.paymentMethod}
                      </div>
                    </div>
                    <span className="whitespace-nowrap text-sm font-semibold text-[#0f766e] tabular-nums">
                      {formatINR(entry.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section
          className="overflow-hidden rounded-[18px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
          aria-label="Expense and refund entries for selected date"
        >
          <div className="flex items-center justify-between bg-[#fdf0f2] px-5 py-4 text-[17px] font-semibold text-[#be123c]">
            <span>Expense &amp; refund entries</span>
            <span className="tabular-nums">{formatINR(combinedOut)}</span>
          </div>
          <div className="px-5 py-[18px]">
            {expenseEntries.length === 0 ? (
              <p className="m-0 text-[13px] text-slate-500">No expense entries for this date.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {expenseEntries.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 border-b border-[#e3eceb] pb-2.5 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{entry.description}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {entry.category} · {entry.paymentMethod}
                      </div>
                    </div>
                    <span className="whitespace-nowrap text-sm font-semibold text-[#be123c] tabular-nums">
                      {formatINR(entry.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Close Day Modal */}
      <ConfirmModal
        isOpen={closeModalOpen}
        variant="teal"
        eyebrow="Daily closeout"
        title={`Close ${formatDate(selectedDate)}?`}
        description="Once closed, income, expense, and refund entries on this date will be locked until reopened by a Superadmin."
        error={actionError}
        cancelLabel="Cancel"
        confirmLabel="Confirm & close day"
        loadingLabel="Closing..."
        isLoading={actionLoading}
        onCancel={() => {
          setCloseModalOpen(false)
          setActionError('')
        }}
        onConfirm={handleConfirmCloseDay}
      >
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#e3eceb] bg-[#fafdfd] p-4 text-[13px]">
          <div>
            <div className="text-slate-500">Opening</div>
            <div className="mt-0.5 font-bold text-slate-900 tabular-nums">
              {formatINR(summary.openingBalance)}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Closing</div>
            <div className="mt-0.5 font-bold text-[#0d6e68] tabular-nums">
              {formatINR(summary.closingBalance)}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Cash closing</div>
            <div className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {formatINR(summary.cashClosingBalance)}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Bank / Digital</div>
            <div className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {formatINR(summary.bankClosingBalance)}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="bs-close-note" className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">
            Closing note (optional)
          </label>
          <textarea
            id="bs-close-note"
            rows={2}
            maxLength={500}
            value={closeNote}
            onChange={(e) => setCloseNote(e.target.value)}
            placeholder="e.g. Verified cash drawer & bank statement."
            className="w-full rounded-xl border border-[#d3e2e0] bg-white px-3.5 py-2.5 text-[13.5px] text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15"
          />
        </div>
      </ConfirmModal>

      {/* Reopen Day Modal */}
      <ConfirmModal
        isOpen={reopenModalOpen}
        variant="danger"
        eyebrow="Reopen closed day"
        title={`Reopen ${formatDate(selectedDate)}?`}
        description="Reopening allows adding, editing, and deleting entries for this date again."
        error={actionError}
        cancelLabel="Cancel"
        confirmLabel="Reopen day"
        loadingLabel="Reopening..."
        isLoading={actionLoading}
        onCancel={() => {
          setReopenModalOpen(false)
          setActionError('')
        }}
        onConfirm={handleConfirmReopenDay}
      >
        <div>
          <label htmlFor="bs-reopen-reason" className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">
            Reason for reopening (optional)
          </label>
          <textarea
            id="bs-reopen-reason"
            rows={2}
            maxLength={500}
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="e.g. Missing receipt entry to add."
            className="w-full rounded-xl border border-[#d3e2e0] bg-white px-3.5 py-2.5 text-[13.5px] text-slate-900 outline-none transition focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15"
          />
        </div>
      </ConfirmModal>
    </div>
  )
}
