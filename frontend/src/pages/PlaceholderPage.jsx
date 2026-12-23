import { findNavItemByPath, getNavigationForRole } from '../config/navigation'
import { useAuth } from '../context/AuthContext'

export function PlaceholderPage({ activePath, onNavigate }) {
  const { role } = useAuth()
  const navItems = getNavigationForRole(role)
  const { group, item } = findNavItemByPath(activePath, navItems)

  return (
        <section className="mx-auto max-w-[1200px]">
          <header className="mb-6 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
            <div>
                <p className="m-0 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
                  FY 2026–27 · INR {group ? `· ${group.label}` : ''}
                </p>
                  <h1 className="my-1.5 text-[31px] font-bold leading-[1.15] tracking-[-0.025em] text-slate-900">
                    {item.label}
                  </h1>
                  <p className="m-0 text-[14.5px] text-slate-500">
                    This section is ready to be connected to your workspace modules.
                  </p>
                </div>
              </header>

                    <div className="overflow-hidden rounded-2xl border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
                      <div className="px-6 py-[58px] text-center">
                        <p className="m-0 text-[15.5px] font-semibold text-slate-900">
                          {item.label} workspace
                        </p>
                        <p className="mt-1.5 mb-0 text-sm text-slate-500">
                          Jump to Catalog to manage your Products and Services records.
                        </p>
                          <div className="mt-[18px] flex flex-wrap justify-center gap-2.5">
                            <button
                              type="button"
                              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-5 py-2.5 text-sm font-semibold text-[#0b2e2c] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[filter,transform] hover:brightness-97 active:translate-y-px"
                              onClick={() => onNavigate('/catalog/products')}
                            >
                              Open Products
                            </button>
                            <button
                              type="button"
                              className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-4 py-2 text-[13.5px] font-semibold text-slate-900 shadow-xs transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9]"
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
