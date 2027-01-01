import { useCallback, useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ROLES } from './config/navigation'
import { getBankAccounts } from './services/bankAccountService'
import { getCategories } from './services/categoryService'
import { createExpense, getExpenses, updateExpense } from './services/expenseService'
import { createExpenseRefund } from './services/expenseRefundService'
import { createIncome, getIncomes, updateIncome } from './services/incomeService'
import { getAllStaff, onboardStaff, updateStaffAccess } from './services/staffService'
import { AppLayout } from './components/layout/AppLayout'
import { ConfirmModal } from './components/common/ConfirmModal'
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

const PAYMENT_METHOD_LABELS = {
  cash: 'Cash',
  upi: 'UPI',
  bank_transfer: 'Bank Transfer',
  card: 'Card',
  cheque: 'Cheque',
}

function toISTDateKey(iso) {
  if (!iso) return ''
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return String(iso).slice(0, 10)
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dt)
}

function buildLookupMaps(categories, bankAccounts) {
  const groupMap = new Map()
  const categoryMap = new Map()
  const subcategoryMap = new Map()
  for (const group of [...(categories?.income || []), ...(categories?.expenses || [])]) {
    groupMap.set(group.id, group.name)
    for (const cat of group.categories || []) {
      categoryMap.set(cat.id, cat.name)
      for (const sub of cat.subcategoryItems || []) {
        subcategoryMap.set(sub.id, sub.name)
      }
    }
  }
  const bankMap = new Map()
  for (const acc of bankAccounts || []) {
    bankMap.set(acc.id, acc.nickname ? `${acc.bankName} — ${acc.nickname}` : acc.bankName)
  }
  return { groupMap, categoryMap, subcategoryMap, bankMap }
}

function formatFinancialRecord(record, maps, bankField) {
  const bankId = record[bankField] || ''
  const isCash = record.paymentMethod === 'cash'
  return {
    id: record.id,
    date: toISTDateKey(record.transactionDate),
    description: record.description || '',
    categoryGroupId: record.categoryGroup || '',
    categoryGroup: maps.groupMap.get(record.categoryGroup) || '',
    categoryId: record.category || '',
    category: maps.categoryMap.get(record.category) || 'Category',
    subcategoryId: record.subcategory || '',
    subcategory: maps.subcategoryMap.get(record.subcategory) || '',
    paymentMethodKey: record.paymentMethod || '',
    paymentMethod: PAYMENT_METHOD_LABELS[record.paymentMethod] || record.paymentMethod,
    bankAccountId: bankId,
    bankAccount: isCash ? 'Cash drawer' : maps.bankMap.get(bankId) || 'Bank not recorded',
    paymentReference: record.paymentReference || '',
    productOrService: record.productOrService || '',
    bdo: record.bdo || '',
    amount: Number(record.amount) || 0,
    entryType: isCash ? 'Cash' : 'Non-cash',
    locked: false,
  }
}

const ACTIVE_PATH_STORAGE_KEY = 'ledgerline_active_path_v1'
const SELECTED_STAFF_STORAGE_KEY = 'ledgerline_selected_staff_id_v1'

