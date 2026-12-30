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

export async function createBdo(request, response) {
  const { name, bdoCode, territory } = request.body ?? {}
  const normalizedName = typeof name === 'string' ? name.trim() : ''
  const normalizedCode = typeof bdoCode === 'string' ? bdoCode.trim().toUpperCase() : ''
  const normalizedTerritory = typeof territory === 'string' ? territory.trim() : ''

  if (
    !normalizedName ||
    normalizedName.length > 100 ||
    !normalizedCode ||
    normalizedCode.length > 32 ||
    !normalizedTerritory ||
    normalizedTerritory.length > 100
  ) {
    response.status(400).json({
      message: 'Name, BDO code, and territory are required and must be within their length limits.',
    })
    return
  }

  try {
    const bdo = await BDO.create({
      name: normalizedName,
      bdoCode: normalizedCode,
      territory: normalizedTerritory,
    })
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
