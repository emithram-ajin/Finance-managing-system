import { useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ROLES } from './config/navigation'
import { getAllStaff, onboardStaff, updateStaffAccess } from './services/staffService'
import { AppLayout } from './components/layout/AppLayout'
import { LoginPage } from './pages/auth/LoginPage'
import { ProductsPage } from './pages/catalog/ProductsPage'
import { ServicesPage } from './pages/catalog/ServicesPage'
import { CompanySettingsPage } from './pages/Administration/CompanySettings'
import { BankAccountsPage } from './pages/Administration/BankAccounts'
import { CategoriesPage } from './pages/Administration/Categories'
import { ActivityLogPage } from './pages/Administration/ActivityLog'
import { InvoicesPage } from './pages/sales/invoices'
import { QuotationsPage } from './pages/sales/quotations'
import { CustomerBookPage } from './pages/sales/customerBook'
import { FranchiseTrackerPage } from './pages/sales/franchiseTracker'
import { PlaceholderPage } from './pages/PlaceholderPage'
import { OverviewPage } from './features/overview/OverviewPage'
import Income from './pages/Finance/income'
import AddIncome from './pages/Finance/AddIncome'
import Expenses from './pages/Finance/Expenses'
import AddExpense from './pages/Finance/AddExpense'
import BalanceSheet from './pages/Finance/BalanceSheet'
import Calculator from './pages/Finance/Calculator'
import Notes from './pages/Finance/Notes'
import StaffRoles from './pages/People/StaffAndRoles/StaffRoles'
import OnBoardStaff from './pages/People/StaffAndRoles/OnBoardStaff'
import Permissions from './pages/People/StaffAndRoles/Permissions'
import StaffPayroll from './pages/People/Staffpayroll/StaffPayroll'

const INITIAL_INCOME_ENTRIES = [
  {
    id: 'inc-1',
    date: '2026-12-19',
    description: 'opening cash',
    category: 'vvvv',
    categoryGroup: 'Aparna',
    subcategory: '',
    paymentMethod: 'Bank Transfer',
    bankAccount: 'Bank not recorded',
    amount: 2000,
    entryType: 'Non-cash',
    locked: true,
  },
]

const INITIAL_EXPENSE_ENTRIES = [
  {
    id: 'exp-1',
    date: '2026-12-19',
    description: 'uuu',
    category: 'Aneesha',
    categoryGroup: 'Anusuya T',
    subcategory: 'ttttt',
    paymentMethod: 'Cash',
    bankAccount: '',
    amount: 1000,
    entryType: 'Cash',
    locked: true,
  },
  {
    id: 'exp-2',
    date: '2026-12-19',
    description: 'fddd',
    category: 'Office Rent',
    categoryGroup: '',
    subcategory: '',
    paymentMethod: 'UPI',
    bankAccount: 'Bank not recorded',
    amount: 1000,
    entryType: 'Non-cash',
    locked: true,
  },
]

const INITIAL_NOTES = [
  {
    id: 'note-1',
    title: 'jjj',
    date: '23 Dec 2026',
    body: 'nn',
    pinned: false,
  },
]

const ACTIVE_PATH_STORAGE_KEY = 'ledgerline_active_path_v1'

function getInitialPath() {
  const path = window.location.pathname
  if (path && path !== '/') {
    return path
  }
  try {
    const saved = window.sessionStorage.getItem(ACTIVE_PATH_STORAGE_KEY)
    if (saved) return saved
  } catch {
    // Ignore storage errors
  }
  return '/overview'
}

