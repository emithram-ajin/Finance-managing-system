import { useMemo, useState } from 'react'
import { ModernDatePicker } from '../../components/ui/ModernDatePicker'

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

function shiftISO(iso, deltaDays) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d + deltaDays)
  const ny = dt.getFullYear()
  const nm = String(dt.getMonth() + 1).padStart(2, '0')
  const nd = String(dt.getDate()).padStart(2, '0')
  return `${ny}-${nm}-${nd}`
}

function formatLongDate(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return `${String(d).padStart(2, '0')} ${SHORT_MONTHS[m - 1]} ${y}`
}

function formatCurrency(amount) {
  const num = Number(amount || 0)
  const abs = Math.abs(num).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return num < 0 ? `-₹${abs}` : `₹${abs}`
}

export default function BalanceSheet({ incomeEntries = [], expenseEntries = [] }) {
  const [selectedDate, setSelectedDate] = useState(getTodayISO())
  const [pickerDate, setPickerDate] = useState(getTodayISO())
  const [closedDates, setClosedDates] = useState({})

  const weekDays = useMemo(() => {
    const days = []
    for (let offset = -3; offset <= 3; offset++) {
      const iso = shiftISO(selectedDate, offset)
      const incCount = incomeEntries.filter((e) => e.date === iso).length
      const expCount = expenseEntries.filter((e) => e.date === iso).length
      days.push({
        iso,
        label: formatLongDate(iso),
        count: incCount + expCount,
      })
    }
    return days
  }, [selectedDate, incomeEntries, expenseEntries])

  const dayIncomeEntries = useMemo(
    () => incomeEntries.filter((e) => e.date === selectedDate),
    [incomeEntries, selectedDate]
  )

  const dayExpenseEntries = useMemo(
    () => expenseEntries.filter((e) => e.date === selectedDate),
    [expenseEntries, selectedDate]
  )

  const openingBalance = useMemo(() => {
    const priorIncome = incomeEntries
      .filter((e) => e.date < selectedDate)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0)
    const priorExpenses = expenseEntries
      .filter((e) => e.date < selectedDate)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0)
    return priorIncome - priorExpenses
  }, [incomeEntries, expenseEntries, selectedDate])

  const dayIncomeTotal = useMemo(
    () => dayIncomeEntries.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [dayIncomeEntries]
  )

  const dayExpenseTotal = useMemo(
    () => dayExpenseEntries.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [dayExpenseEntries]
  )

  const difference = dayIncomeTotal - dayExpenseTotal
  const closingBalance = openingBalance + difference
  const totalDayEntries = dayIncomeEntries.length + dayExpenseEntries.length
  const isDayClosed = Boolean(closedDates[selectedDate])

  const handleSelectDate = (iso) => {
    if (!iso) return
    setSelectedDate(iso)
    setPickerDate(iso)
  }

  const handleToggleCloseDay = () => {
    setClosedDates((prev) => ({
      ...prev,
      [selectedDate]: !prev[selectedDate],
    }))
  }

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
          Balances reflect recorded manual income and expenses only, starting from zero.
          They do not include bank opening balances, invoice receipts or payroll. Dates use
          India time.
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
            onClick={() => handleSelectDate(getTodayISO())}
          >
            Today
          </button>

          <button
            type="button"
            className="inline-flex h-[42px] cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#d3e2e0] bg-white px-[18px] text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e]"
            onClick={() => handleSelectDate(shiftISO(getTodayISO(), -1))}
          >
            Yesterday
          </button>
        </div>

        <div
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7"
          role="listbox"
          aria-label="7-day closeout strip"
        >
          {weekDays.map((day) => {
            const isActive = day.iso === selectedDate
            return (
              <button
                key={day.iso}
                type="button"
                role="option"
                aria-selected={isActive}
                className={`flex cursor-pointer flex-col items-start gap-1 rounded-[14px] px-3.5 py-3 text-left transition-all ${
                  isActive
                    ? 'border-2 border-[#0f766e] bg-white shadow-[0_2px_10px_rgba(15,118,110,0.08)]'
                    : 'border border-[#e3eceb] bg-[#f9fcfc] hover:border-[#9ec4bf] hover:bg-[#f5faf9]'
                }`}
                onClick={() => handleSelectDate(day.iso)}
              >
                <span className="text-[13px] font-semibold text-slate-900">{day.label}</span>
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

      <section
        className="mb-[18px] rounded-[18px] border border-[#e3eceb] bg-white p-[18px] shadow-[0_4px_20px_rgba(15,23,42,0.03)] sm:p-6"
        aria-labelledby="selected-date-heading"
      >
        <h2 id="selected-date-heading" className="m-0 text-xl font-semibold text-slate-900">
          {formatLongDate(selectedDate)}
        </h2>

        <div className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="flex flex-col gap-1.5 rounded-[14px] bg-[#f2f8f7] px-[18px] py-4">
            <span className="text-[13px] text-slate-700">Opening balance</span>
            <span className="text-lg font-bold text-slate-900">{formatCurrency(openingBalance)}</span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-[14px] bg-[#f2f8f7] px-[18px] py-4">
            <span className="text-[13px] text-slate-700">Income</span>
            <span className="text-lg font-bold text-slate-900">{formatCurrency(dayIncomeTotal)}</span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-[14px] bg-[#f2f8f7] px-[18px] py-4">
            <span className="text-[13px] text-slate-700">Expenses</span>
            <span className="text-lg font-bold text-slate-900">{formatCurrency(dayExpenseTotal)}</span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-[14px] bg-[#f2f8f7] px-[18px] py-4">
            <span className="text-[13px] text-slate-700">Difference</span>
            <span className="text-lg font-bold text-slate-900">{formatCurrency(difference)}</span>
          </div>

          <div className="flex flex-col gap-1.5 rounded-[14px] bg-[#f2f8f7] px-[18px] py-4">
            <span className="text-[13px] text-slate-700">Closing balance</span>
            <span className="text-lg font-bold text-slate-900">{formatCurrency(closingBalance)}</span>
          </div>
        </div>

        <p className="m-0 mb-3.5 text-[13px] text-slate-500">
          {totalDayEntries === 0
            ? 'No entries for this date.'
            : `${totalDayEntries} ${totalDayEntries === 1 ? 'entry' : 'entries'} for this date.`}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={`inline-flex h-[42px] cursor-pointer items-center justify-center rounded-full border px-[18px] text-[13px] font-semibold transition-colors ${
              isDayClosed
                ? 'border-[#0f766e] bg-[#edf7f6] text-[#0d6e68]'
                : 'border-[#d3e2e0] bg-white text-slate-900 hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e]'
            }`}
            onClick={handleToggleCloseDay}
          >
            {isDayClosed ? 'Reopen day' : 'Close day'}
          </button>

          {isDayClosed && (
            <span className="rounded-full bg-[#edf7f6] px-3 py-1 text-xs font-semibold text-[#0d6e68]">
              Day closed
            </span>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2">
        <section
          className="overflow-hidden rounded-[18px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
          aria-label="Income entries for selected date"
        >
          <div className="flex items-center justify-between bg-[#e9f6f0] px-5 py-4 text-[17px] font-semibold text-[#0d6e68]">
            <span>Income entries</span>
            <span>{formatCurrency(dayIncomeTotal)}</span>
          </div>
          <div className="px-5 py-[18px]">
            {dayIncomeEntries.length === 0 ? (
              <p className="m-0 text-[13px] text-slate-500">No income entries on this page.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {dayIncomeEntries.map((entry) => (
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
                    <span className="whitespace-nowrap text-sm font-semibold text-[#0f766e]">
                      {formatCurrency(entry.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section
          className="overflow-hidden rounded-[18px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
          aria-label="Expense entries for selected date"
        >
          <div className="flex items-center justify-between bg-[#fdf0f2] px-5 py-4 text-[17px] font-semibold text-[#be123c]">
            <span>Expense entries</span>
            <span>{formatCurrency(dayExpenseTotal)}</span>
          </div>
          <div className="px-5 py-[18px]">
            {dayExpenseEntries.length === 0 ? (
              <p className="m-0 text-[13px] text-slate-500">No expense entries on this page.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {dayExpenseEntries.map((entry) => (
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
                    <span className="whitespace-nowrap text-sm font-semibold text-[#be123c]">
                      {formatCurrency(entry.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
