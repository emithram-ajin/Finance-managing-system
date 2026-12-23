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
