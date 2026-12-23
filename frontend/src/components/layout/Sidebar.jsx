import { useState } from 'react'
import { BrandLogoIcon, ChevronRightIcon, CloseIcon, NavIcon } from './Icons'
import './Sidebar.css'

function findGroupIdForPath(items, activePath) {
  const match = items.find(
    (item) => item.children && item.children.some((child) => child.path === activePath),
  )
  return match ? match.id : null
}

export function Sidebar({
  items,
  activePath,
  onNavigate,
  user,
  isOpen,
  onClose,
}) {
  const [expandedGroup, setExpandedGroup] = useState(() =>
    findGroupIdForPath(items, activePath),
  )

  const toggleGroup = (groupId) => {
    setExpandedGroup((prev) => (prev === groupId ? null : groupId))
  }

  const handleSelect = (path) => {
    onNavigate(path)
    onClose?.()
  }

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__header">
          <button
            type="button"
            className="sidebar__brand"
            style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer' }}
            onClick={() => handleSelect('/overview')}
          >
            <span className="sidebar__logo">
              <BrandLogoIcon />
            </span>
            <span className="sidebar__brand-name">
              Ledgerline<span className="sidebar__brand-dot">.</span>
            </span>
          </button>

          <button
            type="button"
            className="sidebar__close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Main navigation">
          {items.map((item) => {
            if (!item.children) {
              const isActive = activePath === item.path
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                  onClick={() => handleSelect(item.path)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className="sidebar__link-content">
                    <NavIcon name={item.icon} />
                    <span>{item.label}</span>
                  </span>
                  {isActive && <span className="sidebar__active-dot" />}
                </button>
              )
            }

            const isExpanded = expandedGroup === item.id

            return (
              <div key={item.id} className="sidebar__group">
                <button
                  type="button"
                  className="sidebar__group-trigger"
                  onClick={() => toggleGroup(item.id)}
                  aria-expanded={isExpanded}
                >
                  <span>{item.label}</span>
                  <ChevronRightIcon
                    className={`sidebar__chevron ${isExpanded ? 'sidebar__chevron--open' : ''}`}
                  />
                </button>

                {isExpanded && (
                  <ul className="sidebar__sublist">
                    {item.children.map((child) => {
                      const isActive = activePath === child.path
                      return (
                        <li key={child.id}>
                          <button
                            type="button"
                            className={`sidebar__sublink ${isActive ? 'sidebar__sublink--active' : ''}`}
                            onClick={() => handleSelect(child.path)}
                            aria-current={isActive ? 'page' : undefined}
                          >
                            <span className="sidebar__sublink-content">
                              <span className="sidebar__sublink-icon">
                                <NavIcon name={child.icon} />
                              </span>
                              <span>{child.label}</span>
                            </span>
                            {isActive && <span className="sidebar__active-dot" />}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })}
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__user-name">{user.name}</div>
          <div className="sidebar__user-role">{user.roleTitle}</div>
        </div>
      </aside>
    </>
  )
}
