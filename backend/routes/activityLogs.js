import { Router } from 'express'
import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { authenticate, requireAdminAccess } from '../middleware/auth.js'
import { ActivityLog } from '../models/ActivityLog.js'

const router = Router()

const UI_LOGGABLE_ACTIONS = new Set(['Exported', 'Viewed', 'Printed'])

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function formatEvent(doc) {
  return {
    id: String(doc._id),
    action: doc.action,
    record: doc.record,
    recordId: doc.recordId || null,
    resource: doc.resource,
    userName: doc.userName || null,
    userEmail: doc.userEmail,
    userRole: doc.userRole || null,
    timestamp: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    before: doc.before ?? null,
    after: doc.after ?? null,
    metadata: doc.metadata ?? null,
  }
}

router.get('/', authenticate, requireAdminAccess, async (request, response) => {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({ message: 'Activity log is unavailable until the database is connected.' })
    return
  }

  const page = Math.max(1, Number.parseInt(request.query.page, 10) || 1)
  const limit = Math.min(100, Math.max(1, Number.parseInt(request.query.limit, 10) || 20))
  const action = typeof request.query.action === 'string' ? request.query.action.trim() : ''
  const resource = typeof request.query.resource === 'string' ? request.query.resource.trim() : ''
  const search = typeof request.query.search === 'string' ? request.query.search.trim() : ''

  const filter = {}
  if (action && action !== 'all') {
    filter.action = action
  }
  if (resource && resource !== 'all') {
    filter.resource = resource
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i')
    filter.$or = [
      { record: regex },
      { resource: regex },
      { userName: regex },
      { userEmail: regex },
      { action: regex },
    ]
  }

  const [total, docs, resources, actions] = await Promise.all([
    ActivityLog.countDocuments(filter),
    ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ActivityLog.distinct('resource'),
    ActivityLog.distinct('action'),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  response.json({
    events: docs.map(formatEvent),
    total,
    page: Math.min(page, totalPages),
    limit,
    totalPages,
    resources: resources.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    actions: actions.filter(Boolean).sort((a, b) => a.localeCompare(b)),
  })
})

router.post('/', authenticate, async (request, response) => {
  const { action, resource, record, recordId, after } = request.body ?? {}

  if (
    typeof action !== 'string' ||
    !UI_LOGGABLE_ACTIONS.has(action.trim()) ||
    typeof resource !== 'string' ||
    !resource.trim() ||
    typeof record !== 'string' ||
    !record.trim()
  ) {
    response.status(400).json({ message: 'Invalid activity log payload.' })
    return
  }

  const created = await recordActivity({
    request,
    action: action.trim(),
    resource: resource.trim().slice(0, 80),
    record: record.trim().slice(0, 160),
    recordId: typeof recordId === 'string' ? recordId.trim().slice(0, 80) : null,
    before: null,
    after: after && typeof after === 'object' ? after : null,
  })

  response.status(201).json({ event: created ? formatEvent(created) : null })
})

export default router
