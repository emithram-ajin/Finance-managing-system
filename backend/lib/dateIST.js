const IST_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/

export function isValidDateKey(value) {
  if (typeof value !== 'string' || !DATE_KEY_REGEX.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const check = new Date(Date.UTC(y, m - 1, d))
  return (
    check.getUTCFullYear() === y &&
    check.getUTCMonth() === m - 1 &&
    check.getUTCDate() === d
  )
}

export function getTodayIST() {
  return IST_DATE_FORMATTER.format(new Date())
}

export function toDateKeyIST(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return IST_DATE_FORMATTER.format(date)
}

export function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays))
  const ny = dt.getUTCFullYear()
  const nm = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const nd = String(dt.getUTCDate()).padStart(2, '0')
  return `${ny}-${nm}-${nd}`
}

export function formatDisplayDate(dateKey) {
  if (!isValidDateKey(dateKey)) return String(dateKey || '')
  const [y, m, d] = dateKey.split('-')
  return `${d}-${m}-${y}`
}

export function getISTDayBounds(dateKey) {
  const start = new Date(`${dateKey}T00:00:00.000+05:30`)
  const end = new Date(`${dateKey}T23:59:59.999+05:30`)
  return { start, end }
}
