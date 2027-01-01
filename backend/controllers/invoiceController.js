import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { INVOICE_STATUSES, Invoice } from '../models/invoice.js'

function ensureConnected(response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Invoices are unavailable until the database is connected.',
    })
    return false
  }
  return true
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function toISODateString(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function parseDateInput(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return null
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return 'INVALID'
  }
  return date
}

function formatInvoice(doc) {
  return {
    id: String(doc._id),
    invoiceNumber: doc.invoiceNumber,
    customerName: doc.customerName,
    issueDate: toISODateString(doc.issueDate),
    dueDate: toISODateString(doc.dueDate),
    amount: doc.amount ?? 0,
    status: doc.status || 'draft',
    notes: doc.notes || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).getTime() : Date.now(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).getTime() : Date.now(),
  }
}

function validateInvoicePayload(body) {
  const rawNumber = body?.invoiceNumber ?? body?.invoicenumber
  const rawCustomer = body?.customerName ?? body?.customername
  const rawAmount = body?.amount ?? body?.totalamount

  const invoiceNumber = typeof rawNumber === 'string'
    ? rawNumber.trim()
    : typeof rawNumber === 'number' && Number.isFinite(rawNumber)
      ? String(rawNumber)
      : ''

  const customerName = typeof rawCustomer === 'string' ? rawCustomer.trim() : ''
  const notes = typeof body?.notes === 'string' ? body.notes.trim() : ''

  if (!invoiceNumber || invoiceNumber.length > 60) {
    return { error: 'Invoice number is required (1–60 characters).' }
  }
  if (!customerName || customerName.length > 120) {
    return { error: 'Customer name is required (1–120 characters).' }
  }

  const issueDate = parseDateInput(body?.issueDate)
  if (!issueDate || issueDate === 'INVALID') {
    return { error: 'A valid issue date is required.' }
  }

  const dueDate = parseDateInput(body?.dueDate)
  if (dueDate === 'INVALID') {
    return { error: 'Due date must be a valid date.' }
  }

  const amount = Number(rawAmount)
  if (
    rawAmount === '' ||
    rawAmount === null ||
    rawAmount === undefined ||
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    return { error: 'Total amount must be a valid number (0 or greater).' }
  }

  const rawStatus = typeof body?.status === 'string' ? body.status.trim() : 'draft'
  const status = rawStatus === 'send' ? 'sent' : rawStatus
  if (!INVOICE_STATUSES.includes(status)) {
    return {
      error: `Status must be one of: ${INVOICE_STATUSES.join(', ')}.`,
    }
  }

  if (notes.length > 1000) {
    return { error: 'Notes must be 1000 characters or less.' }
  }

  return {
    data: {
      invoiceNumber,
      customerName,
      issueDate,
      dueDate,
      amount,
      status,
      notes,
    },
  }
}

export async function listInvoices(request, response) {
  if (!ensureConnected(response)) return

  const filter = {}
  const statusQuery =
    typeof request.query?.status === 'string' ? request.query.status.trim() : ''
  if (statusQuery && statusQuery !== 'all' && INVOICE_STATUSES.includes(statusQuery)) {
    filter.status = statusQuery
  }

  const searchQuery =
    typeof request.query?.search === 'string' ? request.query.search.trim() : ''
  if (searchQuery) {
    const regex = new RegExp(escapeRegExp(searchQuery), 'i')
    filter.$or = [{ invoiceNumber: regex }, { customerName: regex }]
  }

  const docs = await Invoice.find(filter).sort({ updatedAt: -1 }).lean()
  response.json({ invoices: docs.map(formatInvoice) })
}

export async function getInvoiceById(request, response) {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid invoice ID.' })
    return
  }

  const doc = await Invoice.findById(id).lean()
  if (!doc) {
    response.status(404).json({ message: 'Invoice not found.' })
    return
  }

  response.json({ invoice: formatInvoice(doc) })
}

export async function createInvoice(request, response) {
  if (!ensureConnected(response)) return

  const { data, error } = validateInvoicePayload(request.body)
  if (error) {
    response.status(400).json({ message: error })
    return
  }

  const duplicate = await Invoice.findOne({
    invoiceNumber: { $regex: new RegExp(`^${escapeRegExp(data.invoiceNumber)}$`, 'i') },
  }).lean()
  if (duplicate) {
    response.status(409).json({ message: 'An invoice with this invoice number already exists.' })
    return
  }

  const created = await Invoice.create({
    ...data,
    createdBy: request.authUser?._id || null,
  })

  const formatted = formatInvoice(created)

  await recordActivity({
    request,
    action: 'Created',
    resource: 'Invoices',
    record: formatted.invoiceNumber,
    recordId: formatted.id,
    after: formatted,
  })

  response.status(201).json({ invoice: formatted })
}

export async function updateInvoice(request, response) {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid invoice ID.' })
    return
  }

  const existing = await Invoice.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Invoice not found.' })
    return
  }

  const { data, error } = validateInvoicePayload(request.body)
  if (error) {
    response.status(400).json({ message: error })
    return
  }

  const duplicate = await Invoice.findOne({
    _id: { $ne: id },
    invoiceNumber: { $regex: new RegExp(`^${escapeRegExp(data.invoiceNumber)}$`, 'i') },
  }).lean()
  if (duplicate) {
    response.status(409).json({ message: 'An invoice with this invoice number already exists.' })
    return
  }

  const updated = await Invoice.findByIdAndUpdate(
    id,
    { $set: data },
    { new: true }
  ).lean()

  const formatted = formatInvoice(updated)

  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Invoices',
    record: formatted.invoiceNumber,
    recordId: formatted.id,
    before: formatInvoice(existing),
    after: formatted,
  })

  response.json({ invoice: formatted })
}

export async function updateInvoiceStatus(request, response) {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid invoice ID.' })
    return
  }

  const existing = await Invoice.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Invoice not found.' })
    return
  }

  const rawStatus = typeof request.body?.status === 'string' ? request.body.status.trim() : ''
  const nextStatus = rawStatus === 'send' ? 'sent' : rawStatus
  if (!INVOICE_STATUSES.includes(nextStatus)) {
    response.status(400).json({
      message: `Status must be one of: ${INVOICE_STATUSES.join(', ')}.`,
    })
    return
  }

  const updated = await Invoice.findByIdAndUpdate(
    id,
    { $set: { status: nextStatus } },
    { new: true }
  ).lean()

  const formatted = formatInvoice(updated)

  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Invoices',
    record: formatted.invoiceNumber,
    recordId: formatted.id,
    before: { status: existing.status },
    after: { status: formatted.status },
  })

  response.json({ invoice: formatted })
}

export async function deleteInvoice(request, response) {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid invoice ID.' })
    return
  }

  const existing = await Invoice.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Invoice not found.' })
    return
  }

  await Invoice.deleteOne({ _id: id })

  const beforeSnapshot = formatInvoice(existing)
  await recordActivity({
    request,
    action: 'Deleted',
    resource: 'Invoices',
    record: beforeSnapshot.invoiceNumber,
    recordId: beforeSnapshot.id,
    before: beforeSnapshot,
    after: null,
  })

  response.json({ deleted: true, id })
}
