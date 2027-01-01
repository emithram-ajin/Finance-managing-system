const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/**
 * Formats a numeric value in Indian Rupees (INR).
 */
export function formatINR(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) {
    return inrFormatter.format(0)
  }
  return inrFormatter.format(numeric)
}

/**
 * Formats a date ("YYYY-MM-DD", ISO timestamp, or Date) as DD-MM-YYYY.
 */
export function formatDate(value) {
  if (!value) return ''
  if (typeof value === 'string') {
    const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
    if (isoDateMatch) {
      const [, y, m, d] = isoDateMatch
      return `${d}-${m}-${y}`
    }
  }
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const d = String(date.getDate()).padStart(2, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const y = date.getFullYear()
  return `${d}-${m}-${y}`
}

/**
 * Safely reads an array of records from localStorage.
 */
export function loadStoredRecords(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Safely persists an array of records to localStorage.
 */
export function saveStoredRecords(storageKey, records) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(records))
  } catch {
    // Ignore quota or storage unavailability errors in restricted environments
  }
}

/**
 * Generates a compact unique identifier for client-side records.
 */
export function createRecordId(prefix = 'rec') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
}
