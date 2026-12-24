export const FINANCIAL_YEAR = {
  label: 'FINANCIAL YEAR 2026–27 · INR',
  rangeLabel: '1 Apr 2026 – 31 Mar 2027',
}

export const KPI_SUMMARY = {
  recordedIncome: 2000,
  recordedExpenses: 2000,
  netRecordedCash: 0,
}

export const MONTHLY_CASH_FLOW = [
  { month: 'Apr', income: 0, expenses: 0 },
  { month: 'May', income: 0, expenses: 0 },
  { month: 'Jun', income: 0, expenses: 0 },
  { month: 'Jul', income: 0, expenses: 0 },
  { month: 'Aug', income: 0, expenses: 0 },
  { month: 'Sept', income: 0, expenses: 0 },
  { month: 'Oct', income: 0, expenses: 0 },
  { month: 'Nov', income: 0, expenses: 0 },
  { month: 'Dec', income: 2000, expenses: 2000 },
  { month: 'Jan', income: 0, expenses: 0 },
  { month: 'Feb', income: 0, expenses: 0 },
  { month: 'Mar', income: 0, expenses: 0 },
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

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
