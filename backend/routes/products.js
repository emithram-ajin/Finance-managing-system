import { Router } from 'express'
import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { authenticate } from '../middleware/auth.js'
import { PRODUCT_STATUSES, Product } from '../models/Product.js'

const router = Router()

function formatProduct(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    sku: doc.sku || '',
    hsnCode: doc.hsnCode || '',
    category: doc.category || 'Electronics',
    unit: doc.unit || 'pcs',
    status: doc.status || 'active',
    price: doc.price ?? 0,
    costPrice: doc.costPrice ?? '',
    stock: doc.stock ?? 0,
    taxRate: String(doc.taxRate ?? '18'),
    description: doc.description || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).getTime() : Date.now(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).getTime() : Date.now(),
  }
}

function ensureConnected(response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Products are unavailable until the database is connected.',
    })
    return false
  }
  return true
}

function parseProductPayload(body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const sku = typeof body?.sku === 'string' ? body.sku.trim() : ''
  const hsnCode = typeof body?.hsnCode === 'string' ? body.hsnCode.trim() : ''
  const category =
    typeof body?.category === 'string' && body.category.trim()
      ? body.category.trim()
      : 'Electronics'
  const unit =
    typeof body?.unit === 'string' && body.unit.trim() ? body.unit.trim() : 'pcs'
  const status =
    typeof body?.status === 'string' && PRODUCT_STATUSES.includes(body.status.trim())
      ? body.status.trim()
      : 'active'
  const taxRate =
    body?.taxRate !== undefined && body?.taxRate !== null
      ? String(body.taxRate).trim()
      : '18'
  const description =
    typeof body?.description === 'string' ? body.description.trim() : ''

  if (!name || name.length > 120) {
    return { error: 'Product name is required (1–120 characters).' }
  }

  const price = Number(body?.price)
  if (body?.price === '' || body?.price === null || body?.price === undefined || !Number.isFinite(price) || price < 0) {
    return { error: 'Selling price must be a valid number (0 or greater).' }
  }

  let costPrice = null
  if (body?.costPrice !== '' && body?.costPrice !== null && body?.costPrice !== undefined) {
    const parsedCost = Number(body.costPrice)
    if (!Number.isFinite(parsedCost) || parsedCost < 0) {
      return { error: 'Cost price must be 0 or greater.' }
    }
    costPrice = parsedCost
  }

  let stock = 0
  if (body?.stock !== '' && body?.stock !== null && body?.stock !== undefined) {
    const parsedStock = Number(body.stock)
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      return { error: 'Stock must be 0 or greater.' }
    }
    stock = Math.floor(parsedStock)
  }

  return {
    data: {
      name,
      sku,
      hsnCode,
      category,
      unit,
      status,
      price,
      costPrice,
      stock,
      taxRate,
      description,
    },
  }
}

router.get('/', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const docs = await Product.find({}).sort({ updatedAt: -1 }).lean()
  response.json({ products: docs.map(formatProduct) })
})

router.post('/', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const { data, error } = parseProductPayload(request.body)
  if (error) {
    response.status(400).json({ message: error })
    return
  }

  if (data.sku) {
    const duplicate = await Product.findOne({
      sku: { $regex: new RegExp(`^${data.sku.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    }).lean()
    if (duplicate) {
      response.status(409).json({ message: 'A product with this SKU already exists.' })
      return
    }
  }

  const created = await Product.create({
    ...data,
    createdBy: request.authUser?._id || null,
  })

  const formatted = formatProduct(created)

  await recordActivity({
    request,
    action: 'Created',
    resource: 'Products',
    record: formatted.name,
    recordId: formatted.id,
    after: formatted,
  })

  response.status(201).json({ product: formatted })
})

router.put('/:id', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid product ID.' })
    return
  }

  const existing = await Product.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Product not found.' })
    return
  }

  const { data, error } = parseProductPayload(request.body)
  if (error) {
    response.status(400).json({ message: error })
    return
  }

  if (data.sku) {
    const duplicate = await Product.findOne({
      _id: { $ne: id },
      sku: { $regex: new RegExp(`^${data.sku.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    }).lean()
    if (duplicate) {
      response.status(409).json({ message: 'A product with this SKU already exists.' })
      return
    }
  }

  const updated = await Product.findByIdAndUpdate(
    id,
    { $set: data },
    { new: true }
  ).lean()

  const formatted = formatProduct(updated)

  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Products',
    record: formatted.name,
    recordId: formatted.id,
    before: formatProduct(existing),
    after: formatted,
  })

  response.json({ product: formatted })
})

router.patch('/:id/stock', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid product ID.' })
    return
  }

  const existing = await Product.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Product not found.' })
    return
  }

  const delta = Number(request.body?.delta)
  if (!Number.isFinite(delta)) {
    response.status(400).json({ message: 'Stock adjustment delta must be a number.' })
    return
  }

  const nextStock = Math.max(0, Math.floor((existing.stock ?? 0) + delta))
  const updated = await Product.findByIdAndUpdate(
    id,
    { $set: { stock: nextStock } },
    { new: true }
  ).lean()

  const formatted = formatProduct(updated)
  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Products',
    record: formatted.name,
    recordId: formatted.id,
    before: { stock: existing.stock ?? 0 },
    after: { stock: formatted.stock },
  })

  response.json({ product: formatted })
})

router.patch('/:id/status', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid product ID.' })
    return
  }

  const existing = await Product.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Product not found.' })
    return
  }

  const nextStatus =
    typeof request.body?.status === 'string' &&
    PRODUCT_STATUSES.includes(request.body.status)
      ? request.body.status
      : existing.status === 'inactive'
      ? 'active'
      : 'inactive'

  const updated = await Product.findByIdAndUpdate(
    id,
    { $set: { status: nextStatus } },
    { new: true }
  ).lean()

  const formatted = formatProduct(updated)
  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Products',
    record: formatted.name,
    recordId: formatted.id,
    before: { status: existing.status },
    after: { status: formatted.status },
  })

  response.json({ product: formatted })
})

router.delete('/:id', authenticate, async (request, response) => {
  if (!ensureConnected(response)) return

  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid product ID.' })
    return
  }

  const existing = await Product.findById(id).lean()
  if (!existing) {
    response.status(404).json({ message: 'Product not found.' })
    return
  }

  await Product.deleteOne({ _id: id })

  const beforeSnapshot = formatProduct(existing)
  await recordActivity({
    request,
    action: 'Deleted',
    resource: 'Products',
    record: beforeSnapshot.name,
    recordId: beforeSnapshot.id,
    before: beforeSnapshot,
    after: null,
  })

  response.json({ deleted: true, id })
})

export default router
