import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import {
  findNavItemByPath,
  getNavigationForRole,
} from '../../config/navigation'
import { ConfirmModal } from '../common/ConfirmModal'
import { FloatingCalculator } from '../common/FloatingCalculator'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'
import { FloatingCalculator } from '../common/FloatingCalculator'
import { sweetAlert } from '../common/SweetAlert'

export function AppLayout({ activePath, onNavigate, children }) {
  const { role, user, canManageStaff, signOut } = useAuth()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isSignOutConfirmOpen, setIsSignOutConfirmOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)

  const navItems = getNavigationForRole(role, { canManageStaff })
  const { group, item } = findNavItemByPath(activePath, navItems)

  const handleSignOut = async () => {
    const { isConfirmed } = await sweetAlert.confirm(
      'Sign out?',
      'Are you sure you want to sign out of your workspace?',
      'Sign out'
    )
    if (!isConfirmed) return

    setIsSidebarOpen(false)
    setIsSignOutConfirmOpen(true)
  }

  const handleConfirmSignOut = async () => {
    if (isSigningOut) return
    setIsSigningOut(true)
    try {
      await signOut()
      setIsSignOutConfirmOpen(false)
      onNavigate('/overview')
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-[#f1f7f6]">
      <Sidebar
        items={navItems}
        activePath={item.path}
        onNavigate={onNavigate}
        user={user}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex flex-1 min-w-0 flex-col">
        <Navbar
          sectionLabel={group ? group.label : 'Workspace'}
          currentLabel={item.label}
          onSignOut={handleRequestSignOut}
          onOpenSidebar={() => setIsSidebarOpen(true)}
        />

        <main className="flex-1 p-[18px] min-[901px]:p-7">{children}</main>
      </div>

      <FloatingCalculator onOpenNotes={() => onNavigate('/finance/calculator')} />

      <ConfirmModal
        isOpen={isSignOutConfirmOpen}
        variant="danger"
        title="Sign out of Esta?"
        description={
          user?.email || user?.name
            ? `You will be signed out of ${user.email || user.name} and returned to the login screen.`
            : 'You will be signed out of your workspace and returned to the login screen.'
        }
        confirmLabel="Sign out"
        cancelLabel="Cancel"
        isLoading={isSigningOut}
        loadingLabel="Signing out..."
        onConfirm={handleConfirmSignOut}
        onCancel={() => {
          if (!isSigningOut) setIsSignOutConfirmOpen(false)
        }}
      />
    </div>
  )
}
