import { findNavItemByPath, getNavigationForRole } from '../config/navigation'
import { useAuth } from '../context/AuthContext'
import '../components/catalog/CatalogRecordsPage.css'

export function PlaceholderPage({ activePath, onNavigate }) {
  const { role } = useAuth()
  const navItems = getNavigationForRole(role)
  const { group, item } = findNavItemByPath(activePath, navItems)

  return (
    <section className="catalog-page">
      <header className="catalog-page__header">
        <div>
          <p className="catalog-page__eyebrow">
            FY 2026–27 · INR {group ? `· ${group.label}` : ''}
          </p>
          <h1 className="catalog-page__title">{item.label}</h1>
          <p className="catalog-page__subtitle">
            This section is ready to be connected to your workspace modules.
          </p>
        </div>
      </header>

      <div className="catalog-card">
        <div className="catalog-empty">
          <p className="catalog-empty__title">{item.label} workspace</p>
          <p className="catalog-empty__subtitle">
            Jump to Catalog to manage your Products and Services records.
          </p>
          <div style={{ marginTop: 18, display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              type="button"
              className="catalog-page__add-btn"
              onClick={() => onNavigate('/catalog/products')}
            >
              Open Products
            </button>
            <button
              type="button"
              className="navbar__pill-btn"
              onClick={() => onNavigate('/catalog/services')}
            >
              Open Services
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
