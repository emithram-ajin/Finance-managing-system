import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { Customer } from '../models/Customer.js'
import { Product } from '../models/Product.js'
import { Quotation, QUOTATION_STATUSES } from '../models/Quotation.js'

// Round currency values to 2 decimal places to prevent floating-point drift (e.g. 19.999999999999996)
function roundCurrency(value) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100
}

function formatQuotation(doc) {
  return {
    id: String(doc._id),
    quotationNumber: doc.quotationNumber,
    mode: doc.mode || 'standard',
    proposalTitle: doc.proposalTitle || '',
    customerId: doc.customerId ? String(doc.customerId) : null,
    customerName: doc.customerName,
    customerContact: doc.customerContact || '',
    customerGstin: doc.customerGstin || '',
    customerAddress: doc.customerAddress || '',
    lineItems: Array.isArray(doc.lineItems)
      ? doc.lineItems.map((item) => ({
          productId: item.productId ? String(item.productId) : null,
          isProposedProduct: Boolean(item.isProposedProduct),
          description: item.description,
          hsnCode: item.hsnCode || '',
          unit: item.unit || 'pcs',
          qty: Number(item.qty || 0),
          rate: Number(item.rate || 0),
          taxRate: Number(item.taxRate || 0),
          taxAmount: Number(item.taxAmount || 0),
          lineTotal: Number(item.lineTotal || 0),
        }))
      : [],
    subtotal: Number(doc.subtotal || 0),
    taxTotal: Number(doc.taxTotal || 0),
    total: Number(doc.total || 0),
    validUntil: doc.validUntil || '',
    notes: doc.notes || '',
    status: doc.status || 'draft',
    preparedBy: doc.preparedBy || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  }
}

/**
 * Generates the next sequential quotation number for the current year (e.g. QT-2026-0001).
 * Scans the latest matching prefix instead of relying on total document count so deletions
 * never cause duplicate numbers.
 */
async function generateNextQuotationNumber() {
  const year = new Date().getFullYear()
  const prefix = `QT-${year}-`
  const latest = await Quotation.findOne({
    quotationNumber: { $regex: `^${prefix}\\d+$` },
  })
    .sort({ quotationNumber: -1 })
    .select('quotationNumber')
    .lean()

  const lastSeq = latest
    ? Number.parseInt(latest.quotationNumber.slice(prefix.length), 10) || 0
    : 0

  return `${prefix}${String(lastSeq + 1).padStart(4, '0')}`
}

/**
 * Resolves customer & product/line-item snapshots and computes authoritative subtotal, GST,
 * and total on the server for both Standard and Detailed quotations.
 */
async function buildQuotationPayload(body, request) {
  const mode = body?.mode === 'detailed' ? 'detailed' : 'standard'
  const proposalTitle =
    typeof body?.proposalTitle === 'string' ? body.proposalTitle.trim() : ''
  const customerId =
    typeof body?.customerId === 'string' &&
    body.customerId.trim() &&
    body.customerId.trim() !== 'walk-in'
      ? body.customerId.trim()
      : null
  const validUntil = typeof body?.validUntil === 'string' ? body.validUntil.trim() : ''
  const notes = typeof body?.notes === 'string' ? body.notes.trim() : ''
  const status =
    typeof body?.status === 'string' && QUOTATION_STATUSES.includes(body.status.trim())
      ? body.status.trim()
      : 'draft'

  if (proposalTitle.length > 160) {
    return { error: 'Proposal title must be 160 characters or less.' }
  }
  if (notes.length > 1000) {
    return { error: 'Notes or terms must be 1000 characters or less.' }
  }

  let customerSnapshot = {
    customerId: null,
    customerName: 'Walk-in Customer',
    customerContact: '',
    customerGstin: '',
    customerAddress: '',
  }

  if (customerId) {
    if (!mongoose.isValidObjectId(customerId)) {
      return { error: 'Invalid customer ID.' }
    }
    const customer = await Customer.findById(customerId).lean()
    if (!customer) {
      return { error: 'Selected customer was not found.' }
    }
    customerSnapshot = {
      customerId: customer._id,
      customerName: customer.name,
      customerContact: customer.contact || '',
      customerGstin: customer.gstStatus === 'Registered' ? customer.gstin || '' : '',
      customerAddress: customer.address || '',
    }
  }

  let normalizedLineItems = []

  if (mode === 'detailed') {
    const rawItems = Array.isArray(body?.lineItems) ? body.lineItems : []
    for (const raw of rawItems) {
      const rawProductId =
        typeof raw?.productId === 'string' && raw.productId.trim()
          ? raw.productId.trim()
          : null

      let matchedProduct = null
      if (rawProductId && mongoose.isValidObjectId(rawProductId)) {
        matchedProduct = await Product.findById(rawProductId).lean()
      }

      const description =
        typeof raw?.description === 'string' && raw.description.trim()
          ? raw.description.trim()
          : matchedProduct?.name || ''
      const qty = Number(raw?.qty)
      const rate =
        raw?.rate !== undefined && raw?.rate !== ''
          ? Number(raw.rate)
          : Number(matchedProduct?.price ?? 0)
      const taxRate =
        raw?.taxRate !== undefined && raw?.taxRate !== ''
          ? Number.parseFloat(raw.taxRate) || 0
          : Number.parseFloat(matchedProduct?.taxRate) || 0

      if (!description) continue
      if (!Number.isFinite(qty) || qty <= 0) {
        return { error: 'Each line item quantity must be greater than 0.' }
      }
      if (!Number.isFinite(rate) || rate < 0) {
        return { error: 'Each line item rate must be 0 or greater.' }
      }
      if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
        return { error: 'Each line item GST % must be between 0 and 100.' }
      }

      const lineSub = roundCurrency(qty * rate)
      const taxAmount = roundCurrency((lineSub * taxRate) / 100)
      normalizedLineItems.push({
        productId: matchedProduct ? matchedProduct._id : null,
        isProposedProduct: !matchedProduct,
        description: description.slice(0, 200),
        hsnCode:
          typeof raw?.hsnCode === 'string' && raw.hsnCode.trim()
            ? raw.hsnCode.trim()
            : matchedProduct?.hsnCode || '',
        unit:
          typeof raw?.unit === 'string' && raw.unit.trim()
            ? raw.unit.trim()
            : matchedProduct?.unit || 'pcs',
        qty,
        rate: roundCurrency(rate),
        taxRate,
        taxAmount,
        lineTotal: roundCurrency(lineSub + taxAmount),
      })
    }

    if (normalizedLineItems.length === 0) {
      return { error: 'Please add at least one valid line item.' }
    }
  } else {
    const productId =
      typeof body?.productId === 'string' && body.productId.trim()
        ? body.productId.trim()
        : null
    const quantity = Number(body?.quantity)

    if (!productId || !mongoose.isValidObjectId(productId)) {
      return { error: 'Please select a valid active product.' }
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return { error: 'Quantity must be greater than 0.' }
    }

    const product = await Product.findById(productId).lean()
    if (!product || product.status === 'inactive') {
      return { error: 'Selected product was not found or is inactive.' }
    }

    const rate = roundCurrency(product.price)
    const taxRate = Number.parseFloat(product.taxRate) || 0
    const lineSub = roundCurrency(rate * quantity)
    const taxAmount = roundCurrency((lineSub * taxRate) / 100)

    normalizedLineItems = [
      {
        productId: product._id,
        description: product.name,
        hsnCode: product.hsnCode || '',
        unit: product.unit || 'pcs',
        qty: quantity,
        rate,
        taxRate,
        taxAmount,
        lineTotal: roundCurrency(lineSub + taxAmount),
      },
    ]
  }

  const subtotal = roundCurrency(
    normalizedLineItems.reduce((sum, item) => sum + item.qty * item.rate, 0)
  )
  const taxTotal = roundCurrency(
    normalizedLineItems.reduce((sum, item) => sum + item.taxAmount, 0)
  )
  const total = roundCurrency(subtotal + taxTotal)

  return {
    mode,
    proposalTitle: mode === 'detailed' ? proposalTitle : '',
    ...customerSnapshot,
    lineItems: normalizedLineItems,
    subtotal,
    taxTotal,
    total,
    validUntil,
    notes,
    status,
    preparedBy: request.authUser?.name || request.authUser?.email || 'Staff',
  }
}

