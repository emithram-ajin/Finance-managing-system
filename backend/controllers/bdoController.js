import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { BDO } from '../models/BDO.js'

function formatBdo(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    bdoCode: doc.bdoCode,
    territory: doc.territory,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  }
}

function validateBdoPayload(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const bdoCode = typeof body?.bdoCode === 'string' ? body.bdoCode.trim().toUpperCase() : ''
  const territory = typeof body?.territory === 'string' ? body.territory.trim() : ''

  if (
    !name ||
    name.length > 100 ||
    !bdoCode ||
    bdoCode.length > 32 ||
    !territory ||
    territory.length > 100
  ) {
    return {
      error: 'Name, BDO code, and territory are required and must be within their length limits.',
    }
  }

  return { name, bdoCode, territory }
}

export async function listBdos(request, response) {
  const docs = await BDO.find().sort({ name: 1, bdoCode: 1 }).lean()
  response.json({ bdos: docs.map(formatBdo) })
}

export async function createBdo(request, response) {
  const payload = validateBdoPayload(request.body)
  if (payload.error) {
    response.status(400).json({ message: payload.error })
    return
  }

  try {
    const bdo = await BDO.create(payload)
    const formatted = formatBdo(bdo)

    await recordActivity({
      request,
      action: 'Created',
      resource: 'BDOs',
      record: formatted.name,
      recordId: formatted.id,
      after: formatted,
    })

    response.status(201).json({ bdo: formatted })
  } catch (error) {
    if (error?.code === 11000) {
      response.status(409).json({ message: 'A BDO with this code already exists.' })
      return
    }
    throw error
  }
}

export async function updateBdo(request, response) {
  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid BDO ID.' })
    return
  }

  const payload = validateBdoPayload(request.body)
  if (payload.error) {
    response.status(400).json({ message: payload.error })
    return
  }

  const existing = await BDO.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'BDO not found.' })
    return
  }

  try {
    const updated = await BDO.findByIdAndUpdate(
      id,
      { $set: payload },
      { new: true, runValidators: true }
    ).lean()

    if (!updated) {
      response.status(404).json({ message: 'BDO not found.' })
      return
    }

    const beforeSnapshot = formatBdo(existing)
    const afterSnapshot = formatBdo(updated)
    await recordActivity({
      request,
      action: 'Updated',
      resource: 'BDOs',
      record: afterSnapshot.name,
      recordId: afterSnapshot.id,
      before: beforeSnapshot,
      after: afterSnapshot,
    })

    response.json({ bdo: afterSnapshot })
  } catch (error) {
    if (error?.code === 11000) {
      response.status(409).json({ message: 'A BDO with this code already exists.' })
      return
    }
    throw error
  }
}

export async function deleteBdo(request, response) {
  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid BDO ID.' })
    return
  }

  const deleted = await BDO.findByIdAndDelete(id).lean()
  if (!deleted) {
    response.status(404).json({ message: 'BDO not found.' })
    return
  }

  const beforeSnapshot = formatBdo(deleted)
  await recordActivity({
    request,
    action: 'Deleted',
    resource: 'BDOs',
    record: beforeSnapshot.name,
    recordId: beforeSnapshot.id,
    before: beforeSnapshot,
    after: null,
  })

  response.json({ deleted: true, id: beforeSnapshot.id })
}
