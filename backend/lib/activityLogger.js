import mongoose from 'mongoose'
import { ActivityLog } from '../models/ActivityLog.js'

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'jwt',
  'cookie',
])

/**
 * Recursively clones and redacts sensitive fields from audit snapshots.
 */
export function sanitizeAuditSnapshot(value, depth = 0) {
  if (value === null || value === undefined) return null
  if (depth > 6) return '[Truncated]'

  if (value instanceof Date) {
    return value.toISOString()
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeAuditSnapshot(item, depth + 1))
  }

  if (typeof value === 'object') {
    const source =
      typeof value.toObject === 'function' ? value.toObject({ virtuals: true }) : value

    if (source?._bsontype === 'ObjectId' || typeof source?.toHexString === 'function') {
      return String(source)
    }

    const sanitized = {}
    for (const [key, entry] of Object.entries(source)) {
      if (key === '__v') continue
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        sanitized[key] = '[REDACTED]'
        continue
      }
      sanitized[key] = sanitizeAuditSnapshot(entry, depth + 1)
    }
    return sanitized
  }

  return value
}

function extractClientIp(request) {
  if (!request) return null
  const forwarded = request.headers?.['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim()
  }
  return request.ip || request.socket?.remoteAddress || null
}

/**
 * Records an immutable audit entry in MongoDB without failing the caller's request.
 */
export async function recordActivity({
  request = null,
  user = null,
  action,
  resource,
  record,
  recordId = null,
  before = null,
  after = null,
}) {
  if (mongoose.connection.readyState !== 1) return null

  const actor = user || request?.authUser || null
  const userEmail =
    (typeof actor?.email === 'string' && actor.email.trim()) ||
    (typeof request?.body?.email === 'string' && request.body.email.trim()) ||
    'system'

  try {
    return await ActivityLog.create({
      action: String(action || 'Updated').trim(),
      resource: String(resource || 'System').trim(),
      record: String(record || recordId || resource || 'Record').trim(),
      recordId: recordId ? String(recordId) : null,
      userId: actor?._id || actor?.id || null,
      userName: (typeof actor?.name === 'string' && actor.name.trim()) || null,
      userEmail: userEmail.toLowerCase(),
      userRole: actor?.role || null,
      before: sanitizeAuditSnapshot(before),
      after: sanitizeAuditSnapshot(after),
      metadata: {
        ipAddress: extractClientIp(request),
        userAgent:
          typeof request?.headers?.['user-agent'] === 'string'
            ? request.headers['user-agent'].slice(0, 300)
            : null,
      },
    })
  } catch (error) {
    console.error('Failed to record activity log:', error)
    return null
  }
}
