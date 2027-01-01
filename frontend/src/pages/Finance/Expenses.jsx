import { useMemo, useRef, useState } from 'react'
import { ModernDatePicker } from '../../components/ui/ModernDatePicker'
import { ModernSelect } from '../../components/ui/ModernSelect'

const ENTRY_TYPE_OPTIONS = [
    { value: 'all', label: 'All entries' },
    { value: 'Cash', label: 'Cash' },
    { value: 'Non-cash', label: 'Non-cash' },
]

const SORT_OPTIONS = [
    { value: 'newest', label: 'Newest date' },
    { value: 'oldest', label: 'Oldest date' },
    { value: 'highest', label: 'Highest amount' },
    { value: 'lowest', label: 'Lowest amount' },
]

const PAGE_SIZE_OPTIONS = [
    { value: 10, label: '10' },
    { value: 25, label: '25' },
    { value: 50, label: '50' },
]

function formatDisplayDate(iso) {
    if (!iso) return ''
    const [y, m, d] = String(iso).slice(0, 10).split('-')
    if (!y || !m || !d) return iso
    return `${d}-${m}-${y}`
}

function formatCurrency(amount) {
    return `₹${Number(amount || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`
}

function downloadCSV(filename, headers, rows) {
    const escape = (val) => {
        const str = String(val ?? '')
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`
        }
        return str
    }
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', filename)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
}

function normalizeCSVDate(raw) {
    const val = String(raw || '').trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val
    const ddmmyyyy = val.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/)
    if (ddmmyyyy) {
        return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`
    }
    return ''
}

