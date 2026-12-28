import { useState } from 'react'
import { BrandLogoIcon, ChevronRightIcon, CloseIcon, NavIcon } from './Icons'

function findGroupIdForPath(items, activePath) {
  const match = items.find(
    (item) =>
      item.children &&
      item.children.some(
        (child) =>
          child.path === activePath ||
          (activePath && activePath.startsWith(`${child.path}/`))
      ),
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
          className="fixed inset-0 z-35 block bg-slate-900/30 min-[901px]:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-40 flex h-screen w-[248px] shrink-0 flex-col border-r border-[#e3eceb] bg-white shadow-xl transition-transform duration-200 min-[901px]:sticky min-[901px]:translate-x-0 min-[901px]:shadow-none ${isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-[18px]">
          <button
            type="button"
            className="flex cursor-pointer items-center gap-3 border-none bg-transparent p-0 text-left text-slate-900"
            onClick={() => handleSelect('/overview')}
          >
              <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#b5e6db] bg-gradient-to-br from-[#f3fefb] to-[#c9f6ec] shadow-2xs">
                <BrandLogoIcon size={26} />
              </span>
                <span className="flex flex-col leading-none">
                  <span className="text-[19px] font-extrabold tracking-[-0.03em] text-[#0f2236]">
                    Esta
                  </span>
                  <span className="mt-0.5 text-[10.5px] font-semibold tracking-[0.03em] text-slate-500">
                    Accounts Manager
                  </span>
                </span>
              </button>

              <button
                type="button"
                className="inline-flex min-[901px]:hidden cursor-pointer rounded-lg border-none bg-transparent p-1.5 text-slate-500 hover:bg-[#f5faf9] hover:text-slate-900"
                onClick={onClose}
                aria-label="Close navigation menu"
              >
                <CloseIcon />
              </button>
            </div>

            <nav className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 pt-1 pb-4" aria-label="Main navigation">
              {items.map((item) => {
                if (!item.children) {
                  const isActive = activePath === item.path
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl border-none px-3.5 py-[11px] text-left text-[14.5px] transition-colors ${isActive
                          ? 'bg-[#edf7f6] font-semibold text-[#0d6e68]'
                          : 'bg-transparent font-medium text-slate-900 hover:bg-[#f5faf9]'
                        }`}
                      onClick={() => handleSelect(item.path)}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <span className="flex items-center gap-[11px]">
                        <NavIcon name={item.icon} />
                        <span>{item.label}</span>
                      </span>
                      {isActive && (
                        <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#0d6e68]" />
                      )}
                    </button>
                  )
                }

                const isExpanded = expandedGroup === item.id

                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl border-none bg-transparent px-3.5 py-[11px] text-left text-[14.5px] font-medium text-slate-900 transition-colors hover:bg-[#f5faf9]"
                      onClick={() => toggleGroup(item.id)}
                      aria-expanded={isExpanded}
                    >
                      <span>{item.label}</span>
                      <ChevronRightIcon
                        className={`shrink-0 text-slate-700 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''
                          }`}
                      />
                    </button>

                    {isExpanded && (
                      <ul className="mt-1 mb-1.5 ml-3.5 flex list-none flex-col gap-0.5 border-l border-[#dcebe9] py-1 pl-3.5">
                        {item.children.map((child) => {
                          const isActive = activePath === child.path
                          return (
                            <li key={child.id}>
                              <button
                                type="button"
                                className={`flex w-full cursor-pointer items-center justify-between rounded-lg border-none px-3 py-[9px] text-left text-sm transition-colors ${isActive
                                    ? 'bg-[#edf7f6] font-semibold text-[#0d6e68]'
                                    : 'bg-transparent font-medium text-slate-700 hover:bg-[#f5faf9] hover:text-slate-900'
                                  }`}
                                onClick={() => handleSelect(child.path)}
                                aria-current={isActive ? 'page' : undefined}
                              >
                                <span className="flex items-center gap-[11px]">
                                  <span
                                    className={`flex items-center ${isActive ? 'text-[#0d6e68]' : 'text-slate-500'
                                      }`}
                                  >
                                    <NavIcon name={child.icon} />
                                  </span>
                                  <span>{child.label}</span>
                                </span>
                                {isActive && (
                                  <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#0d6e68]" />
                                )}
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

            <div className="border-t border-[#e3eceb] px-5 pt-4 pb-5">
              <div className="text-sm font-bold leading-snug text-slate-900">{user.name}</div>
              <div className="mt-0.5 text-[13px] text-slate-500">{user.roleTitle}</div>
            </div>
          </aside>
        </>
        )
}
