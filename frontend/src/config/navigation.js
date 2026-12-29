export const ROLES = {
  ADMIN: 'admin',
  ACCOUNTS_MANAGER: 'accounts_manager',
}

export const ROLE_META = {
  [ROLES.ADMIN]: {
    label: 'Admin',
    roleTitle: 'Company owner',
    userName: 'Admin',
  },
  [ROLES.ACCOUNTS_MANAGER]: {
    label: 'Accounts Manager',
    roleTitle: 'Accounts manager',
    userName: 'Accounts Manager',
  },
}

/**
 * Maps backend User.role values to the frontend navigation tier.
 */
export function mapBackendRole(backendRole) {
  if (backendRole === 'superadmin' || backendRole === 'Admin') {
    return ROLES.ADMIN
  }
  return ROLES.ACCOUNTS_MANAGER
}

/**
 * Single source of truth for Sidebar navigation and Breadcrumbs.
 * `roles` controls which views can see each section or child item.
 */
export const NAVIGATION_ITEMS = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/overview',
    icon: 'grid',
    roles: [ROLES.ADMIN, ROLES.ACCOUNTS_MANAGER],
  },
  {
    id: 'finance',
    label: 'Finance',
    roles: [ROLES.ADMIN, ROLES.ACCOUNTS_MANAGER],
    children: [
      { id: 'income', label: 'Income', path: '/finance/income', icon: 'income' },
      { id: 'expenses', label: 'Expenses', path: '/finance/expenses', icon: 'expenses' },
      { id: 'balance-sheet', label: 'Balance sheet', path: '/finance/balance-sheet', icon: 'balanceSheet' },
      { id: 'calculator', label: 'Calculator', path: '/finance/calculator', icon: 'calculator' },
      { id: 'notes', label: 'Notes', path: '/finance/notes', icon: 'notes' },
    ],
  },
  {
    id: 'sales',
    label: 'Sales',
    roles: [ROLES.ADMIN, ROLES.ACCOUNTS_MANAGER],
    children: [
      { id: 'invoices', label: 'Invoices', path: '/sales/invoices', icon: 'document' },
      { id: 'quotations', label: 'Quotations', path: '/sales/quotations', icon: 'quotation' },
      { id: 'customer-book', label: 'Customer Book', path: '/sales/customers', icon: 'users' },
      { id: 'franchise-tracker', label: 'Franchise tracker', path: '/sales/franchises', icon: 'store' },
    ],
  },
  {
    id: 'catalog',
    label: 'Catalog',
    roles: [ROLES.ADMIN, ROLES.ACCOUNTS_MANAGER],
    children: [
      { id: 'products', label: 'Products', path: '/catalog/products', icon: 'box' },
      { id: 'services', label: 'Services', path: '/catalog/services', icon: 'briefcase' },
    ],
  },
  {
    id: 'people',
    label: 'People',
    roles: [ROLES.ADMIN],
    children: [
      { id: 'staff-roles', label: 'Staff & roles', path: '/people/staff-roles', icon: 'users' },
      { id: 'staff-payroll', label: 'Staff payroll', path: '/people/payroll', icon: 'payroll' },
    ],
  },
  {
    id: 'administration',
    label: 'Administration',
    roles: [ROLES.ADMIN],
    children: [
      { id: 'company-settings', label: 'Company settings', path: '/admin/company-settings', icon: 'building' },
      { id: 'bank-accounts', label: 'Bank accounts', path: '/admin/bank-accounts', icon: 'bank' },
      { id: 'categories', label: 'Categories', path: '/admin/categories', icon: 'sliders' },
      { id: 'activity-log', label: 'Activity log', path: '/admin/activity-log', icon: 'activity' },
    ],
  },
]

export function getNavigationForRole(role, { canManageStaff = true } = {}) {
  return NAVIGATION_ITEMS.filter((item) => item.roles.includes(role)).map((item) => {
    if (item.id !== 'people' || !item.children) return item
    if (canManageStaff) return item
    return {
      ...item,
      children: item.children.filter((child) => child.id !== 'staff-roles'),
    }
  })
}

export function findNavItemByPath(path, items = NAVIGATION_ITEMS) {
  for (const item of items) {
    if (item.path === path) {
      return { group: null, item }
    }
    if (item.children) {
      const child = item.children.find(
        (c) => c.path === path || (path && path.startsWith(`${c.path}/`))
      )
      if (child) {
        return { group: item, item: child }
      }
    }
  }
  return { group: null, item: items[0] }
}
