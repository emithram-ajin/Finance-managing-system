import { MenuIcon } from './Icons'
import './Navbar.css'

export function Navbar({
  sectionLabel,
  currentLabel,
  switchButtonLabel,
  onToggleRole,
  onSignOut,
  onOpenSidebar,
}) {
  return (
    <header className="navbar">
      <div className="navbar__left">
        <button
          type="button"
          className="navbar__menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
        >
          <MenuIcon />
        </button>

        <nav className="navbar__breadcrumb" aria-label="Breadcrumb">
          <span className="navbar__breadcrumb-root">{sectionLabel}</span>
          <span className="navbar__breadcrumb-sep" aria-hidden="true">
            /
          </span>
          <span className="navbar__breadcrumb-current">{currentLabel}</span>
        </nav>
      </div>

      <div className="navbar__actions">
        <button
          type="button"
          className="navbar__pill-btn"
          onClick={onToggleRole}
        >
          {switchButtonLabel}
        </button>
        <button
          type="button"
          className="navbar__pill-btn"
          onClick={onSignOut}
        >
          Sign out
        </button>
      </div>
    </header>
  )
}
