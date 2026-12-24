export const FINANCIAL_YEAR = {
  label: 'FINANCIAL YEAR 2026–27 · INR',
  rangeLabel: '1 Apr 2026 – 31 Mar 2027',
  start: '2026-04-01',
  end: '2027-03-31',
}

export const KPI_SUMMARY = {
  recordedIncome: 2000,
  recordedExpenses: 2000,
  netRecordedCash: 0,
}

export const DEFAULT_TRANSACTIONS = [
  { id: 'inc-1', date: '2026-12-19', type: 'income', amount: 2000, title: 'opening cash', subtitle: 'vvvv · 2026-12-19' },
  { id: 'exp-1', date: '2026-12-19', type: 'expense', amount: 1000, title: 'uuu', subtitle: 'Aneesha · 2026-12-19' },
  { id: 'exp-2', date: '2026-12-19', type: 'expense', amount: 1000, title: 'fddd', subtitle: 'Office Rent · 2026-12-19' },
]

export const MONTHLY_CASH_FLOW = [
  { key: '2026-04', label: 'Apr', month: 'Apr', income: 0, expenses: 0 },
  { key: '2026-05', label: 'May', month: 'May', income: 0, expenses: 0 },
  { key: '2026-06', label: 'Jun', month: 'Jun', income: 0, expenses: 0 },
  { key: '2026-07', label: 'Jul', month: 'Jul', income: 0, expenses: 0 },
  { key: '2026-08', label: 'Aug', month: 'Aug', income: 0, expenses: 0 },
  { key: '2026-09', label: 'Sept', month: 'Sept', income: 0, expenses: 0 },
  { key: '2026-10', label: 'Oct', month: 'Oct', income: 0, expenses: 0 },
  { key: '2026-11', label: 'Nov', month: 'Nov', income: 0, expenses: 0 },
  { key: '2026-12', label: 'Dec', month: 'Dec', income: 2000, expenses: 2000 },
  { key: '2027-01', label: 'Jan', month: 'Jan', income: 0, expenses: 0 },
  { key: '2027-02', label: 'Feb', month: 'Feb', income: 0, expenses: 0 },
  { key: '2027-03', label: 'Mar', month: 'Mar', income: 0, expenses: 0 },
]

export const EXPENSE_MIX = [
  {
    id: 'exp-1',
    title: 'uuu',
    subtitle: 'Aneesha · 19 Dec 2026',
    amount: 1000,
    color: '#0f766e',
  },
  {
    id: 'exp-2',
    title: 'fddd',
    subtitle: 'Office Rent · 19 Dec 2026',
    amount: 1000,
    color: '#3c9cb5',
  },
]

export const PAYMENTS_SUMMARY = [
  { id: 'cash-received', label: 'Customer cash received · FY', value: '₹0.00' },
  { id: 'balance-due', label: 'Invoice balance due', value: '₹0.00' },
  { id: 'advances', label: 'Unapplied customer advances', value: '₹0.00' },
  { id: 'invoices-count', label: 'Invoices and proformas · FY', value: '0' },
]

export const RECENT_ACTIVITY = [
  {
    id: 'act-1',
    title: 'opening cash',
    subtitle: 'vvvv · 2026-12-19',
    amount: '+₹2,000.00',
    type: 'income',
  },
  {
    id: 'act-2',
    title: 'uuu',
    subtitle: 'Aneesha · 2026-12-19',
    amount: '-₹1,000.00',
    type: 'expense',
  },
  {
    id: 'act-3',
    title: 'fddd',
    subtitle: 'Office Rent · 2026-12-19',
    amount: '-₹1,000.00',
    type: 'expense',
  },
]

export const QUICK_ACTIONS = [
  { id: 'add-income', label: 'Add income', icon: 'plus', path: '/finance/income' },
  { id: 'add-expense', label: 'Add expense', icon: 'plus', path: '/finance/expenses' },
  { id: 'add-customer', label: 'Add customer', icon: 'plus', path: '/sales/customers' },
  { id: 'add-product', label: 'Add product', icon: 'plus', path: '/catalog/products' },
  { id: 'add-service', label: 'Add service', icon: 'plus', path: '/catalog/services' },
  { id: 'customer-balances', label: 'Customer balances', icon: 'users', path: '/sales/customers' },
  { id: 'daily-balance', label: 'Daily balance', icon: 'balanceSheet', path: '/finance/balance-sheet' },
  { id: 'payroll', label: 'Payroll', icon: 'payroll', path: '/people/payroll', adminOnly: true },
]

