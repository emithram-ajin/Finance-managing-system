import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import {
  findNavItemByPath,
  getNavigationForRole,
} from '../../config/navigation'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'
import './AppLayout.css'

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
    <div className="app-layout">
      <Sidebar
        items={navItems}
        activePath={item.path}
        onNavigate={onNavigate}
        user={user}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="app-layout__main">
        <Navbar
          sectionLabel={group ? group.label : 'Workspace'}
          currentLabel={item.label}
          switchButtonLabel={switchButtonLabel}
          onToggleRole={handleToggleRole}
          onSignOut={signOut}
          onOpenSidebar={() => setIsSidebarOpen(true)}
        />

        <main className="app-layout__content">{children}</main>
      </div>
    </div>
  )
}
