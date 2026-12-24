import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import {
  findNavItemByPath,
  getNavigationForRole,
} from '../../config/navigation'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'
import { FloatingCalculator } from '../common/FloatingCalculator'

export function AppLayout({ activePath, onNavigate, children }) {
  const { role, user, switchButtonLabel, toggleRole, signOut } = useAuth()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  const navItems = getNavigationForRole(role)
  const { group, item } = findNavItemByPath(activePath, navItems)

  const handleToggleRole = () => {
    toggleRole()
    setIsSidebarOpen(false)
    onNavigate('/overview')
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
          switchButtonLabel={switchButtonLabel}
          onToggleRole={handleToggleRole}
          onSignOut={signOut}
          onOpenSidebar={() => setIsSidebarOpen(true)}
        />

        <main className="flex-1 p-[18px] min-[901px]:p-7">{children}</main>
      </div>

      <FloatingCalculator onOpenNotes={() => onNavigate('/finance/calculator')} />
    </div>
  )
}