export default function Expenses({
    entries = [],
    incomeEntries = [],
    onImportEntries,
    onNavigate,
    onEditEntry,
    canRecord = true,
}) {
    const [showExport, setShowExport] = useState(false)
    const [showImport, setShowImport] = useState(false)
    const [showCsvHelp, setShowCsvHelp] = useState(false)
    const [isFiltersOpen, setIsFiltersOpen] = useState(false)

    const [searchInput, setSearchInput] = useState('')
    const [appliedSearch, setAppliedSearch] = useState('')

    const [draftFilters, setDraftFilters] = useState({
        entryType: 'all',
        categoryGroup: 'all',
        category: 'all',
        subcategory: 'all',
        fromDate: '',
        toDate: '',
        sort: 'newest',
    })
    const [appliedFilters, setAppliedFilters] = useState(draftFilters)

    const [csvFile, setCsvFile] = useState(null)
    const [csvReview, setCsvReview] = useState(null)
    const [currentPage, setCurrentPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const csvInputRef = useRef(null)

    const groupOptions = useMemo(() => {
        const unique = Array.from(new Set(entries.map((e) => e.categoryGroup).filter(Boolean)))
        return [
            { value: 'all', label: 'All category groups' },
            ...unique.map((g) => ({ value: g, label: g })),
        ]
    }, [entries])

    const categoryOptions = useMemo(() => {
        const unique = Array.from(new Set(entries.map((e) => e.category).filter(Boolean)))
        return [
            { value: 'all', label: 'All categories' },
            ...unique.map((c) => ({ value: c, label: c })),
        ]
    }, [entries])

    const subcategoryOptions = useMemo(() => {
        const unique = Array.from(new Set(entries.map((e) => e.subcategory).filter(Boolean)))
        return [
            { value: 'all', label: 'All subcategories' },
            ...unique.map((s) => ({ value: s, label: s })),
        ]
    }, [entries])

    const filteredEntries = useMemo(() => {
        const q = (appliedSearch || searchInput).trim().toLowerCase()

        const list = entries.filter((item) => {
            if (q) {
                const hay = [
                    item.description,
                    item.category,
                    item.subcategory,
                    item.categoryGroup,
                    item.paymentMethod,
                    item.bankAccount,
                ]
                    .join(' ')
                    .toLowerCase()
                if (!hay.includes(q)) return false
            }

            if (appliedFilters.entryType !== 'all' && item.entryType !== appliedFilters.entryType) {
                return false
            }
            if (
                appliedFilters.categoryGroup !== 'all' &&
                item.categoryGroup !== appliedFilters.categoryGroup
            ) {
                return false
            }
            if (appliedFilters.category !== 'all' && item.category !== appliedFilters.category) {
                return false
            }
            if (
                appliedFilters.subcategory !== 'all' &&
                item.subcategory !== appliedFilters.subcategory
            ) {
                return false
            }
            if (appliedFilters.fromDate && item.date < appliedFilters.fromDate) {
                return false
            }
            if (appliedFilters.toDate && item.date > appliedFilters.toDate) {
                return false
            }
            return true
        })

        const sorted = [...list]
        if (appliedFilters.sort === 'oldest') {
            sorted.sort((a, b) => a.date.localeCompare(b.date))
        } else if (appliedFilters.sort === 'highest') {
            sorted.sort((a, b) => b.amount - a.amount)
        } else if (appliedFilters.sort === 'lowest') {
            sorted.sort((a, b) => a.amount - b.amount)
        } else {
            sorted.sort((a, b) => b.date.localeCompare(a.date))
        }
        return sorted
    }, [entries, appliedSearch, searchInput, appliedFilters])

    const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize))
    const safePage = Math.min(currentPage, totalPages)

    const paginatedEntries = useMemo(() => {
        const start = (safePage - 1) * pageSize
        return filteredEntries.slice(start, start + pageSize)
    }, [filteredEntries, safePage, pageSize])

    const pageNumbers = useMemo(() => {
        const pages = []
        for (let i = 1; i <= totalPages; i++) {
            pages.push(i)
        }
        return pages
    }, [totalPages])

    const handleApplyFilters = () => {
        setAppliedFilters(draftFilters)
        setCurrentPage(1)
    }

    const handleResetFilters = () => {
        const reset = {
            entryType: 'all',
            categoryGroup: 'all',
            category: 'all',
            subcategory: 'all',
            fromDate: '',
            toDate: '',
            sort: 'newest',
        }
        setDraftFilters(reset)
        setAppliedFilters(reset)
        setSearchInput('')
        setAppliedSearch('')
        setCurrentPage(1)
    }

    const handleExportIncomeCSV = () => {
        downloadCSV(
            'income-register.csv',
            ['Date', 'Description', 'Category', 'Category Group', 'Subcategory', 'Payment Method', 'Bank Account', 'Amount (INR)'],
            incomeEntries.map((e) => [
                e.date,
                e.description,
                e.category,
                e.categoryGroup || '',
                e.subcategory || '',
                e.paymentMethod,
                e.bankAccount || 'Bank not recorded',
                e.amount.toFixed(2),
            ])
        )
    }

    const handleExportExpensesCSV = () => {
        downloadCSV(
            'expenses-register.csv',
            ['Date', 'Description', 'Category', 'Category Group', 'Subcategory', 'Payment Method', 'Bank Account', 'Amount (INR)'],
            entries.map((e) => [
                e.date,
                e.description,
                e.category,
                e.categoryGroup || '',
                e.subcategory || '',
                e.paymentMethod,
                e.bankAccount || '',
                e.amount.toFixed(2),
            ])
        )
    }

    const handleExportCombinedCSV = () => {
        const rows = [
            ...incomeEntries.map((e) => [
                'Income',
                e.date,
                e.description,
                e.category,
                e.paymentMethod,
                e.amount.toFixed(2),
            ]),
            ...entries.map((e) => [
                'Expense',
                e.date,
                e.description,
                e.category,
                e.paymentMethod,
                e.amount.toFixed(2),
            ]),
        ]
        downloadCSV(
            'combined-finance.csv',
            ['Type', 'Date', 'Description', 'Category', 'Payment Method', 'Amount (INR)'],
            rows
        )
    }

    const handleDownloadTemplate = () => {
        downloadCSV(
            'expenses-import-template.csv',
            ['date', 'description', 'category', 'categoryGroup', 'subcategory', 'paymentMethod', 'bankAccount', 'amount'],
            [
                ['23-12-2026', 'Office internet bill', 'Office Utilities', 'Operating Expenses', 'Internet', 'UPI', 'HDFC Bank', '1499.00'],
            ]
        )
    }

    const handleReviewCSV = async () => {
        if (!csvFile) {
            setCsvReview({ ok: false, message: 'Please choose a CSV file first.' })
            return
        }
        if (!csvFile.name.toLowerCase().endsWith('.csv')) {
            setCsvReview({ ok: false, message: 'Only .csv files are supported.' })
            return
        }

        const text = await csvFile.text()
        const lines = text
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)

        if (lines.length < 2) {
            setCsvReview({ ok: false, message: 'CSV must include a header row and at least 1 data row.' })
            return
        }

        const dataRows = lines.slice(1)
        if (dataRows.length > 100) {
            setCsvReview({ ok: false, message: `Found ${dataRows.length} rows. Maximum 100 rows allowed per import.` })
            return
        }

        const parsed = []
        for (let i = 0; i < dataRows.length; i++) {
            const cols = dataRows[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''))
            const [rawDate, desc, cat, catGroup, subcat, method, bank, rawAmount] = cols
            const isoDate = normalizeCSVDate(rawDate)
            const amt = Number(rawAmount)

            if (!isoDate || !desc || !cat || !method || Number.isNaN(amt) || amt <= 0) {
                setCsvReview({
                    ok: false,
                    message: `Row ${i + 2} is invalid. Check date, description, category, paymentMethod, and amount.`,
                })
                return
            }

            const isCash = method.toLowerCase() === 'cash'
            parsed.push({
                id: `exp-csv-${Date.now()}-${i}`,
                date: isoDate,
                description: desc,
                category: cat,
                categoryGroup: catGroup || '',
                subcategory: subcat || '',
                paymentMethod: method,
                bankAccount: isCash ? '' : bank || 'Bank not recorded',
                amount: amt,
                entryType: isCash ? 'Cash' : 'Non-cash',
                locked: false,
            })
        }

        setCsvReview({
            ok: true,
            message: `${parsed.length} valid row(s) ready to import.`,
            rows: parsed,
        })
    }

    const handleConfirmImport = () => {
        if (!csvReview?.ok || !csvReview.rows?.length) return
        if (onImportEntries) {
            onImportEntries(csvReview.rows)
        }
        setCsvReview({
            ok: true,
            message: `Imported ${csvReview.rows.length} expense entry(s) into the register.`,
            rows: null,
        })
        setCsvFile(null)
        if (csvInputRef.current) csvInputRef.current.value = ''
    }

    return (
        <div className="mx-auto w-full max-w-[1400px] pb-8">
            <header className="mb-[22px] flex flex-col items-start justify-between gap-4 sm:flex-row">
                <div>
                    <p className="m-0 mb-1.5 text-xs font-bold tracking-[0.08em] text-[#0f766e] uppercase">
                        FY 2026–27 · INR
                    </p>
                    <h1 className="m-0 mb-1.5 text-[32px] font-bold leading-[1.15] tracking-[-0.02em] text-slate-900">
                        Expenses
                    </h1>
                    <p className="m-0 text-sm text-slate-500">
                        Record and review manual cash and bank transactions.
                    </p>
                </div>

                {canRecord && (
                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            className="inline-flex h-10 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border border-[#e3eceb] bg-white px-[18px] text-sm font-semibold text-slate-900 shadow-xs transition-colors hover:border-[#d3e2e0] hover:bg-[#f5faf9]"
                            onClick={() => {
                                if (onNavigate) onNavigate('/finance/expenses/refund')
                            }}
                        >
                            Expense refund
                        </button>

                        <button
                            type="button"
                            className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-5 text-sm font-semibold text-[#063d38] shadow-sm transition-all hover:brightness-97"
                            onClick={() => {
                                if (onNavigate) onNavigate('/finance/expenses/add')
                            }}
                        >
                            <span aria-hidden="true">+</span>
                            <span>Add expense</span>
                        </button>
                    </div>
                )}
            </header>

            {/* Export & Import Card */}
            <section
                className="mb-[18px] rounded-[18px] border border-[#e3eceb] bg-white px-5 py-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
                aria-label="Import and export tools"
            >
                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        className={`inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[11px] border transition-colors ${showExport
                                ? 'border-[#0f766e] bg-[#edf7f6] text-[#0f766e]'
                                : 'border-[#d3e2e0] bg-white text-slate-700 hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e]'
                            }`}
                        onClick={() => setShowExport((prev) => !prev)}
                        aria-expanded={showExport}
                        aria-label="Export CSV options"
                        title="Export CSV"
                    >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                    </button>

                    <button
                        type="button"
                        className={`inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-[11px] border transition-colors ${showImport
                                ? 'border-[#0f766e] bg-[#edf7f6] text-[#0f766e]'
                                : 'border-[#d3e2e0] bg-white text-slate-700 hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e]'
                            }`}
                        onClick={() => setShowImport((prev) => !prev)}
                        aria-expanded={showImport}
                        aria-label="Import CSV options"
                        title="Import CSV"
                    >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="17 8 12 3 7 8" />
                            <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                    </button>
                </div>

                {showExport && (
                    <div className="mt-3.5 rounded-[14px] border border-[#e3eceb] bg-[#f3f9f8] p-[18px]">
                        <p className="m-0 mb-3.5 text-[13px] text-slate-700">
                            Exports all dates. Customer receipts and payroll are not included.
                        </p>
                        <div className="flex flex-wrap gap-2.5">
                            <button
                                type="button"
                                className="inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#d3e2e0] bg-white px-4 text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#0f766e] hover:bg-[#edf7f6] hover:text-[#0d6e68]"
                                onClick={handleExportIncomeCSV}
                            >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                                <span>Income CSV</span>
                            </button>
                            <button
                                type="button"
                                className="inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#d3e2e0] bg-white px-4 text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#0f766e] hover:bg-[#edf7f6] hover:text-[#0d6e68]"
                                onClick={handleExportExpensesCSV}
                            >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                                <span>Expenses CSV</span>
                            </button>
                            <button
                                type="button"
                                className="inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#d3e2e0] bg-white px-4 text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#0f766e] hover:bg-[#edf7f6] hover:text-[#0d6e68]"
                                onClick={handleExportCombinedCSV}
                            >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                                <span>Combined CSV</span>
                            </button>
                        </div>
                    </div>
                )}

                {showImport && (
                    <div className="mt-3.5 rounded-[14px] border border-[#e3eceb] bg-[#f3f9f8] p-[18px]">
                        <h2 className="m-0 mb-1 text-[15px] font-semibold text-slate-900">Import expenses</h2>
                        <p className="m-0 mb-3 text-[13px] text-slate-500">
                            Use the template to prepare up to 100 rows, then review the file before importing.
                        </p>

                        <button
                            type="button"
                            className="mb-3.5 inline-flex cursor-pointer items-center gap-1.5 border-none bg-transparent p-0 text-[13px] font-semibold text-slate-700 hover:text-[#0f766e]"
                            onClick={() => setShowCsvHelp((prev) => !prev)}
                            aria-expanded={showCsvHelp}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                {showCsvHelp ? (
                                    <polyline points="18 15 12 9 6 15" />
                                ) : (
                                    <polyline points="6 9 12 15 18 9" />
                                )}
                            </svg>
                            <span>CSV formatting help</span>
                        </button>

                        {showCsvHelp && (
                            <div className="mb-3.5 rounded-[10px] border border-[#e3eceb] bg-white px-3.5 py-3 text-xs leading-relaxed text-slate-700">
                                Columns: <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">date</code> (DD-MM-YYYY or YYYY-MM-DD),{' '}
                                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">description</code>,{' '}
                                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">category</code>,{' '}
                                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">categoryGroup</code>,{' '}
                                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">subcategory</code>,{' '}
                                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">paymentMethod</code>,{' '}
                                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">bankAccount</code>,{' '}
                                <code className="rounded bg-[#edf7f6] px-1.5 py-0.5 text-[#0d6e68]">amount</code>. Maximum 100 rows per upload.
                            </div>
                        )}

                        <label htmlFor="expenses-csv-upload" className="mb-2 block text-[13px] font-semibold text-slate-900">
                            Choose CSV file
                        </label>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="flex h-11 min-w-0 flex-[1_1_320px] items-center gap-3 rounded-xl border border-[#d3e2e0] bg-white px-3">
                                <input
                                    ref={csvInputRef}
                                    id="expenses-csv-upload"
                                    type="file"
                                    accept=".csv,text/csv"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0] || null
                                        setCsvFile(file)
                                        setCsvReview(null)
                                    }}
                                />
                                <button
                                    type="button"
                                    className="cursor-pointer whitespace-nowrap rounded-md border-none bg-transparent px-1.5 py-1 text-[13px] font-semibold text-[#0d6e68] hover:bg-[#edf7f6]"
                                    onClick={() => csvInputRef.current?.click()}
                                >
                                    Choose File
                                </button>
                                <span
                                    className={`truncate text-[13px] ${!csvFile ? 'text-slate-500' : 'text-slate-900'
                                        }`}
                                >
                                    {csvFile ? csvFile.name : 'No file chosen'}
                                </span>
                            </div>

                            <button
                                type="button"
                                className="inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-4 text-[13px] font-semibold text-[#063d38] hover:brightness-97"
                                onClick={handleReviewCSV}
                            >
                                Review CSV
                            </button>

                            <button
                                type="button"
                                className="inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#d3e2e0] bg-white px-4 text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#0f766e] hover:bg-[#edf7f6] hover:text-[#0d6e68]"
                                onClick={handleDownloadTemplate}
                            >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                                <span>Template</span>
                            </button>
                        </div>

                        {csvReview && (
                            <div
                                className={`mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border px-3.5 py-2.5 text-[13px] ${csvReview.ok
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                        : 'border-red-200 bg-red-50 text-red-900'
                                    }`}
                                role={csvReview.ok ? 'status' : 'alert'}
                            >
                                <span>{csvReview.message}</span>
                                {csvReview.ok && csvReview.rows && (
                                    <button
                                        type="button"
                                        className="inline-flex h-[34px] cursor-pointer items-center rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-4 text-[13px] font-semibold text-[#063d38]"
                                        onClick={handleConfirmImport}
                                    >
                                        Import {csvReview.rows.length} row(s)
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </section>

            {/* Search, Filters & Table Card */}
            <section
                className="mb-[18px] rounded-[18px] border border-[#e3eceb] bg-white px-5 py-4 shadow-[0_4px_20px_rgba(15,23,42,0.03)]"
                aria-label="Expenses register"
            >
                <form
                    className="mb-3 flex items-center gap-2.5"
                    onSubmit={(e) => {
                        e.preventDefault()
                        setAppliedSearch(searchInput)
                        setCurrentPage(1)
                    }}
                >
                    <div className="relative flex flex-1 items-center">
                        <svg
                            className="pointer-events-none absolute left-3.5 text-slate-500"
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            aria-hidden="true"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            type="text"
                            className="h-11 w-full rounded-xl border border-[#d3e2e0] bg-white pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f766e] focus:ring-3 focus:ring-[#0f766e]/15 focus:outline-none"
                            placeholder="Search expense entries"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            aria-label="Search expense entries"
                        />
                    </div>

                    <button
                        type="submit"
                        className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#d3e2e0] bg-white text-slate-900 transition-colors hover:border-[#0f766e] hover:bg-[#edf7f6] hover:text-[#0f766e]"
                        aria-label="Apply search"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="5" y1="12" x2="19" y2="12" />
                            <polyline points="12 5 19 12 12 19" />
                        </svg>
                    </button>
                </form>

                <div className="mb-4 rounded-[14px] border border-[#e3eceb] bg-[#fbfdfd]">
                    <button
                        type="button"
                        className="flex h-11 w-full cursor-pointer items-center justify-between border-none bg-transparent px-4 text-sm font-semibold text-slate-900"
                        onClick={() => setIsFiltersOpen((prev) => !prev)}
                        aria-expanded={isFiltersOpen}
                    >
                        <span className="inline-flex items-center gap-2">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <line x1="4" y1="6" x2="20" y2="6" />
                                <line x1="7" y1="12" x2="17" y2="12" />
                                <line x1="10" y1="18" x2="14" y2="18" />
                            </svg>
                            <span>Filters</span>
                        </span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            {isFiltersOpen ? (
                                <polyline points="18 15 12 9 6 15" />
                            ) : (
                                <polyline points="6 9 12 15 18 9" />
                            )}
                        </svg>
                    </button>

                    {isFiltersOpen && (
                        <div className="border-t border-[#e3eceb] px-4 pt-1 pb-[18px]">
                            <div className="mt-3.5 grid grid-cols-1 gap-x-[18px] gap-y-3.5 sm:grid-cols-2 lg:grid-cols-3">
                                <ModernSelect
                                    id="exp-filter-entry-type"
                                    label="Entry type"
                                    value={draftFilters.entryType}
                                    onChange={(val) => setDraftFilters((p) => ({ ...p, entryType: val }))}
                                    options={ENTRY_TYPE_OPTIONS}
                                />

                                <ModernSelect
                                    id="exp-filter-category-group"
                                    label="Category group"
                                    value={draftFilters.categoryGroup}
                                    onChange={(val) => setDraftFilters((p) => ({ ...p, categoryGroup: val }))}
                                    options={groupOptions}
                                />

                                <ModernSelect
                                    id="exp-filter-category"
                                    label="Category"
                                    value={draftFilters.category}
                                    onChange={(val) => setDraftFilters((p) => ({ ...p, category: val }))}
                                    options={categoryOptions}
                                />

                                <ModernSelect
                                    id="exp-filter-subcategory"
                                    label="Subcategory"
                                    value={draftFilters.subcategory}
                                    onChange={(val) => setDraftFilters((p) => ({ ...p, subcategory: val }))}
                                    options={subcategoryOptions}
                                />

                                <ModernDatePicker
                                    id="exp-filter-from-date"
                                    label="From"
                                    value={draftFilters.fromDate}
                                    onChange={(val) => setDraftFilters((p) => ({ ...p, fromDate: val }))}
                                />

                                <ModernDatePicker
                                    id="exp-filter-to-date"
                                    label="To"
                                    value={draftFilters.toDate}
                                    onChange={(val) => setDraftFilters((p) => ({ ...p, toDate: val }))}
                                />

                                <ModernSelect
                                    id="exp-filter-sort"
                                    label="Sort"
                                    value={draftFilters.sort}
                                    onChange={(val) => setDraftFilters((p) => ({ ...p, sort: val }))}
                                    options={SORT_OPTIONS}
                                />
                            </div>

                            <div className="mt-4 flex items-center gap-3">
                                <button
                                    type="button"
                                    className="inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-full border border-[#0f766e]/30 bg-gradient-to-br from-[#90d5d0] to-[#67bdb7] px-4 text-[13px] font-semibold text-[#063d38] hover:brightness-97"
                                    onClick={handleApplyFilters}
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    <span>Apply</span>
                                </button>

                                <button
                                    type="button"
                                    className="cursor-pointer rounded-lg border-none bg-transparent px-2.5 py-1.5 text-[13px] font-semibold text-slate-500 hover:bg-[#f5faf9] hover:text-slate-900"
                                    onClick={handleResetFilters}
                                >
                                    Reset
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="w-full overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                        <thead>
                            <tr>
                                <th className="whitespace-nowrap border-b border-[#e3eceb] px-2.5 py-3 text-left text-xs font-semibold text-slate-500">
                                    Date
                                </th>
                                <th className="whitespace-nowrap border-b border-[#e3eceb] px-2.5 py-3 text-left text-xs font-semibold text-slate-500">
                                    Description
                                </th>
                                <th className="whitespace-nowrap border-b border-[#e3eceb] px-2.5 py-3 text-left text-xs font-semibold text-slate-500">
                                    Category
                                </th>
                                <th className="whitespace-nowrap border-b border-[#e3eceb] px-2.5 py-3 text-left text-xs font-semibold text-slate-500">
                                    Payment method
                                </th>
                                <th className="whitespace-nowrap border-b border-[#e3eceb] px-2.5 py-3 text-right text-xs font-semibold text-slate-500">
                                    Amount
                                </th>
                                <th className="whitespace-nowrap border-b border-[#e3eceb] px-2.5 py-3 text-right text-xs font-semibold text-slate-500">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedEntries.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                                        No expense entries match your current search or filters.
                                    </td>
                                </tr>
                            ) : (
                                paginatedEntries.map((entry) => (
                                    <tr key={entry.id}>
                                        <td className="border-b border-[#e3eceb] px-2.5 py-3.5 align-middle text-slate-900">
                                            {formatDisplayDate(entry.date)}
                                        </td>
                                        <td className="border-b border-[#e3eceb] px-2.5 py-3.5 align-middle">
                                            <div className="font-semibold text-slate-900">{entry.description}</div>
                                        </td>
                                        <td className="border-b border-[#e3eceb] px-2.5 py-3.5 align-middle text-slate-900">
                                            <div>{entry.category}</div>
                                            {entry.subcategory && (
                                                <div className="mt-0.5 text-xs text-slate-500">{entry.subcategory}</div>
                                            )}
                                            {entry.categoryGroup && (
                                                <div className="mt-0.5 text-xs text-[#0f766e]">
                                                    Group: {entry.categoryGroup}
                                                </div>
                                            )}
                                        </td>
                                        <td className="border-b border-[#e3eceb] px-2.5 py-3.5 align-middle text-slate-900">
                                            <div>{entry.paymentMethod}</div>
                                            {entry.bankAccount && (
                                                <div className="mt-0.5 text-xs text-slate-500">{entry.bankAccount}</div>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap border-b border-[#e3eceb] px-2.5 py-3.5 text-right align-middle font-semibold text-[#be123c]">
                                            {formatCurrency(entry.amount)}
                                        </td>
                                        <td className="border-b border-[#e3eceb] px-2.5 py-3.5 text-right align-middle">
                                            {entry.locked ? (
                                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-medium text-slate-500">
                                                    Locked
                                                </span>
                                            ) : canRecord && onEditEntry ? (
                                                <button
                                                    type="button"
                                                    onClick={() => onEditEntry(entry)}
                                                    className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full border border-[#d3e2e0] bg-white px-3.5 text-[12.5px] font-semibold text-slate-800 transition-colors hover:border-[#0f766e] hover:bg-[#edf7f6] hover:text-[#0d6e68]"
                                                >
                                                    Edit
                                                </button>
                                            ) : (
                                                <span className="text-[13px] text-slate-500">Recorded</span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 px-2.5 pt-4 pb-1 text-[13px] text-slate-500">
                    <span>
                        Expenses · {filteredEntries.length} entries · Page {safePage} of {totalPages}
                    </span>

                    <div className="flex flex-wrap items-center gap-3.5">
                        <div className="inline-flex items-center gap-2 text-[13px] text-slate-500">
                            <span>Rows</span>
                            <ModernSelect
                                id="expenses-rows-per-page"
                                value={pageSize}
                                onChange={(val) => {
                                    setPageSize(Number(val))
                                    setCurrentPage(1)
                                }}
                                options={PAGE_SIZE_OPTIONS}
                                compact
                                placement="top"
                            />
                        </div>

                        <div className="inline-flex items-center gap-1.5">
                            <button
                                type="button"
                                className="h-[34px] cursor-pointer rounded-[9px] border border-[#d3e2e0] bg-white px-3 text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e] disabled:cursor-not-allowed disabled:opacity-50"
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                disabled={safePage <= 1}
                            >
                                Previous
                            </button>

                            {pageNumbers.map((num) => (
                                <button
                                    key={num}
                                    type="button"
                                    className={`h-[34px] min-w-[34px] cursor-pointer rounded-[9px] border px-2 text-[13px] font-semibold transition-colors ${num === safePage
                                            ? 'border-[#0f766e] bg-[#0f766e] text-white'
                                            : 'border-[#d3e2e0] bg-white text-slate-900 hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e]'
                                        }`}
                                    onClick={() => setCurrentPage(num)}
                                    aria-current={num === safePage ? 'page' : undefined}
                                >
                                    {num}
                                </button>
                            ))}

                            <button
                                type="button"
                                className="h-[34px] cursor-pointer rounded-[9px] border border-[#d3e2e0] bg-white px-3 text-[13px] font-semibold text-slate-900 transition-colors hover:border-[#9ec4bf] hover:bg-[#f5faf9] hover:text-[#0f766e] disabled:cursor-not-allowed disabled:opacity-50"
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                disabled={safePage >= totalPages}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    )
}
