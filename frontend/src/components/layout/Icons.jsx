const baseProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export function BrandLogoIcon() {
  return (
    <svg {...baseProps} width={20} height={20} strokeWidth={1.8}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <line x1="8" y1="15" x2="8" y2="12" />
      <line x1="12" y1="15" x2="12" y2="9" />
      <line x1="16" y1="15" x2="16" y2="11" />
    </svg>
  )
}

export function ChevronRightIcon({ className }) {
  return (
    <svg {...baseProps} width={16} height={16} className={className}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  )
}

export function MenuIcon() {
  return (
    <svg {...baseProps} width={20} height={20}>
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
    </svg>
  )
}

export function CloseIcon() {
  return (
    <svg {...baseProps} width={20} height={20}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  )
}

const ICONS = {
  grid: (
    <svg {...baseProps}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  income: (
    <svg {...baseProps}>
      <path d="M17 7 7 17" />
      <path d="M15 17H7V9" />
    </svg>
  ),
  expenses: (
    <svg {...baseProps}>
      <path d="M7 17 17 7" />
      <path d="M9 7h8v8" />
    </svg>
  ),
  balanceSheet: (
    <svg {...baseProps}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18" />
      <path d="M12 10v10" />
    </svg>
  ),
  calculator: (
    <svg {...baseProps}>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <line x1="9" y1="7" x2="15" y2="7" />
      <line x1="9" y1="12" x2="9.01" y2="12" />
      <line x1="12" y1="12" x2="12.01" y2="12" />
      <line x1="15" y1="12" x2="15.01" y2="12" />
      <line x1="9" y1="16" x2="9.01" y2="16" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
      <line x1="15" y1="16" x2="15.01" y2="16" />
    </svg>
  ),
  notes: (
    <svg {...baseProps}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="13" y2="17" />
    </svg>
  ),
  document: (
    <svg {...baseProps}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <line x1="9" y1="13" x2="15" y2="13" />
      <line x1="9" y1="17" x2="13" y2="17" />
    </svg>
  ),
  quotation: (
    <svg {...baseProps}>
      <path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" />
      <line x1="8" y1="9" x2="16" y2="9" />
      <line x1="8" y1="13" x2="13" y2="13" />
    </svg>
  ),
  users: (
    <svg {...baseProps}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="3.5" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  store: (
    <svg {...baseProps}>
      <path d="M3 9 4.5 4h15L21 9" />
      <path d="M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9" />
      <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M9 20v-5h6v5" />
    </svg>
  ),
  box: (
    <svg {...baseProps}>
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  ),
  briefcase: (
    <svg {...baseProps}>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 13h18" />
    </svg>
  ),
  payroll: (
    <svg {...baseProps}>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <line x1="6" y1="12" x2="6.01" y2="12" />
      <line x1="18" y1="12" x2="18.01" y2="12" />
    </svg>
  ),
  building: (
    <svg {...baseProps}>
      <rect x="5" y="3" width="14" height="18" rx="1.5" />
      <path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01" />
      <path d="M10 21v-3h4v3" />
    </svg>
  ),
  bank: (
    <svg {...baseProps}>
      <path d="M3 9 12 3l9 6" />
      <path d="M4 9h16" />
      <path d="M6 10v7M10 10v7M14 10v7M18 10v7" />
      <path d="M3 20h18" />
    </svg>
  ),
  sliders: (
    <svg {...baseProps}>
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="8" cy="6" r="2" fill="var(--color-bg-surface)" />
      <circle cx="16" cy="12" r="2" fill="var(--color-bg-surface)" />
      <circle cx="10" cy="18" r="2" fill="var(--color-bg-surface)" />
    </svg>
  ),
  activity: (
    <svg {...baseProps}>
      <path d="M22 12h-4l-3 8-6-16-3 8H2" />
    </svg>
  ),
  plus: (
    <svg {...baseProps}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  tag: (
    <svg {...baseProps}>
      <path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  ),
  clock: (
    <svg {...baseProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  download: (
    <svg {...baseProps}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  upload: (
    <svg {...baseProps}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m17 8-5-5-5 5" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  calendar: (
    <svg {...baseProps}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  arrowRight: (
    <svg {...baseProps} width={16} height={16}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  ),
  arrowUpRight: (
    <svg {...baseProps} width={15} height={15}>
      <path d="M7 17 17 7" />
      <path d="M9 7h8v8" />
    </svg>
  ),
  barChartBox: (
    <svg {...baseProps}>
      <line x1="6" y1="20" x2="6" y2="14" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="18" y1="20" x2="18" y2="10" />
    </svg>
  ),
}

export function NavIcon({ name }) {
  return ICONS[name] ?? null
}
