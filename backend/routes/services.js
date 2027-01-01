import { Router } from 'express'
import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { authenticate } from '../middleware/auth.js'
import { SERVICE_STATUSES, Service } from '../models/Service.js'

const router = Router()

function formatService(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    code: doc.code || '',
    sacCode: doc.sacCode || '',
    category: doc.category || 'Consulting',
    unit: doc.unit || 'per hour',
    status: doc.status || 'active',
    price: doc.price ?? 0,
    taxRate: String(doc.taxRate ?? '18'),
    description: doc.description || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).getTime() : Date.now(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).getTime() : Date.now(),
  }
}

function ensureConnected(response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Services are unavailable until the database is connected.',
    })
    return false
  }
  return true
}

function parseServicePayload(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const code = typeof body?.code === 'string' ? body.code.trim() : ''
  const sacCode = typeof body?.sacCode === 'string' ? body.sacCode.trim() : ''
  const category =
    typeof body?.category === 'string' && body.category.trim()
      ? body.category.trim()
      : 'Consulting'
  const unit =
    typeof body?.unit === 'string' && body.unit.trim() ? body.unit.trim() : 'per hour'
  const status =
    typeof body?.status === 'string' && SERVICE_STATUSES.includes(body.status.trim())
      ? body.status.trim()
      : 'active'
  const taxRate =
    body?.taxRate !== undefined && body?.taxRate !== null
      ? String(body.taxRate).trim()
      : '18'
  const description =
    typeof body?.description === 'string' ? body.description.trim() : ''

  if (!name || name.length > 120) {
    return { error: 'Service name is required (1–120 characters).' }
  }

  const price = Number(body?.price)
  if (
    body?.price === '' ||
    body?.price === null ||
    body?.price === undefined ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    return { error: 'Rate must be a valid number (0 or greater).' }
  }

  return {
    data: {
      name,
      code,
      sacCode,
      category,
      unit,
      status,
      price,
      taxRate,
      description,
    },
  }
}

router.get('/', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const docs = await Service.find({}).sort({ updatedAt: -1 }).lean()
  response.json({ services: docs.map(formatService) })
})

router.post('/', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const { data, error } = parseServicePayload(request.body)
  if (error) {
    response.status(400).json({ message: error })
    return
  }

  if (data.code) {
    const duplicate = await Service.findOne({
      code: {
        $regex: new RegExp(`^${data.code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      },
    }).lean()
    if (duplicate) {
      response.status(409).json({ message: 'A service with this code already exists.' })
      return
    }
  }

  const created = await Service.create({
    ...data,
    createdBy: request.authUser?._id || null,
  })

  const formatted = formatService(created)

  await recordActivity({
    request,
    action: 'Created',
    resource: 'Services',
    record: formatted.name,
    recordId: formatted.id,
    after: formatted,
  })

  response.status(201).json({ service: formatted })
})

router.put('/:id', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid service ID.' })
    return
  }

  const existing = await Service.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Service not found.' })
    return
  }

  const { data, error } = parseServicePayload(request.body)
  if (error) {
    response.status(400).json({ message: error })
    return
  }

  if (data.code) {
    const duplicate = await Service.findOne({
      _id: { $ne: id },
      code: {
        $regex: new RegExp(`^${data.code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      },
    }).lean()
    if (duplicate) {
      response.status(409).json({ message: 'A service with this code already exists.' })
      return
    }
  }

  const updated = await Service.findByIdAndUpdate(
    id,
    { $set: data },
    { new: true }
  ).lean()

  const formatted = formatService(updated)

  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Services',
    record: formatted.name,
    recordId: formatted.id,
    before: formatService(existing),
    after: formatted,
  })

  response.json({ service: formatted })
})

router.patch('/:id/status', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid service ID.' })
    return
  }

  const existing = await Service.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Service not found.' })
    return
  }

  const nextStatus =
    typeof request.body?.status === 'string' &&
    SERVICE_STATUSES.includes(request.body.status)
      ? request.body.status
      : existing.status === 'inactive'
      ? 'active'
      : 'inactive'

  const updated = await Service.findByIdAndUpdate(
    id,
    { $set: { status: nextStatus } },
    { new: true }
  ).lean()

  const formatted = formatService(updated)
  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Services',
    record: formatted.name,
    recordId: formatted.id,
    before: { status: existing.status },
    after: { status: formatted.status },
  })

  response.json({ service: formatted })
})

router.delete('/:id', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid service ID.' })
    return
  }

  const existing = await Service.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Service not found.' })
    return
  }

  await Service.deleteOne({ _id: id })

  const beforeSnapshot = formatService(existing)
  await recordActivity({
    request,
    action: 'Deleted',
    resource: 'Services',
    record: beforeSnapshot.name,
    recordId: beforeSnapshot.id,
    before: beforeSnapshot,
    after: null,
  })

  response.json({ deleted: true, id })
})

export default router
