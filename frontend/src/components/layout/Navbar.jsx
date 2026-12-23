import { MenuIcon } from './Icons'

export function Navbar({
  sectionLabel,
  currentLabel,
  switchButtonLabel,
  onToggleRole,
  onSignOut,
  onOpenSidebar,
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#e3eceb] bg-white px-4 min-[901px]:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          className="inline-flex min-[901px]:hidden cursor-pointer rounded-lg border-none bg-transparent p-1.5 text-slate-900 hover:bg-[#f5faf9]"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
        >
          <MenuIcon />
        </button>

        <nav
          className="flex items-center gap-2.5 overflow-hidden text-ellipsis whitespace-nowrap text-sm"
          aria-label="Breadcrumb"
        >
          <span className="font-medium text-slate-500">{sectionLabel}</span>
          <span className="text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-slate-900">{currentLabel}</span>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <button
          type="button"
          className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-3 py-[7px] text-[12.5px] font-semibold text-slate-900 shadow-xs transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9] min-[541px]:px-4 min-[541px]:py-2 min-[541px]:text-[13.5px]"
          onClick={onToggleRole}
        >
          {switchButtonLabel}
        </button>
        <button
          type="button"
          className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-3 py-[7px] text-[12.5px] font-semibold text-slate-900 shadow-xs transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9] min-[541px]:px-4 min-[541px]:py-2 min-[541px]:text-[13.5px]"
          onClick={onSignOut}
        >
          Sign out
        </button>
      </div>
    </header>
  )
}