function getInitialSelectedStaffId() {
  try {
    return window.sessionStorage.getItem(SELECTED_STAFF_STORAGE_KEY) || null
  } catch {
    return null
  }
}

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
  const { isAuthenticated, isAuthLoading, role, canManageStaff, hasPermission } = useAuth()
  const canRecordFinance = hasPermission('recordIncomeExpenses')
  const [activePath, setActivePathState] = useState(getInitialPath)
  const [incomeEntries, setIncomeEntries] = useState([])
  const [expenseEntries, setExpenseEntries] = useState([])
  const [editingIncome, setEditingIncome] = useState(null)
  const [editingExpense, setEditingExpense] = useState(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [pendingPath, setPendingPath] = useState(null)
  const [staffList, setStaffList] = useState([])
  const [staffLoading, setStaffLoading] = useState(false)
  const [staffError, setStaffError] = useState('')
  const [selectedStaffId, setSelectedStaffId] = useState(getInitialSelectedStaffId)

  const isStaffViewPath = activePath.startsWith('/people/staff-roles')

  useEffect(() => {
    if (!isAuthenticated || !canManageStaff || !isStaffViewPath) return

    let cancelled = false

    async function loadStaff() {
      setStaffLoading(true)
      setStaffError('')
      try {
        const data = await getAllStaff()
        if (cancelled) return
        const loaded = data?.staff ?? []
        setStaffList(loaded)
        setSelectedStaffId((prev) => {
          const nextId =
            prev && loaded.some((m) => m.id === prev) ? prev : loaded[0]?.id ?? null
          try {
            if (nextId) {
              window.sessionStorage.setItem(SELECTED_STAFF_STORAGE_KEY, nextId)
            } else {
              window.sessionStorage.removeItem(SELECTED_STAFF_STORAGE_KEY)
            }
          } catch {
            // Ignore storage errors
          }
          return nextId
        })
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
  }, [isAuthenticated, canManageStaff, isStaffViewPath, activePath])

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
    try {
      window.sessionStorage.setItem(SELECTED_STAFF_STORAGE_KEY, staffId)
    } catch {
      // Ignore storage errors
    }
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

  const performNavigate = (nextPath) => {
    try {
      window.sessionStorage.setItem(ACTIVE_PATH_STORAGE_KEY, nextPath)
    } catch {
      // Ignore storage errors
    }
    window.history.pushState({}, '', nextPath)
    setActivePathState(nextPath)
  }

  const setActivePath = (nextPath) => {
    if (!nextPath || nextPath === activePath) return
    if (hasUnsavedChanges) {
      setPendingPath(nextPath)
      return
    }
    performNavigate(nextPath)
  }

  const handleConfirmDiscard = () => {
    const target = pendingPath
    setPendingPath(null)
    setHasUnsavedChanges(false)
    setEditingIncome(null)
    setEditingExpense(null)
    if (target) {
      performNavigate(target)
    }
  }

  useEffect(() => {
    if (!hasUnsavedChanges) return
    const handleBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])

  useEffect(() => {
    const handlePopState = () => {
      const targetPath = getInitialPath()
      if (hasUnsavedChanges && targetPath !== activePath) {
        window.history.pushState({}, '', activePath)
        setPendingPath(targetPath)
        return
      }
      setActivePathState(targetPath)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [hasUnsavedChanges, activePath])

  const loadFinanceData = useCallback(async () => {
    const [incomes, expenses, categories, bankAccounts] = await Promise.all([
      getIncomes(),
      getExpenses(),
      getCategories(),
      getBankAccounts(),
    ])
    const maps = buildLookupMaps(categories, bankAccounts)
    setIncomeEntries(
      incomes.map((rec) => formatFinancialRecord(rec, maps, 'receivingBankAccount'))
    )
    setExpenseEntries(
      expenses.map((rec) => formatFinancialRecord(rec, maps, 'payingBankAccount'))
    )
  }, [])

  const isFinanceViewPath =
    activePath === '/overview' ||
    activePath === '/finance/income' ||
    activePath === '/finance/expenses'

  useEffect(() => {
    if (!isAuthenticated || !canRecordFinance || !isFinanceViewPath) return
    let cancelled = false

    async function load() {
      try {
        const [incomes, expenses, categories, bankAccounts] = await Promise.all([
          getIncomes(),
          getExpenses(),
          getCategories(),
          getBankAccounts(),
        ])
        if (cancelled) return
        const maps = buildLookupMaps(categories, bankAccounts)
        setIncomeEntries(
          incomes.map((rec) => formatFinancialRecord(rec, maps, 'receivingBankAccount'))
        )
        setExpenseEntries(
          expenses.map((rec) => formatFinancialRecord(rec, maps, 'payingBankAccount'))
        )
      } catch (err) {
        console.error('Unable to load finance entries:', err.message)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, canRecordFinance, isFinanceViewPath, activePath])

  const handleAddIncome = async (payload) => {
    await createIncome(payload)
    await loadFinanceData()
  }

  const handleUpdateIncome = async (id, payload) => {
    await updateIncome(id, payload)
    await loadFinanceData()
    setEditingIncome(null)
  }

  const handleEditIncome = (entry) => {
    setEditingIncome(entry)
    setActivePath('/finance/income/add')
  }

  const handleImportIncome = (newEntries) => {
    setIncomeEntries((prev) => [...newEntries, ...prev])
  }

  const handleAddExpense = async (payload) => {
    if (payload?.isRefund) {
      const refundPayload = { ...payload }
      delete refundPayload.isRefund
      await createExpenseRefund(refundPayload)
    } else {
      await createExpense(payload)
    }
    await loadFinanceData()
  }

  const handleUpdateExpense = async (id, payload) => {
    await updateExpense(id, payload)
    await loadFinanceData()
    setEditingExpense(null)
  }

  const handleEditExpense = (entry) => {
    setEditingExpense(entry)
    setActivePath('/finance/expenses/add')
  }

  const handleImportExpenses = (newEntries) => {
    setExpenseEntries((prev) => [...newEntries, ...prev])
  }

  const isStaffRoute = activePath.startsWith('/people/staff-roles')
  const isAdminOnlyRoute =
    activePath.startsWith('/people/') || activePath.startsWith('/admin/')
  const isFinanceWriteRoute =
    activePath === '/finance/income/add' ||
    activePath === '/finance/expenses/add' ||
    activePath === '/finance/expenses/refund'
  const effectivePath =
    (role !== ROLES.ADMIN && isAdminOnlyRoute) ||
      (isStaffRoute && !canManageStaff)
      ? '/overview'
      : isFinanceWriteRoute && !canRecordFinance
        ? activePath.startsWith('/finance/income')
          ? '/finance/income'
          : '/finance/expenses'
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
            onNavigate={(path) => {
              if (path === '/finance/income/add') setEditingIncome(null)
              setActivePath(path)
            }}
            onEditEntry={handleEditIncome}
            canRecord={canRecordFinance}
          />
        )
      case '/finance/income/add':
        return (
          <AddIncome
            key={editingIncome?.id || 'new-income'}
            editingEntry={editingIncome}
            onDirtyChange={setHasUnsavedChanges}
            onNavigate={(path) => {
              if (!hasUnsavedChanges) setEditingIncome(null)
              setActivePath(path)
            }}
            onAddIncome={handleAddIncome}
            onUpdateIncome={handleUpdateIncome}
          />
        )
      case '/finance/expenses':
        return (
          <Expenses
            entries={expenseEntries}
            incomeEntries={incomeEntries}
            onImportEntries={handleImportExpenses}
            onNavigate={(path) => {
              if (path === '/finance/expenses/add') setEditingExpense(null)
              setActivePath(path)
            }}
            onEditEntry={handleEditExpense}
            canRecord={canRecordFinance}
          />
        )
      case '/finance/expenses/add':
        return (
          <AddExpense
            key={editingExpense?.id || 'new-expense'}
            mode="expense"
            editingEntry={editingExpense}
            onDirtyChange={setHasUnsavedChanges}
            onNavigate={(path) => {
              if (!hasUnsavedChanges) setEditingExpense(null)
              setActivePath(path)
            }}
            onAddExpense={handleAddExpense}
            onUpdateExpense={handleUpdateExpense}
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
        return <Calculator onNavigate={setActivePath} />
      case '/finance/notes':
        return <Notes />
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
    <>
      <AppLayout activePath={effectivePath} onNavigate={setActivePath}>
        {renderPage()}
      </AppLayout>

      <ConfirmModal
        isOpen={Boolean(pendingPath)}
        variant="danger"
        title="Discard unsaved changes?"
        description="You have unsaved changes. If you leave this page now, your changes will not be saved."
        cancelLabel="Keep editing"
        confirmLabel="Discard changes"
        onCancel={() => setPendingPath(null)}
        onConfirm={handleConfirmDiscard}
      />
    </>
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
