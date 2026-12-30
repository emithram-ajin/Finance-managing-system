import { useEffect, useState } from 'react'
import { ModernSelect } from '../../components/ui/ModernSelect'
import { sweetAlert } from '../../components/common/SweetAlert'
import {
  createCategory,
  createCategoryGroup,
  deleteCategory,
  deleteCategoryGroup,
  getCategories,
  updateCategory,
  updateCategoryGroup,
} from '../../services/categoryService'

const STORAGE_KEY = 'ledgerline_categories_v1'

const INITIAL_DATA = {
  income: [
    {
      id: 'grp-anusuya',
      name: 'Anusuya T',
      isUngrouped: false,
      categories: [],
    },
    {
      id: 'grp-aparna',
      name: 'Aparna',
      isUngrouped: false,
      categories: [
        {
          id: 'cat-vvvv',
          name: 'vvvv',
          subcategories: ['ttttt'],
        },
      ],
    },
    {
      id: 'grp-employee',
      name: 'employee',
      isUngrouped: false,
      categories: [
        {
          id: 'cat-emp-1',
          name: 'Salary & Incentives',
          subcategories: [],
        },
      ],
    },
    {
      id: 'grp-travel',
      name: 'TRAVEL',
      isUngrouped: false,
      categories: [
        {
          id: 'cat-travel-1',
          name: 'Reimbursements',
          subcategories: [],
        },
      ],
    },
    {
      id: 'grp-tttt',
      name: 'tttt',
      isUngrouped: false,
      categories: [],
    },
    {
      id: 'grp-ungrouped-inc',
      name: 'Ungrouped',
      isUngrouped: true,
      categories: [
        { id: 'cat-u-1', name: 'Direct Sales', subcategories: [] },
        { id: 'cat-u-2', name: 'Service Fees', subcategories: [] },
        { id: 'cat-u-3', name: 'Consulting', subcategories: [] },
        { id: 'cat-u-4', name: 'Commission', subcategories: [] },
        { id: 'cat-u-5', name: 'Rental Income', subcategories: [] },
        { id: 'cat-u-6', name: 'Miscellaneous Receipt', subcategories: [] },
      ],
    },
  ],
  expenses: [
    {
      id: 'grp-exp-operating',
      name: 'Operating',
      isUngrouped: false,
      categories: [
        {
          id: 'cat-exp-rent',
          name: 'Office Rent',
          subcategories: ['Monthly Lease', 'Maintenance'],
        },
        {
          id: 'cat-exp-utils',
          name: 'Utilities',
          subcategories: ['Electricity', 'Internet'],
        },
      ],
    },
    {
      id: 'grp-ungrouped-exp',
      name: 'Ungrouped',
      isUngrouped: true,
      categories: [
        { id: 'cat-exp-misc', name: 'Miscellaneous Expense', subcategories: [] },
      ],
    },
  ],
}

function loadCategoriesData() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_DATA
    const parsed = JSON.parse(raw)
    if (parsed && Array.isArray(parsed.income) && Array.isArray(parsed.expenses)) {
      return parsed
    }
    return INITIAL_DATA
  } catch {
    return INITIAL_DATA
  }
}

function saveCategoriesData(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Ignore storage errors
  }
}

function FolderIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  )
}

function ChevronIcon({ expanded }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

function PlusIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}

function EditIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  )
}

function TagIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  )
}

function SubArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="15 10 20 15 15 20" />
      <path d="M4 4v7a4 4 0 0 0 4 4h12" />
    </svg>
  )
}

const ICON_BTN_CLASS =
  'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#e3eceb] bg-white text-slate-600 transition-colors hover:border-[#cddfdc] hover:bg-[#f5faf9]'

