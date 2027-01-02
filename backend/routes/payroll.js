import { Router } from 'express'
import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { authenticate, requireAdminAccess } from '../middleware/auth.js'
import {
  PAYROLL_PAYMENT_METHODS,
  PAYROLL_TYPES,
  PayrollEntry,
} from '../models/PayrollEntry.js'

const router = Router()

function formatPayrollEntry(doc) {
  const referenceNote = doc.referenceNote || ''
  return {
    id: String(doc._id),
    paidOn: doc.paidOn,
    employee: doc.employee,
    type: doc.type,
    salaryMonth: doc.salaryMonth || '—',
    paymentMethod: doc.paymentMethod,
    referenceNote,
    reference: referenceNote
      ? `${doc.paymentMethod} · ${referenceNote}`
      : doc.paymentMethod,
    amount: doc.amount,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  }
}

function ensureConnected(response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Payroll is unavailable until the database is connected.',
    })
    return false
  }
  return true
}

router.get('/', authenticate, requireAdminAccess, async (request, response) => {
  if (!ensureConnected(response)) return

  const docs = await PayrollEntry.find({})
    .sort({ paidOn: -1, createdAt: -1 })
    .lean()

  response.json({ entries: docs.map(formatPayrollEntry) })
})

router.post('/', authenticate, requireAdminAccess, async (request, response) => {
  if (!ensureConnected(response)) return

  const body = request.body ?? {}
  const employee = typeof body.employee === 'string' ? body.employee.trim() : ''
  const type = typeof body.type === 'string' ? body.type.trim() : ''
  const paymentMethod =
    typeof body.paymentMethod === 'string' ? body.paymentMethod.trim() : ''
  const paidOn = typeof body.paidOn === 'string' ? body.paidOn.trim() : ''
  const rawMonth = typeof body.salaryMonth === 'string' ? body.salaryMonth.trim() : ''
  const referenceNote =
    typeof body.reference === 'string'
      ? body.reference.trim()
      : typeof body.referenceNote === 'string'
      ? body.referenceNote.trim()
      : ''
  const amount = Number(body.amount)

  if (!employee || employee.length > 120) {
    response.status(400).json({ message: 'Employee is required.' })
    return
  }

  if (!PAYROLL_TYPES.includes(type)) {
    response.status(400).json({ message: 'Invalid payment type.' })
    return
  }

  if (!PAYROLL_PAYMENT_METHODS.includes(paymentMethod)) {
    response.status(400).json({ message: 'Invalid payment method.' })
    return
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn)) {
    response.status(400).json({ message: 'Payment date must be in YYYY-MM-DD format.' })
    return
  }

  const now = new Date()
  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`
  if (paidOn > todayISO) {
    response.status(400).json({ message: 'Payment date cannot be in the future.' })
    return
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    response.status(400).json({ message: 'Amount must be greater than 0.' })
    return
  }

  if (referenceNote.length > 120) {
    response.status(400).json({ message: 'Reference note must be 120 characters or fewer.' })
    return
  }

  const isSalary = type === 'Salary payment'
  if (isSalary && !/^\d{4}-\d{2}$/.test(rawMonth)) {
    response.status(400).json({ message: 'Salary month must be in YYYY-MM format.' })
    return
  }

  const created = await PayrollEntry.create({
    paidOn,
    employee,
    type,
    salaryMonth: isSalary ? rawMonth : '—',
    paymentMethod,
    referenceNote,
    amount,
    createdBy: request.authUser?._id || null,
  })

  const formatted = formatPayrollEntry(created)

  await recordActivity({
    request,
    action: 'Created',
    resource: 'Payroll',
    record: `${formatted.employee} (${formatted.type})`,
    recordId: formatted.id,
    after: formatted,
  })

  response.status(201).json({ entry: formatted })
})

router.delete('/:id', authenticate, requireAdminAccess, async (request, response) => {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid payroll entry ID.' })
    return
  }

  const existing = await PayrollEntry.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Payroll entry not found.' })
    return
  }

  await PayrollEntry.deleteOne({ _id: id })

  const beforeSnapshot = formatPayrollEntry(existing)
  await recordActivity({
    request,
    action: 'Deleted',
    resource: 'Payroll',
    record: `${beforeSnapshot.employee} (${beforeSnapshot.type})`,
    recordId: beforeSnapshot.id,
    before: beforeSnapshot,
    after: null,
  })

  response.json({ deleted: true, id })
})

export default router
