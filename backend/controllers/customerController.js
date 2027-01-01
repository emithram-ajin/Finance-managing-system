import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { Customer } from '../models/Customer.js'

const VALID_GST_STATUSES = ['Unregistered', 'Registered']
const VALID_STATUSES = ['active', 'inactive']

// Converts a MongoDB document into a clean JSON object for the frontend
function formatCustomer(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    contact: doc.contact,
    gstStatus: doc.gstStatus || 'Unregistered',
    gstin: doc.gstin || '',
    status: doc.status || 'active',
    address: doc.address || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  }
}

// Validates and cleans the Add Customer modal fields from request.body
function validateCustomerPayload(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const contact = typeof body?.contact === 'string' ? body.contact.trim() : ''
  const gstStatus =
    typeof body?.gstStatus === 'string' && VALID_GST_STATUSES.includes(body.gstStatus.trim())
      ? body.gstStatus.trim()
      : 'Unregistered'
  const status =
    typeof body?.status === 'string' && VALID_STATUSES.includes(body.status.trim())
      ? body.status.trim()
      : 'active'
  const gstin = typeof body?.gstin === 'string' ? body.gstin.trim().toUpperCase() : ''
  const address = typeof body?.address === 'string' ? body.address.trim() : ''

  if (!name || name.length > 120) {
    return { error: 'Customer name is required (1–120 characters).' }
  }
  if (!contact || contact.length > 120) {
    return { error: 'Contact number or email is required (1–120 characters).' }
  }
  if (gstin && gstin.length !== 15) {
    return { error: 'GSTIN must be 15 characters when provided.' }
  }
  if (address.length > 500) {
    return { error: 'Billing address must be 500 characters or less.' }
  }

  return { name, contact, gstStatus, gstin, status, address }
}

// GET /api/customers — Fetch all customers from MongoDB to display in Customer Book
export async function listCustomers(request, response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Customer book is unavailable until the database is connected.',
    })
    return
  }

  const docs = await Customer.find({}).sort({ createdAt: -1 }).lean()
  response.json({
    customers: docs.map(formatCustomer),
  })
}

// POST /api/customers — Add a new customer from the Add Customer modal
export async function createCustomer(request, response) {
  // Make sure MongoDB is connected before saving
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Customer book is unavailable until the database is connected.',
    })
    return
  }

  // Validate incoming form fields
  const payload = validateCustomerPayload(request.body)
  if (payload.error) {
    response.status(400).json({ message: payload.error })
    return
  }

  // Save the new customer in MongoDB
  const created = await Customer.create({
    ...payload,
    createdBy: request.authUser?._id || null,
  })

  const formatted = formatCustomer(created)

  // Record this action in the activity log
  await recordActivity({
    request,
    action: 'Created',
    resource: 'Customer book',
    record: formatted.name,
    recordId: formatted.id,
    after: formatted,
  })

  response.status(201).json({ customer: formatted })
}

// PUT /api/customers/:id — Update an existing customer in MongoDB
export async function updateCustomer(request, response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Customer book is unavailable until the database is connected.',
    })
    return
  }

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid customer ID.' })
    return
  }

  const payload = validateCustomerPayload(request.body)
  if (payload.error) {
    response.status(400).json({ message: payload.error })
    return
  }

  const existing = await Customer.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Customer not found.' })
    return
  }

  const updated = await Customer.findByIdAndUpdate(
    id,
    { $set: payload },
    { new: true, runValidators: true }
  ).lean()

  if (!updated) {
    response.status(404).json({ message: 'Customer not found.' })
    return
  }

  const beforeSnapshot = formatCustomer(existing)
  const afterSnapshot = formatCustomer(updated)

  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Customer book',
    record: afterSnapshot.name,
    recordId: afterSnapshot.id,
    before: beforeSnapshot,
    after: afterSnapshot,
  })

  response.json({ customer: afterSnapshot })
}

// DELETE /api/customers/:id — Delete a customer from MongoDB
export async function deleteCustomer(request, response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Customer book is unavailable until the database is connected.',
    })
    return
  }

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid customer ID.' })
    return
  }

  const deleted = await Customer.findByIdAndDelete(id).lean()
  if (!deleted) {
    response.status(404).json({ message: 'Customer not found.' })
    return
  }

  const beforeSnapshot = formatCustomer(deleted)

  await recordActivity({
    request,
    action: 'Deleted',
    resource: 'Customer book',
    record: beforeSnapshot.name,
    recordId: beforeSnapshot.id,
    before: beforeSnapshot,
    after: null,
  })

  response.json({ deleted: true, id: beforeSnapshot.id })
}