function AppShell() {
  const { isAuthenticated, isAuthLoading, role, canManageStaff } = useAuth()
  const [activePath, setActivePathState] = useState(getInitialPath)
  const [incomeEntries, setIncomeEntries] = useState(INITIAL_INCOME_ENTRIES)
  const [expenseEntries, setExpenseEntries] = useState(INITIAL_EXPENSE_ENTRIES)
  const [notes, setNotes] = useState(INITIAL_NOTES)
  const [staffList, setStaffList] = useState([])
  const [staffLoading, setStaffLoading] = useState(false)
  const [staffError, setStaffError] = useState('')
  const [selectedStaffId, setSelectedStaffId] = useState(null)
  const [salespeople, setSalespeople] = useState([
    { id: 'sp-1', name: 'sreehari', bdoCode: 'DWILL23', territory: 'dhyr' },
    { id: 'sp-2', name: 'sreenandhana', bdoCode: 'C112BRE', territory: 'dhyr' },
  ])

  useEffect(() => {
    if (!isAuthenticated || !canManageStaff) return

    let cancelled = false

    async function loadStaff() {
      setStaffLoading(true)
      setStaffError('')
      try {
        const data = await getAllStaff()
        if (cancelled) return
        const loaded = data?.staff ?? []
        setStaffList(loaded)
        setSelectedStaffId((prev) =>
          prev && loaded.some((m) => m.id === prev) ? prev : loaded[0]?.id ?? null
        )
      } catch (err) {
        if (cancelled) return
        setStaffError(err.message || 'Unable to load staff directory.')
      } finally {
        if (!cancelled) setStaffLoading(false)
      }
    }

    loadStaff()

    return () => {
      cancelled = true
    }
  }, [isAuthenticated, canManageStaff])

  const visibleStaffList = isAuthenticated && canManageStaff ? staffList : []
  const visibleStaffError = isAuthenticated && canManageStaff ? staffError : ''
  const visibleStaffLoading = isAuthenticated && canManageStaff ? staffLoading : false

  const handleOnboardStaff = async (newMember) => {
    const data = await onboardStaff(newMember)
    const created = data.staff
    setStaffList((prev) =>
      [...prev, created].sort((a, b) => a.fullName.localeCompare(b.fullName))
    )
    setSelectedStaffId(created.id)
    return created
  }

  const handleManageAccess = (staffId) => {
    setSelectedStaffId(staffId)
    setActivePath('/people/staff-roles/permissions')
  }

  const handleSaveAccess = async (staffId, updates) => {
    const data = await updateStaffAccess(staffId, updates)
    const updated = data.staff
    setStaffList((prev) =>
      prev.map((m) => (m.id === staffId ? updated : m))
    )
    return updated
  }

  const handleAddSalesperson = (person) => {
    setSalespeople((prev) => [...prev, person])
  }

  const handleUpdateSalesperson = (personId, updates) => {
    setSalespeople((prev) =>
      prev.map((p) => (p.id === personId ? { ...p, ...updates } : p))
    )
  }

  const setActivePath = (nextPath) => {
    if (!nextPath || nextPath === activePath) return
    try {
      window.sessionStorage.setItem(ACTIVE_PATH_STORAGE_KEY, nextPath)
    } catch {
      // Ignore storage errors
    }
    window.history.pushState({}, '', nextPath)
    setActivePathState(nextPath)
  }

  useEffect(() => {
    const handlePopState = () => {
      setActivePathState(getInitialPath())
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const handleAddNote = (newNote) => {
    setNotes((prev) => [newNote, ...prev])
  }

  const handleTogglePin = (noteId) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, pinned: !n.pinned } : n))
    )
  }

  const handleAddIncome = (newEntry) => {
    setIncomeEntries((prev) => [newEntry, ...prev])
  }

  const handleImportIncome = (newEntries) => {
    setIncomeEntries((prev) => [...newEntries, ...prev])
  }

  const handleAddExpense = (newEntry) => {
    setExpenseEntries((prev) => [newEntry, ...prev])
  }

  const handleImportExpenses = (newEntries) => {
    setExpenseEntries((prev) => [...newEntries, ...prev])
  }

  const isStaffRoute = activePath.startsWith('/people/staff-roles')
  const isAdminOnlyRoute =
    activePath.startsWith('/people/') || activePath.startsWith('/admin/')
  const effectivePath =
    (role !== ROLES.ADMIN && isAdminOnlyRoute) ||
      (isStaffRoute && !canManageStaff)
      ? '/overview'
      : activePath

  const renderPage = () => {
    switch (effectivePath) {
      case '/overview':
        return (
          <OverviewPage
            onNavigate={setActivePath}
            incomeEntries={incomeEntries}
            expenseEntries={expenseEntries}
          />
        )
      case '/finance/income':
        return (
          <Income
            entries={incomeEntries}
            onImportEntries={handleImportIncome}
            onNavigate={setActivePath}
          />
        )
      case '/finance/income/add':
        return (
          <AddIncome
            onNavigate={setActivePath}
            onAddIncome={handleAddIncome}
          />
        )
      case '/finance/expenses':
        return (
          <Expenses
            entries={expenseEntries}
            incomeEntries={incomeEntries}
            onImportEntries={handleImportExpenses}
            onNavigate={setActivePath}
          />
        )
      case '/finance/expenses/add':
        return (
          <AddExpense
            mode="expense"
            onNavigate={setActivePath}
            onAddExpense={handleAddExpense}
          />
        )
      case '/finance/expenses/refund':
        return (
          <AddExpense
            mode="refund"
            onNavigate={setActivePath}
            onAddExpense={handleAddExpense}
          />
        )
      case '/finance/balance-sheet':
        return (
          <BalanceSheet
            incomeEntries={incomeEntries}
            expenseEntries={expenseEntries}
          />
        )
      case '/finance/calculator':
        return (
          <Calculator
            notes={notes}
            onAddNote={handleAddNote}
            onTogglePin={handleTogglePin}
            onNavigate={setActivePath}
          />
        )
      case '/finance/notes':
        return (
          <Notes
            notes={notes}
            onAddNote={handleAddNote}
            onTogglePin={handleTogglePin}
          />
        )
      case '/sales/invoices':
        return <InvoicesPage onNavigate={setActivePath} />
      case '/sales/quotations':
        return <QuotationsPage onNavigate={setActivePath} />
      case '/sales/customers':
        return <CustomerBookPage onNavigate={setActivePath} />
      case '/sales/franchises':
        return <FranchiseTrackerPage onNavigate={setActivePath} />
      case '/catalog/products':
        return <ProductsPage />
      case '/catalog/services':
        return <ServicesPage />
      case '/people/staff-roles':
        return (
          <StaffRoles
            staffList={visibleStaffList}
            staffLoading={visibleStaffLoading}
            staffError={visibleStaffError}
            salespeople={salespeople}
            onAddSalesperson={handleAddSalesperson}
            onUpdateSalesperson={handleUpdateSalesperson}
            onManageAccess={handleManageAccess}
            onNavigate={setActivePath}
          />
        )
      case '/people/staff-roles/onboard':
        return (
          <OnBoardStaff
            onNavigate={setActivePath}
            onOnboardStaff={handleOnboardStaff}
          />
        )
      case '/people/staff-roles/permissions': {
        const activeMember =
          visibleStaffList.find((m) => m.id === selectedStaffId) || visibleStaffList[0]
        return (
          <Permissions
            key={activeMember?.id || 'none'}
            member={activeMember}
            onSaveAccess={handleSaveAccess}
            onNavigate={setActivePath}
          />
        )
      }
      case '/people/payroll':
        return <StaffPayroll staffList={staffList} />
      case '/admin/company-settings':
        return <CompanySettingsPage />
      case '/admin/bank-accounts':
        return <BankAccountsPage />
      case '/admin/categories':
        return <CategoriesPage />
      case '/admin/activity-log':
        return <ActivityLogPage />
      default:
        return <PlaceholderPage activePath={effectivePath} onNavigate={setActivePath} />
    }
  }

  if (isAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f1f7f6] text-sm font-medium text-slate-600">
        Checking session...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={() => setActivePath('/overview')} />
  }

  return (
      <AppLayout activePath={effectivePath} onNavigate={setActivePath}>
        {renderPage()}
      </AppLayout>
      )
}

      function App() {
  return (
      <AuthProvider>
        <AppShell />
      </AuthProvider>
      )
}

      export default App