export async function listQuotations(request, response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Quotations are unavailable until the database is connected.',
    })
    return
  }

  const docs = await Quotation.find({}).sort({ createdAt: -1 }).lean()
  response.json({
    quotations: docs.map(formatQuotation),
  })
}

export async function createQuotation(request, response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Quotations are unavailable until the database is connected.',
    })
    return
  }

  const payload = await buildQuotationPayload(request.body, request)
  if (payload.error) {
    response.status(400).json({ message: payload.error })
    return
  }

  const quotationNumber = await generateNextQuotationNumber()

  const created = await Quotation.create({
    ...payload,
    quotationNumber,
    createdBy: request.authUser?._id || null,
  })

  const formatted = formatQuotation(created)

  await recordActivity({
    request,
    action: 'Created',
    resource: 'Quotations',
    record: `${formatted.quotationNumber} · ${formatted.customerName}`,
    recordId: formatted.id,
    after: formatted,
  })

  response.status(201).json({ quotation: formatted })
}

export async function updateQuotation(request, response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Quotations are unavailable until the database is connected.',
    })
    return
  }

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid quotation ID.' })
    return
  }

  const existing = await Quotation.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Quotation not found.' })
    return
  }

  const payload = await buildQuotationPayload(request.body, request)
  if (payload.error) {
    response.status(400).json({ message: payload.error })
    return
  }

  const updated = await Quotation.findByIdAndUpdate(
    id,
    { $set: payload },
    { new: true, runValidators: true }
  ).lean()

  if (!updated) {
    response.status(404).json({ message: 'Quotation not found.' })
    return
  }

  const beforeSnapshot = formatQuotation(existing)
  const afterSnapshot = formatQuotation(updated)

  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Quotations',
    record: `${afterSnapshot.quotationNumber} · ${afterSnapshot.customerName}`,
    recordId: afterSnapshot.id,
    before: beforeSnapshot,
    after: afterSnapshot,
  })

  response.json({ quotation: afterSnapshot })
}

export async function deleteQuotation(request, response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Quotations are unavailable until the database is connected.',
    })
    return
  }

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid quotation ID.' })
    return
  }

  const deleted = await Quotation.findByIdAndDelete(id).lean()
  if (!deleted) {
    response.status(404).json({ message: 'Quotation not found.' })
    return
  }

  const beforeSnapshot = formatQuotation(deleted)

  await recordActivity({
    request,
    action: 'Deleted',
    resource: 'Quotations',
    record: `${beforeSnapshot.quotationNumber} · ${beforeSnapshot.customerName}`,
    recordId: beforeSnapshot.id,
    before: beforeSnapshot,
    after: null,
  })

  response.json({ deleted: true, id: beforeSnapshot.id })
}
