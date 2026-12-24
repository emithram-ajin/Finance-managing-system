import { useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { ROLES } from '../../config/navigation'
import { ChevronRightIcon, NavIcon } from '../../components/layout/Icons'
import { CashFlowDatePopover } from './CashFlowDatePopover'
import {
  CATALOG_SUMMARY,
  DEFAULT_TRANSACTIONS,
  EXPENSE_MIX,
  FINANCIAL_YEAR,
  GRANULARITY_LABELS,
  KPI_SUMMARY,
  MONTHLY_CASH_FLOW,
  PAYMENTS_SUMMARY,
  QUICK_ACTIONS,
  RECENT_ACTIVITY,
  buildCashFlowBuckets,
  formatINR,
  formatShortDate,
} from './overviewData'
import './OverviewPage.css'

const RANGE_OPTIONS = [
  { id: '3m', label: '3 mo' },
  { id: '6m', label: '6 mo' },
  { id: 'fy', label: 'Full FY' },
]

const TABLE_TOGGLE_LABELS = {
  day: { show: 'View daily amounts', hide: 'Hide daily amounts', col: 'Day' },
  week: { show: 'View weekly amounts', hide: 'Hide weekly amounts', col: 'Week' },
  month: { show: 'View monthly amounts', hide: 'Hide monthly amounts', col: 'Month' },
  year: { show: 'View yearly amounts', hide: 'Hide yearly amounts', col: 'Year' },
}

function CollapsibleSection({ icon, title, meta, defaultOpen = true, children }) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <section className="overview-section">
      <button
        type="button"
        className="overview-section__header"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <span className="overview-section__title-wrap">
          <span className="overview-section__icon">
            <NavIcon name={icon} />
          </span>
          <span className="overview-section__title">
            {title}
            {meta && <span className="overview-section__meta"> {meta}</span>}
          </span>
        </span>
        <ChevronRightIcon
          className={`overview-section__chevron ${isOpen ? '' : 'overview-section__chevron--collapsed'}`}
        />
      </button>

      {isOpen && <div className="overview-section__body">{children}</div>}
    </section>
  )
}

function ExpenseDonut({ items }) {
  const total = items.reduce((sum, item) => sum + item.amount, 0)
  const radius = 58
  const circumference = 2 * Math.PI * radius

  const segments = items.reduce((acc, item) => {
    const fraction = total > 0 ? item.amount / total : 0
    const dash = fraction * circumference
    const prevEnd = acc.length > 0 ? acc[acc.length - 1].offset + acc[acc.length - 1].dash : 0
    return [...acc, { ...item, dash, offset: prevEnd }]
  }, [])

  return (
    <div className="donut-wrap">
      <svg className="donut-svg" viewBox="0 0 152 152" role="img" aria-label="Expense mix chart">
        <circle
          cx="76"
          cy="76"
          r={radius}
          fill="none"
          stroke="#e9f2f1"
          strokeWidth="18"
        />
        {segments.map((seg) => (
          <circle
            key={seg.id}
            cx="76"
            cy="76"
            r={radius}
            fill="none"
            stroke={seg.color}
            strokeWidth="18"
            strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
            strokeDashoffset={-seg.offset}
            transform="rotate(-90 76 76)"
          />
        ))}
        <text
          x="76"
          y="69"
          textAnchor="middle"
          fontSize="12"
          fill="#64748b"
          fontWeight="500"
        >
          Total spent
        </text>
        <text
          x="76"
          y="89"
          textAnchor="middle"
          fontSize="16"
          fill="#0f172a"
          fontWeight="750"
        >
          {formatINR(total)}
        </text>
      </svg>
    </div>
  )
}

function HeroArcGraphic() {
  const ticks = Array.from({ length: 30 }, (_, i) => i)
  return (
    <svg className="overview-hero__arc" viewBox="0 0 280 240" aria-hidden="true">
      <path
        d="M 45 215 A 110 110 0 1 1 235 215"
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M 45 215 A 110 110 0 0 1 205 68"
        fill="none"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      {ticks.map((i) => {
        const angle = (-165 + (i * 150) / (ticks.length - 1)) * (Math.PI / 180)
        const r1 = 80
        const r2 = i % 5 === 0 ? 70 : 75
        return (
          <line
            key={i}
            x1={140 + Math.cos(angle) * r1}
            y1={170 + Math.sin(angle) * r1}
            x2={140 + Math.cos(angle) * r2}
            y2={170 + Math.sin(angle) * r2}
            stroke="rgba(255,255,255,0.45)"
            strokeWidth={i % 5 === 0 ? 2 : 1.2}
          />
        )
      })}
    </svg>
  )
}

