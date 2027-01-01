import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { formatDisplayDate, toDateKeyIST } from '../lib/dateIST.js'
import { BankAccount } from '../models/BankAccount.js'
import { isDateClosed } from '../models/DailyCloseout.js'
import { ExpenseRefund } from '../models/ExpenseRefund.js'
import { PAYMENT_METHODS } from '../models/Income.js'

function formatExpenseRefund(doc) {
  return {
    id: String(doc._id),
    customer: doc.customer,
    refundAmount: doc.refundAmount,
    transactionDate: new Date(doc.transactionDate).toISOString(),
    paymentMethod: doc.paymentMethod,
    payingBankAccount: doc.payingBankAccount
      ? String(doc.payingBankAccount)
      : null,
    refundReason: doc.refundReason,
    paymentReference: doc.paymentReference || '',
    createdBy: String(doc.createdBy),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  }
}

function normalizePayload(body, existing = null) {
  const fields = [
    'customer',
    'refundAmount',
    'transactionDate',
    'paymentMethod',
    'payingBankAccount',
    'refundReason',
    'paymentReference',
  ]
  const values = {}
  for (const field of fields) {
    values[field] =
      Object.prototype.hasOwnProperty.call(body || {}, field)
        ? body[field]
        : existing?.[field]
  }

  const customer =
    typeof values.customer === 'string' ? values.customer.trim() : ''
  if (!customer || customer.length > 160) {
    return { error: 'Customer is required and must be 160 characters or fewer.' }
  }

  const amountText = String(values.refundAmount ?? '').trim()
  const refundAmount = Number(amountText)
  if (
    !/^\d+(\.\d{1,2})?$/.test(amountText) ||
    !Number.isFinite(refundAmount) ||
    refundAmount <= 0
  ) {
    return {
      error: 'Refund amount must be greater than zero and have at most 2 decimal places.',
    }
  }

  const transactionDate = new Date(values.transactionDate)
  if (!values.transactionDate || Number.isNaN(transactionDate.getTime())) {
    return { error: 'A valid transaction date is required.' }
  }

  const paymentMethod =
    typeof values.paymentMethod === 'string' ? values.paymentMethod.trim() : ''
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return { error: 'Select a valid payment method.' }
  }

  let payingBankAccount = null
  if (
    values.payingBankAccount !== '' &&
    values.payingBankAccount !== null &&
    values.payingBankAccount !== undefined
  ) {
    if (!mongoose.isValidObjectId(values.payingBankAccount)) {
      return { error: 'payingBankAccount must be a valid ID.' }
    }
    payingBankAccount = new mongoose.Types.ObjectId(values.payingBankAccount)
  }
  if (paymentMethod !== 'cash' && !payingBankAccount) {
    return { error: 'payingBankAccount is required for non-cash payments.' }
  }

  const refundReason =
    typeof values.refundReason === 'string' ? values.refundReason.trim() : ''
  if (refundReason.length < 3 || refundReason.length > 1000) {
    return { error: 'Refund reason must be 3–1000 characters.' }
  }

  const paymentReference =
    values.paymentReference == null
      ? ''
      : typeof values.paymentReference === 'string'
        ? values.paymentReference.trim()
        : null
  if (paymentReference === null) {
    return { error: 'Payment reference must be text.' }
  }
  if (paymentReference.length > 120) {
    return { error: 'Payment reference must be 120 characters or fewer.' }
  }

  return {
    payload: {
      customer,
      refundAmount,
      transactionDate,
      paymentMethod,
      payingBankAccount,
      refundReason,
      paymentReference,
    },
  }
}

async function validateReferences(payload) {
  if (
    payload.payingBankAccount &&
    !(await BankAccount.exists({ _id: payload.payingBankAccount, active: true }))
  ) {
    return 'Paying bank account not found.'
  }
  return ''
}

export async function listExpenseRefunds(request, response) {
  const refunds = await ExpenseRefund.find({})
    .sort({ transactionDate: -1, createdAt: -1 })
    .lean()
  response.json({ refunds: refunds.map(formatExpenseRefund) })
}

export async function getExpenseRefund(request, response) {
  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid expense refund ID.' })
    return
  }

  const refund = await ExpenseRefund.findById(id).lean()
  if (!refund) {
    response.status(404).json({ message: 'Expense refund not found.' })
    return
  }
  response.json({ refund: formatExpenseRefund(refund) })
}

export async function createExpenseRefund(request, response) {
  const { payload, error } = normalizePayload(request.body)
  if (error) {
    response.status(400).json({ message: error })
    return
  }

  const referenceError = await validateReferences(payload)
  if (referenceError) {
    response.status(400).json({ message: referenceError })
    return
  }

  const dateKey = toDateKeyIST(payload.transactionDate)
  if (await isDateClosed(dateKey)) {
    response.status(409).json({
      message: `${formatDisplayDate(dateKey)} is closed. Reopen the day before adding refunds.`,
    })
    return
  }

  const created = await ExpenseRefund.create({
    ...payload,
    createdBy: request.authUser._id,
  })
  const formatted = formatExpenseRefund(created)

  await recordActivity({
    request,
    action: 'Created',
    resource: 'Expense refunds',
    record: formatted.refundReason,
    recordId: formatted.id,
    after: formatted,
  })

  response.status(201).json({ refund: formatted })
}

export async function updateExpenseRefund(request, response) {
  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid expense refund ID.' })
    return
  }

  const existing = await ExpenseRefund.findById(id)
  if (!existing) {
    response.status(404).json({ message: 'Expense refund not found.' })
    return
  }

  const { payload, error } = normalizePayload(request.body, existing)
  if (error) {
    response.status(400).json({ message: error })
    return
  }
  const referenceError = await validateReferences(payload)
  if (referenceError) {
    response.status(400).json({ message: referenceError })
    return
  }

  const oldDateKey = toDateKeyIST(existing.transactionDate)
  const newDateKey = toDateKeyIST(payload.transactionDate)
  if (await isDateClosed(oldDateKey)) {
    response.status(409).json({
      message: `${formatDisplayDate(oldDateKey)} is closed. Reopen the day before editing refunds.`,
    })
    return
  }
  if (newDateKey !== oldDateKey && (await isDateClosed(newDateKey))) {
    response.status(409).json({
      message: `${formatDisplayDate(newDateKey)} is closed. Reopen the day before moving refunds there.`,
    })
    return
  }

  const before = formatExpenseRefund(existing)
  Object.assign(existing, payload)
  await existing.save()
  const formatted = formatExpenseRefund(existing)

  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Expense refunds',
    record: formatted.refundReason,
    recordId: formatted.id,
    before,
    after: formatted,
  })

  response.json({ refund: formatted })
}

export async function deleteExpenseRefund(request, response) {
  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid expense refund ID.' })
    return
  }

  const existing = await ExpenseRefund.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Expense refund not found.' })
    return
  }

  const dateKey = toDateKeyIST(existing.transactionDate)
  if (await isDateClosed(dateKey)) {
    response.status(409).json({
      message: `${formatDisplayDate(dateKey)} is closed. Reopen the day before deleting refunds.`,
    })
    return
  }

  const deleted = await ExpenseRefund.findByIdAndDelete(id).lean()
  if (!deleted) {
    response.status(404).json({ message: 'Expense refund not found.' })
    return
  }

  const before = formatExpenseRefund(deleted)
  await recordActivity({
    request,
    action: 'Deleted',
    resource: 'Expense refunds',
    record: before.refundReason,
    recordId: before.id,
    before,
    after: null,
  })

  response.json({ deleted: true, id: before.id })
}