export const CATALOG_SUMMARY = [
  { id: 'customers', label: 'Active customers', value: '1', icon: 'users', highlighted: true, path: '/sales/customers' },
  { id: 'products', label: 'Active products', value: '0', icon: 'box', highlighted: false, path: '/catalog/products' },
  { id: 'services', label: 'Active services', value: '0', icon: 'briefcase', highlighted: false, path: '/catalog/services' },
]

export const GRANULARITY_LABELS = {
  day: 'Day-wise',
  week: 'Week-wise',
  month: 'Month-wise',
  year: 'Year-wise',
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function parseISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function toISODate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatShortDate(iso) {
  if (!iso) return ''
  const date = parseISODate(iso)
  return `${date.getDate()} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`
}

export function getDaysBetween(startIso, endIso) {
  if (!startIso || !endIso) return 0
  const start = parseISODate(startIso)
  const end = parseISODate(endIso)
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24))
  return diff >= 0 ? diff + 1 : 0
}

export function suggestGranularity(startIso, endIso) {
  const days = getDaysBetween(startIso, endIso)
  if (days <= 14) return 'day'
  if (days <= 62) return 'week'
  if (days <= 730) return 'month'
  return 'year'
}

function getWeekStart(date) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = copy.getDay()
  const diff = day === 0 ? -6 : 1 - day // Monday start
  copy.setDate(copy.getDate() + diff)
  return copy
}

export function buildCashFlowBuckets(transactions, startIso, endIso, granularity) {
  const start = parseISODate(startIso)
  const end = parseISODate(endIso)
  if (end < start) return []

  const buckets = []
  const bucketMap = new Map()

  const addBucket = (key, label) => {
    if (bucketMap.has(key)) return
    const entry = { key, label, month: label, income: 0, expenses: 0 }
    bucketMap.set(key, entry)
    buckets.push(entry)
  }

  if (granularity === 'day') {
    const cursor = new Date(start)
    let count = 0
    while (cursor <= end && count < 366) {
      const key = toISODate(cursor)
      const label = `${cursor.getDate()} ${MONTH_SHORT[cursor.getMonth()]}`
      addBucket(key, label)
      cursor.setDate(cursor.getDate() + 1)
      count += 1
    }
  } else if (granularity === 'week') {
    const cursor = getWeekStart(start)
    let weekNum = 1
    let count = 0
    const showYear = start.getFullYear() !== end.getFullYear()
    while (cursor <= end && count < 260) {
      const key = toISODate(cursor)
      const shortYr = String(cursor.getFullYear()).slice(-2)
      const label = showYear
        ? `${cursor.getDate()} ${MONTH_SHORT[cursor.getMonth()]} '${shortYr}`
        : `W${weekNum} · ${cursor.getDate()} ${MONTH_SHORT[cursor.getMonth()]}`
      addBucket(key, label)
      cursor.setDate(cursor.getDate() + 7)
      weekNum += 1
      count += 1
    }
  } else if (granularity === 'month') {
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1)
    const endMonth = new Date(end.getFullYear(), end.getMonth(), 1)
    let count = 0
    const showYear = start.getFullYear() !== end.getFullYear()
    while (cursor <= endMonth && count < 120) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`
      const shortYr = String(cursor.getFullYear()).slice(-2)
      const label = showYear
        ? `${MONTH_SHORT[cursor.getMonth()]} '${shortYr}`
        : MONTH_SHORT[cursor.getMonth()]
      addBucket(key, label)
      cursor.setMonth(cursor.getMonth() + 1)
      count += 1
    }
  } else {
    for (let y = start.getFullYear(); y <= end.getFullYear(); y += 1) {
      addBucket(String(y), String(y))
    }
  }

  for (const tx of transactions) {
    if (!tx.date || tx.date < startIso || tx.date > endIso) continue
    const txDate = parseISODate(tx.date)
    let key
    if (granularity === 'day') {
      key = tx.date
    } else if (granularity === 'week') {
      key = toISODate(getWeekStart(txDate))
    } else if (granularity === 'month') {
      key = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}`
    } else {
      key = String(txDate.getFullYear())
    }

    const bucket = bucketMap.get(key)
    if (!bucket) continue
    const amount = Number(tx.amount) || 0
    if (tx.type === 'income') {
      bucket.income += amount
    } else {
      bucket.expenses += amount
    }
  }

  return buckets
}

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