export function CategoriesPage() {
  const [data, setData] = useState(loadCategoriesData)
  const [activeTab, setActiveTab] = useState('income')
  const [expandedGroups, setExpandedGroups] = useState({
    'grp-anusuya': true,
    'grp-aparna': true,
  })
  const [modal, setModal] = useState(null)
  const [inputPrimary, setInputPrimary] = useState('')
  const [modalGroupId, setModalGroupId] = useState('')
  const [modalSubcategories, setModalSubcategories] = useState([])
  const [modalError, setModalError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const groups = data[activeTab] || []

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const remote = await getCategories()
        if (active && remote) {
          setData(remote)
          saveCategoriesData(remote)
        }
      } catch {
        // Keep cached/default categories if API is unavailable
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const updateGroups = (updater) => {
    setData((prev) => {
      const next = {
        ...prev,
        [activeTab]: updater(prev[activeTab] || []),
      }
      saveCategoriesData(next)
      return next
    })
  }

  const toggleGroup = (groupId) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }))
  }

  const openModal = (config) => {
    setModal(config)
    setInputPrimary(config.initialPrimary || '')
    setModalGroupId(config.groupId || '')
    setModalSubcategories(config.initialSubcategories || [])
    setModalError('')
  }

  const closeModal = () => {
    setModal(null)
    setInputPrimary('')
    setModalGroupId('')
    setModalSubcategories([])
    setModalError('')
  }

  const handleDeleteGroup = async (groupId) => {
    const target = groups.find((g) => g.id === groupId)
    const { isConfirmed } = await sweetAlert.confirm(
      'Delete group?',
      `Delete "${target?.name || 'this group'}" and all categories inside it?`,
      'Delete'
    )
    if (!isConfirmed) return

    try {
      await deleteCategoryGroup(groupId)
      updateGroups((list) => list.filter((g) => g.id !== groupId))
      await sweetAlert.success('Deleted', `${target?.name || 'Group'} removed.`)
    } catch (err) {
      await sweetAlert.error('Delete failed', err?.message || 'Unable to delete group.')
    }
  }

  const handleDeleteCategory = async (groupId, categoryId) => {
    const group = groups.find((g) => g.id === groupId)
    const cat = group?.categories.find((c) => c.id === categoryId)
    const { isConfirmed } = await sweetAlert.confirm(
      'Delete category?',
      `Delete "${cat?.name || 'this category'}"?`,
      'Delete'
    )
    if (!isConfirmed) return

    try {
      const updatedGroup = await deleteCategory(groupId, categoryId)
      if (updatedGroup) {
        updateGroups((list) =>
          list.map((g) => (g.id === groupId ? updatedGroup : g))
        )
      } else {
        updateGroups((list) =>
          list.map((g) =>
            g.id === groupId
              ? { ...g, categories: g.categories.filter((c) => c.id !== categoryId) }
              : g
          )
        )
      }
      await sweetAlert.success('Deleted', `${cat?.name || 'Category'} removed.`)
    } catch (err) {
      await sweetAlert.error(
        'Delete failed',
        err?.message || 'Unable to delete category.'
      )
    }
  }

  const handleModalSubmit = async (e) => {
    e.preventDefault()
    const name = inputPrimary.trim()
    if (!name) {
      setModalError('Name is required.')
      return
    }

    const parsedSubs = modalSubcategories
      .map((s) => s.trim())
      .filter(Boolean)

    setIsSaving(true)
    setModalError('')
    try {
      if (modal.type === 'add-group') {
        const created = await createCategoryGroup({ kind: activeTab, name })
        const newGroup = created || {
          id: `grp-${Date.now()}`,
          name,
          isUngrouped: false,
          categories: [],
        }
        updateGroups((list) => {
          const ungroupedIdx = list.findIndex((g) => g.isUngrouped)
          if (ungroupedIdx === -1) return [...list, newGroup]
          const copy = [...list]
          copy.splice(ungroupedIdx, 0, newGroup)
          return copy
        })
        setExpandedGroups((prev) => ({ ...prev, [newGroup.id]: true }))
        closeModal()
        await sweetAlert.success('Saved', `Group "${newGroup.name}" created.`)
      } else if (modal.type === 'edit-group') {
        const updated = await updateCategoryGroup(modal.groupId, { name })
        updateGroups((list) =>
          list.map((g) =>
            g.id === modal.groupId ? updated || { ...g, name } : g
          )
        )
        closeModal()
        await sweetAlert.success('Updated', `Group renamed to "${name}".`)
      } else if (modal.type === 'add-category') {
        const targetGroupId = modalGroupId || modal.groupId
        const updatedGroup = await createCategory(targetGroupId, {
          name,
          subcategories: parsedSubs,
        })
        updateGroups((list) =>
          list.map((g) => (g.id === targetGroupId && updatedGroup ? updatedGroup : g))
        )
        setExpandedGroups((prev) => ({ ...prev, [targetGroupId]: true }))
        closeModal()
        await sweetAlert.success('Saved', `Category "${name}" added.`)
      } else if (modal.type === 'edit-category') {
        const targetGroupId = modalGroupId || modal.groupId
        const updatedGroups = await updateCategory(modal.groupId, modal.categoryId, {
          name,
          subcategories: parsedSubs,
          targetGroupId,
        })
        if (updatedGroups.length > 0) {
          const byId = new Map(updatedGroups.map((g) => [g.id, g]))
          updateGroups((list) => list.map((g) => byId.get(g.id) || g))
        }
        setExpandedGroups((prev) => ({ ...prev, [targetGroupId]: true }))
        closeModal()
        await sweetAlert.success('Updated', `Category "${name}" updated.`)
      }
    } catch (err) {
      setModalError(err?.message || 'Unable to save changes.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="mx-auto max-w-[1200px]">
      <header className="mb-5">
        <p className="m-0 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
          FY 2026–27 · INR
        </p>
        <h1 className="my-1.5 text-[31px] font-bold leading-[1.15] tracking-[-0.025em] text-slate-900">
          Categories
        </h1>
      </header>

      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('income')}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
              activeTab === 'income'
                ? 'border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] text-[#0b2e2c] shadow-xs'
                : 'border border-[#d3e2e0] bg-white text-slate-700 hover:bg-[#f5faf9]'
            }`}
          >
            Income
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('expenses')}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
              activeTab === 'expenses'
                ? 'border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] text-[#0b2e2c] shadow-xs'
                : 'border border-[#d3e2e0] bg-white text-slate-700 hover:bg-[#f5faf9]'
            }`}
          >
            Expenses
          </button>
        </div>

        <button
          type="button"
          aria-label="Add group"
          onClick={() => openModal({ type: 'add-group', title: 'Add group' })}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#d3e2e0] bg-white text-slate-700 shadow-xs transition-colors hover:border-[#b7d0cd] hover:bg-[#f5faf9]"
        >
          <PlusIcon size={17} />
        </button>
      </div>

      <div className="overflow-hidden rounded-[20px] border border-[#e3eceb] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
        <div className="border-b border-[#edf3f2] px-6 py-5">
          <h2 className="m-0 text-[18px] font-semibold text-slate-900">
            Category hierarchy
          </h2>
          <p className="mt-1 mb-0 text-[13px] text-slate-500">
            Group → Category → Subcategory
          </p>
        </div>

        <div className="divide-y divide-[#edf3f2]">
          {groups.map((group) => {
            const isExpanded = Boolean(expandedGroups[group.id])
            const catCount = group.categories.length
            const subtitle = group.isUngrouped
              ? `No group assigned · ${catCount} ${catCount === 1 ? 'category' : 'categories'}`
              : `Group · ${catCount} ${catCount === 1 ? 'category' : 'categories'}`

            return (
              <div key={group.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleGroup(group.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      toggleGroup(group.id)
                    }
                  }}
                  aria-expanded={isExpanded}
                  className="flex cursor-pointer items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[#fafdfd]"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d7ece9] bg-[#edf7f6] text-[#0f766e]">
                      <FolderIcon />
                    </span>
                    <div>
                      <p className="m-0 text-[14.5px] font-semibold text-slate-900">
                        {group.name}
                      </p>
                      <p className="mt-0.5 mb-0 text-[12.5px] text-slate-500">
                        {subtitle}
                      </p>
                    </div>
                  </div>

                  <span className="text-slate-500">
                    <ChevronIcon expanded={isExpanded} />
                  </span>
                </div>

                {isExpanded && (
                  <div className="border-t border-[#f2f6f6] bg-[#fcfefe] px-6 py-4">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <span className="text-[13px] font-medium text-slate-600">
                        Categories
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Add category to ${group.name}`}
                          onClick={() =>
                            openModal({
                              type: 'add-category',
                              title: `Add category to ${group.name}`,
                              groupId: group.id,
                            })
                          }
                          className={ICON_BTN_CLASS}
                        >
                          <PlusIcon size={15} />
                        </button>
                        {!group.isUngrouped && (
                          <>
                            <button
                              type="button"
                              aria-label={`Edit ${group.name}`}
                              onClick={() =>
                                openModal({
                                  type: 'edit-group',
                                  title: 'Edit group',
                                  groupId: group.id,
                                  initialPrimary: group.name,
                                })
                              }
                              className={ICON_BTN_CLASS}
                            >
                              <EditIcon />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${group.name}`}
                              onClick={() => handleDeleteGroup(group.id)}
                              className={`${ICON_BTN_CLASS} text-rose-500 hover:border-rose-200 hover:bg-rose-50`}
                            >
                              <TrashIcon />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {catCount === 0 ? (
                      <div className="rounded-xl bg-[#eef3f3] px-4 py-3.5 text-[13.5px] text-slate-500">
                        No categories in this group yet.
                      </div>
                    ) : (
                      <div className="space-y-3 border-l-2 border-[#e3eceb] pl-4">
                        {group.categories.map((cat) => (
                          <div
                            key={cat.id}
                            className="rounded-2xl border border-[#e3eceb] bg-white p-4"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2">
                                <span className="text-[#0f766e]">
                                  <TagIcon />
                                </span>
                                <span className="text-[14px] font-semibold text-slate-900">
                                  {cat.name}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  aria-label={`Edit ${cat.name}`}
                                  onClick={() =>
                                    openModal({
                                      type: 'edit-category',
                                      title: 'Edit category',
                                      groupId: group.id,
                                      categoryId: cat.id,
                                      initialPrimary: cat.name,
                                      initialSubcategories: cat.subcategories,
                                    })
                                  }
                                  className={ICON_BTN_CLASS}
                                >
                                  <EditIcon />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete ${cat.name}`}
                                  onClick={() =>
                                    handleDeleteCategory(group.id, cat.id)
                                  }
                                  className={`${ICON_BTN_CLASS} text-rose-500 hover:border-rose-200 hover:bg-rose-50`}
                                >
                                  <TrashIcon />
                                </button>
                              </div>
                            </div>

                            {cat.subcategories.length > 0 && (
                              <div className="mt-2.5 ml-2 border-l border-[#e3eceb] pl-4">
                                <div className="flex items-center gap-1.5 text-[12.5px] text-slate-500">
                                  <SubArrowIcon />
                                  <span>Subcategories</span>
                                </div>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {cat.subcategories.map((sub, idx) => (
                                    <span
                                      key={`${cat.id}-sub-${idx}`}
                                      className="rounded-full bg-[#dff2ef] px-3 py-1 text-[12.5px] font-medium text-[#0d6e68]"
                                    >
                                      {sub}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[520px] rounded-[24px] border border-[#e3eceb] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="m-0 text-[18px] font-semibold text-slate-900">
                {modal.type === 'add-category' || modal.type === 'edit-category'
                  ? `${modal.type === 'add-category' ? 'Add category' : 'Edit category'} · ${
                      groups.find((g) => g.id === (modalGroupId || modal.groupId))?.name || ''
                    }`
                  : modal.title}
              </h3>

              <button
                type="button"
                aria-label="Close modal"
                onClick={closeModal}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#e3eceb] bg-white text-slate-600 transition-colors hover:bg-[#f5faf9]"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="mt-5 space-y-5">
              {modal.type === 'add-category' || modal.type === 'edit-category' ? (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="cat-modal-primary"
                        className="mb-[7px] block text-[13px] font-semibold text-slate-900"
                      >
                        Category name
                      </label>
                      <input
                        id="cat-modal-primary"
                        type="text"
                        value={inputPrimary}
                        onChange={(e) => {
                          setInputPrimary(e.target.value)
                          if (modalError) setModalError('')
                        }}
                        className="h-11 w-full rounded-xl border border-[#d3e2e0] bg-white px-3.5 text-sm text-slate-900 focus:border-[#0f766e] focus:outline-none focus:ring-3 focus:ring-[#0f766e]/15"
                        autoFocus
                      />
                      {modalError && (
                        <p className="mt-1 mb-0 text-[12px] text-rose-600">{modalError}</p>
                      )}
                    </div>

                    <ModernSelect
                      id="cat-modal-group"
                      label="Category group"
                      value={modalGroupId || modal.groupId}
                      onChange={(val) => setModalGroupId(val)}
                      options={groups.map((g) => ({ value: g.id, label: g.name }))}
                    />
                  </div>

                  <div>
                    <p className="mt-0 mb-2 text-[13px] font-semibold text-slate-900">
                      Subcategories
                    </p>

                    {modalSubcategories.length === 0 ? (
                      <p className="mt-0 mb-3 text-[13.5px] text-slate-500">
                        No subcategories yet.
                      </p>
                    ) : (
                      <div className="mb-3 space-y-2">
                        {modalSubcategories.map((sub, idx) => (
                          <div key={`modal-sub-${idx}`} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={sub}
                              placeholder="Subcategory name"
                              onChange={(e) => {
                                const val = e.target.value
                                setModalSubcategories((prev) =>
                                  prev.map((item, i) => (i === idx ? val : item))
                                )
                              }}
                              className="h-10 flex-1 rounded-xl border border-[#d3e2e0] bg-white px-3.5 text-sm text-slate-900 focus:border-[#0f766e] focus:outline-none focus:ring-3 focus:ring-[#0f766e]/15"
                            />
                            <button
                              type="button"
                              aria-label="Remove subcategory"
                              onClick={() =>
                                setModalSubcategories((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#e3eceb] bg-white text-rose-500 hover:bg-rose-50"
                            >
                              <TrashIcon />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setModalSubcategories((prev) => [...prev, ''])}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#d3e2e0] bg-white px-4 py-2 text-[13px] font-semibold text-slate-800 shadow-xs transition-colors hover:bg-[#f5faf9]"
                    >
                      <PlusIcon size={14} />
                      Subcategory
                    </button>
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="cursor-pointer rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-5 py-2.5 text-[13.5px] font-semibold text-[#0b2e2c] shadow-xs hover:brightness-97 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSaving ? 'Saving...' : 'Save category'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="cat-modal-primary"
                      className="mb-[7px] block text-[13px] font-semibold text-slate-900"
                    >
                      Group name
                    </label>
                    <input
                      id="cat-modal-primary"
                      type="text"
                      value={inputPrimary}
                      onChange={(e) => {
                        setInputPrimary(e.target.value)
                        if (modalError) setModalError('')
                      }}
                      placeholder="e.g. Operating"
                      className="h-11 w-full rounded-xl border border-[#d3e2e0] bg-white px-3.5 text-sm text-slate-900 focus:border-[#0f766e] focus:outline-none focus:ring-3 focus:ring-[#0f766e]/15"
                      autoFocus
                    />
                    {modalError && (
                      <p className="mt-1 mb-0 text-[12px] text-rose-600">{modalError}</p>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-[#f5faf9]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="cursor-pointer rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-5 py-2 text-[13px] font-semibold text-[#0b2e2c] shadow-xs hover:brightness-97 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSaving ? 'Saving...' : 'Save group'}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

export default CategoriesPage