export function OverviewPage({ onNavigate, incomeEntries, expenseEntries }) {
  const { role, user } = useAuth()
  const [range, setRange] = useState('fy')
  const [customFilter, setCustomFilter] = useState(null)
  const [showMonthlyTable, setShowMonthlyTable] = useState(false)

  const transactions = useMemo(() => {
    if (!incomeEntries && !expenseEntries) return DEFAULT_TRANSACTIONS
    const incomes = (incomeEntries ?? []).map((e) => ({
      id: e.id,
      date: e.date,
      type: 'income',
      amount: Number(e.amount) || 0,
      title: e.description || e.category || 'Income',
      subtitle: `${e.category || 'Income'} · ${e.date}`,
    }))
    const expenses = (expenseEntries ?? []).map((e) => ({
      id: e.id,
      date: e.date,
      type: 'expense',
      amount: Number(e.amount) || 0,
      title: e.description || e.category || 'Expense',
      subtitle: `${e.category || 'Expense'} · ${e.date}`,
    }))
    return [...incomes, ...expenses]
  }, [incomeEntries, expenseEntries])

  const activeGranularity = customFilter ? customFilter.granularity : 'month'

  const chartSeries = useMemo(() => {
    if (customFilter) {
      return buildCashFlowBuckets(
        transactions,
        customFilter.start,
        customFilter.end,
        customFilter.granularity,
      )
    }
    if (range === '3m') return MONTHLY_CASH_FLOW.slice(6, 9) // Oct - Dec
    if (range === '6m') return MONTHLY_CASH_FLOW.slice(3, 9) // Jul - Dec
    return MONTHLY_CASH_FLOW
  }, [customFilter, range, transactions])

  const maxValue = useMemo(() => {
    return Math.max(
      ...chartSeries.flatMap((m) => [m.income, m.expenses]),
      1,
    )
  }, [chartSeries])

  const rangeTotals = useMemo(
    () =>
      chartSeries.reduce(
        (acc, m) => ({
          income: acc.income + m.income,
          expenses: acc.expenses + m.expenses,
        }),
        { income: 0, expenses: 0 },
      ),
    [chartSeries],
  )

  const cashFlowSubtitle = useMemo(() => {
    if (customFilter) {
      return `${formatShortDate(customFilter.start)} – ${formatShortDate(customFilter.end)} · ${GRANULARITY_LABELS[customFilter.granularity]}`
    }
    return FINANCIAL_YEAR.rangeLabel
  }, [customFilter])

  const tableLabels = TABLE_TOGGLE_LABELS[activeGranularity]

  const handlePresetRange = (nextRange) => {
    setCustomFilter(null)
    setRange(nextRange)
  }

  const handleApplyCustomFilter = (filter) => {
    setCustomFilter(filter)
    setRange(null)
  }

  const handleResetCustomFilter = () => {
    setCustomFilter(null)
    setRange('fy')
  }

  const visibleQuickActions = useMemo(
    () => QUICK_ACTIONS.filter((action) => !action.adminOnly || role === ROLES.ADMIN),
    [role],
  )

  const dashboardTitle =
    role === ROLES.ADMIN ? 'Admin dashboard' : 'Accounts Manager dashboard'

  return (
    <div className="overview">
      {/* Hero Banner */}
      <section className="overview-hero">
        <div className="overview-hero__content">
          <p className="overview-hero__eyebrow">{FINANCIAL_YEAR.label}</p>
          <h1 className="overview-hero__title">{dashboardTitle}</h1>
          <p className="overview-hero__subtitle">
            Track cash movements, customer balances and team activity for {user.name}.
          </p>
          <div className="overview-hero__actions">
            <button
              type="button"
              className="overview-hero__btn"
              onClick={() => onNavigate?.('/sales/invoices')}
            >
              <NavIcon name="document" />
              <span>Generate invoice</span>
            </button>
            <button
              type="button"
              className="overview-hero__btn"
              onClick={() => onNavigate?.('/finance/income')}
            >
              <NavIcon name="plus" />
              <span>Record income</span>
            </button>
          </div>
        </div>
        <HeroArcGraphic />
      </section>

      {/* Top KPI Cards */}
      <section className="overview-kpis" aria-label="Financial summary">
        <article className="kpi-card">
          <span className="kpi-card__icon kpi-card__icon--income">
            <NavIcon name="income" />
          </span>
          <div>
            <div className="kpi-card__label">Recorded income</div>
            <div className="kpi-card__value kpi-card__value--income">
              {formatINR(KPI_SUMMARY.recordedIncome)}
            </div>
            <div className="kpi-card__meta">Current financial year</div>
          </div>
        </article>

        <article className="kpi-card">
          <span className="kpi-card__icon kpi-card__icon--expense">
            <NavIcon name="expenses" />
          </span>
          <div>
            <div className="kpi-card__label">Recorded expenses</div>
            <div className="kpi-card__value kpi-card__value--expense">
              {formatINR(KPI_SUMMARY.recordedExpenses)}
            </div>
            <div className="kpi-card__meta">Current financial year</div>
          </div>
        </article>

        <article className="kpi-card">
          <span className="kpi-card__icon kpi-card__icon--net">₹</span>
          <div>
            <div className="kpi-card__label">Net recorded cash</div>
            <div className="kpi-card__value kpi-card__value--net">
              {formatINR(KPI_SUMMARY.netRecordedCash)}
            </div>
            <div className="kpi-card__meta">Current financial year</div>
          </div>
        </article>
      </section>

      {/* Cash trends */}
      <CollapsibleSection icon="barChartBox" title="Cash trends">
        <div className="trends-grid">
          <div className="trends-card">
            <div className="trends-card__header">
              <div>
                <h2 className="trends-card__title">Cash flow</h2>
                <p className="trends-card__subtitle">{cashFlowSubtitle}</p>
              </div>
              <div className="trends-controls">
                <div className="segmented-control" role="tablist" aria-label="Date range presets">
                  {RANGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={!customFilter && range === opt.id}
                      className={`segmented-control__btn ${!customFilter && range === opt.id ? 'segmented-control__btn--active' : ''}`}
                      onClick={() => handlePresetRange(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <CashFlowDatePopover
                  isActive={Boolean(customFilter)}
                  activeFilter={customFilter}
                  onApply={handleApplyCustomFilter}
                  onReset={handleResetCustomFilter}
                />
              </div>
            </div>

            <div className="cash-legend">
              <span className="cash-legend__item">
                <span className="legend-dot legend-dot--income" />
                Income <strong>{formatINR(rangeTotals.income)}</strong>
              </span>
              <span className="cash-legend__item">
                <span className="legend-dot legend-dot--expense" />
                Expenses <strong>{formatINR(rangeTotals.expenses)}</strong>
              </span>
            </div>

            <div className="bar-chart-scroll">
              <div
                className="bar-chart"
                style={{
                  '--bar-count': Math.max(chartSeries.length, 1),
                  minWidth:
                    chartSeries.length > 14
                      ? `${chartSeries.length * 64}px`
                      : '100%',
                }}
              >
                <div className="bar-chart__grid" aria-hidden="true">
                  <span className="bar-chart__grid-line" />
                  <span className="bar-chart__grid-line" />
                  <span className="bar-chart__grid-line" />
                  <span className="bar-chart__grid-line" />
                  <span className="bar-chart__grid-line" />
                </div>

                <div className="bar-chart__bars">
                  {chartSeries.map((item) => (
                    <div key={item.key ?? item.month} className="bar-group">
                      {item.income > 0 && (
                        <div
                          className="bar bar--income"
                          style={{ height: `${Math.max((item.income / maxValue) * 100, 6)}%` }}
                          title={`${item.label ?? item.month} Income: ${formatINR(item.income)}`}
                        />
                      )}
                      {item.expenses > 0 && (
                        <div
                          className="bar bar--expense"
                          style={{ height: `${Math.max((item.expenses / maxValue) * 100, 6)}%` }}
                          title={`${item.label ?? item.month} Expenses: ${formatINR(item.expenses)}`}
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div className="bar-chart__labels">
                  {chartSeries.map((item) => (
                    <span
                      key={item.key ?? item.month}
                      className="bar-chart__label"
                      title={item.label ?? item.month}
                    >
                      {item.label ?? item.month}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="trends-card__link-btn"
              onClick={() => setShowMonthlyTable((prev) => !prev)}
            >
              {showMonthlyTable ? tableLabels.hide : tableLabels.show}
            </button>

            {showMonthlyTable && (
              <div className="monthly-table-wrap">
                <table className="monthly-table">
                  <thead>
                    <tr>
                      <th>{tableLabels.col}</th>
                      <th>Income</th>
                      <th>Expenses</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chartSeries.map((row) => (
                      <tr key={row.key ?? row.month}>
                        <td>{row.label ?? row.month}</td>
                        <td>{formatINR(row.income)}</td>
                        <td>{formatINR(row.expenses)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="trends-card">
            <div>
              <h2 className="trends-card__title">Expense mix</h2>
              <p className="trends-card__subtitle">
                {EXPENSE_MIX.length} expenses · one slice per entry
              </p>
            </div>

            <ExpenseDonut items={EXPENSE_MIX} />

            <div className="expense-list">
              {EXPENSE_MIX.map((item) => (
                <div key={item.id} className="expense-item">
                  <div className="expense-item__left">
                    <span
                      className="legend-dot legend-dot--circle"
                      style={{ backgroundColor: item.color }}
                    />
                    <div>
                      <div className="expense-item__title">{item.title}</div>
                      <div className="expense-item__sub">{item.subtitle}</div>
                    </div>
                  </div>
                  <div className="expense-item__amount">{formatINR(item.amount)}</div>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="trends-outline-btn"
              onClick={() => onNavigate?.('/finance/expenses')}
            >
              <span>View expense register</span>
              <NavIcon name="arrowUpRight" />
            </button>
          </div>
        </div>
      </CollapsibleSection>

      {/* Payments & invoices */}
      <CollapsibleSection icon="tag" title="Payments & invoices" defaultOpen={false}>
        <div className="payments-grid">
          {PAYMENTS_SUMMARY.map((item) => (
            <div key={item.id} className="mini-stat-card">
              <div className="mini-stat-card__label">{item.label}</div>
              <div className="mini-stat-card__value">{item.value}</div>
            </div>
          ))}
        </div>
      </CollapsibleSection>

      {/* Recent cash activity */}
      <CollapsibleSection
        icon="clock"
        title="Recent cash activity"
        meta={`${RECENT_ACTIVITY.length} latest`}
        defaultOpen={false}
      >
        <div className="activity-list">
          {RECENT_ACTIVITY.map((entry) => (
            <div key={entry.id} className="activity-row">
              <div>
                <div className="activity-row__title">{entry.title}</div>
                <div className="activity-row__sub">{entry.subtitle}</div>
              </div>
              <div
                className={`activity-row__amount ${
                  entry.type === 'income'
                    ? 'activity-row__amount--income'
                    : 'activity-row__amount--expense'
                }`}
              >
                {entry.amount}
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="activity-footer-btn"
          onClick={() => onNavigate?.('/finance/income')}
        >
          <span>Income</span>
          <NavIcon name="arrowRight" />
        </button>
      </CollapsibleSection>

      {/* CSV tools */}
      <CollapsibleSection icon="download" title="CSV tools" defaultOpen={false}>
        <div className="csv-toolbar">
          <button
            type="button"
            className="icon-square-btn"
            aria-label="Export CSV"
            title="Export CSV"
          >
            <NavIcon name="download" />
          </button>
          <button
            type="button"
            className="icon-square-btn"
            aria-label="Import CSV"
            title="Import CSV"
          >
            <NavIcon name="upload" />
          </button>
        </div>
      </CollapsibleSection>

      {/* Quick actions */}
      <CollapsibleSection icon="plus" title="Quick actions" defaultOpen={false}>
        <div className="quick-actions">
          {visibleQuickActions.map((action) => (
            <button
              key={action.id}
              type="button"
              className="quick-action-pill"
              onClick={() => onNavigate?.(action.path)}
            >
              <NavIcon name={action.icon} />
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      </CollapsibleSection>

      {/* Customers & catalog */}
      <CollapsibleSection icon="grid" title="Customers & catalog" defaultOpen={false}>
        <div className="catalog-grid">
          {CATALOG_SUMMARY.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`catalog-card ${item.highlighted ? 'catalog-card--highlighted' : ''}`}
              onClick={() => onNavigate?.(item.path)}
            >
              <span className="catalog-card__icon">
                <NavIcon name={item.icon} />
              </span>
              <div className="catalog-card__label">{item.label}</div>
              <div className="catalog-card__value">{item.value}</div>
            </button>
          ))}
        </div>
      </CollapsibleSection>

      {/* Footer note */}
      <p className="overview-disclaimer">
        Cash totals reflect manually recorded income and expenses only; staff payments and customer
        receipts are tracked separately. Net recorded cash is not accounting profit.
      </p>
    </div>
  )
}
