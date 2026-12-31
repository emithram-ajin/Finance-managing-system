import { Router } from 'express'
import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { authenticate, requireAdminAccess, requireFinanceAccess } from '../middleware/auth.js'
import { BankAccount } from '../models/BankAccount.js'

const router = Router()

function formatBankAccount(doc) {
  return {
    id: String(doc._id),
    bankName: doc.bankName,
    nickname: doc.nickname || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  }
}

function validateBankPayload(body) {
  const bankName = typeof body?.bankName === 'string' ? body.bankName.trim() : ''
  const nickname = typeof body?.nickname === 'string' ? body.nickname.trim() : ''

  if (!bankName || bankName.length < 2 || bankName.length > 100) {
    return { error: 'Bank name is required (2–100 characters).' }
  }
  if (/^\d+$/.test(bankName)) {
    return { error: 'Enter a bank name, not an account number.' }
  }
  if (nickname.length > 60) {
    return { error: 'Account nickname must be 60 characters or fewer.' }
  }
  return { bankName, nickname }
}

async function hasDuplicateAccount({ bankName, nickname, excludeId = null }) {
  const existing = await BankAccount.find({ active: true }).lean()
  return existing.some(
    (item) =>
      (!excludeId || String(item._id) !== String(excludeId)) &&
      item.bankName.toLowerCase() === bankName.toLowerCase() &&
      (item.nickname || '').toLowerCase() === nickname.toLowerCase()
  )
}

router.get('/', authenticate, requireFinanceAccess, async (request, response) => {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Bank accounts are unavailable until the database is connected.',
    })
    return
  }

  const docs = await BankAccount.find({ active: true })
    .sort({ createdAt: 1 })
    .lean()

  response.json({ accounts: docs.map(formatBankAccount) })
})

router.post('/', authenticate, requireAdminAccess, async (request, response) => {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Bank accounts are unavailable until the database is connected.',
    })
    return
  }

  const { bankName, nickname, error } = validateBankPayload(request.body)
  if (error) {
    response.status(400).json({ message: error })
    return
  }

  if (await hasDuplicateAccount({ bankName, nickname })) {
    response.status(409).json({
      message: 'A bank account with this name and nickname already exists.',
    })
    return
  }

  const created = await BankAccount.create({
    bankName,
    nickname,
    createdBy: request.authUser?._id || null,
  })

  const formatted = formatBankAccount(created)

  await recordActivity({
    request,
    action: 'Created',
    resource: 'Bank accounts',
    record: formatted.bankName,
    recordId: formatted.id,
    after: formatted,
  })

  response.status(201).json({ account: formatted })
})

router.put('/:id', authenticate, requireAdminAccess, async (request, response) => {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Bank accounts are unavailable until the database is connected.',
    })
    return
  }

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid bank account ID.' })
    return
  }

  const existing = await BankAccount.findOne({ _id: id, active: true }).lean()
  if (!existing) {
    response.status(404).json({ message: 'Bank account not found.' })
    return
  }

  const { bankName, nickname, error } = validateBankPayload(request.body)
  if (error) {
    response.status(400).json({ message: error })
    return
  }

  if (await hasDuplicateAccount({ bankName, nickname, excludeId: id })) {
    response.status(409).json({
      message: 'A bank account with this name and nickname already exists.',
    })
    return
  }

  const updated = await BankAccount.findOneAndUpdate(
    { _id: id, active: true },
    { $set: { bankName, nickname } },
    { new: true }
  ).lean()

  const formatted = formatBankAccount(updated)

  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Bank accounts',
    record: formatted.bankName,
    recordId: formatted.id,
    before: formatBankAccount(existing),
    after: formatted,
  })

  response.json({ account: formatted })
})

router.delete('/:id', authenticate, requireAdminAccess, async (request, response) => {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Bank accounts are unavailable until the database is connected.',
    })
    return
  }

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid bank account ID.' })
    return
  }

  const existing = await BankAccount.findOne({ _id: id, active: true }).lean()
  if (!existing) {
    response.status(404).json({ message: 'Bank account not found.' })
    return
  }

  await BankAccount.updateOne({ _id: id }, { $set: { active: false } })

  const beforeSnapshot = formatBankAccount(existing)

  await recordActivity({
    request,
    action: 'Deleted',
    resource: 'Bank accounts',
    record: beforeSnapshot.bankName,
    recordId: beforeSnapshot.id,
    before: beforeSnapshot,
    after: null,
  })

  response.json({ deleted: true, id })
})

export default router
