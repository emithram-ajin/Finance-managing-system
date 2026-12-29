import { Router } from 'express'
import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { authenticate, requireAdminAccess } from '../middleware/auth.js'
import {
  CompanySettings,
  GST_REGISTRATION_TYPES,
} from '../models/CompanySettings.js'

const router = Router()

const DEFAULT_SETTINGS = {
  companyName: 'test pdf',
  legalBusinessName: 'test1',
  stateUt: 'Kerala',
  pinCode: '',
  businessAddress: '',
  phone: '',
  businessEmail: '',
  gstRegistration: 'Unregistered',
  gstin: '',
  pan: '',
  invoicePrefix: 'INV',
}

function formatSettings(doc) {
  if (!doc) return { ...DEFAULT_SETTINGS }
  return {
    id: String(doc._id),
    companyName: doc.companyName || '',
    legalBusinessName: doc.legalBusinessName || '',
    stateUt: doc.stateUt || '',
    pinCode: doc.pinCode || '',
    businessAddress: doc.businessAddress || '',
    phone: doc.phone || '',
    businessEmail: doc.businessEmail || '',
    gstRegistration: doc.gstRegistration || 'Unregistered',
    gstin: doc.gstin || '',
    pan: doc.pan || '',
    invoicePrefix: doc.invoicePrefix || 'INV',
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  }
}

router.get('/', authenticate, requireAdminAccess, async (request, response) => {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Company settings are unavailable until the database is connected.',
    })
    return
  }

  let doc = await CompanySettings.findOne({ key: 'default' }).lean()
  if (!doc) {
    doc = await CompanySettings.create({
      key: 'default',
      ...DEFAULT_SETTINGS,
      updatedBy: request.authUser?._id || null,
    })
  }

  response.json({ settings: formatSettings(doc) })
})

router.put('/', authenticate, requireAdminAccess, async (request, response) => {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Company settings are unavailable until the database is connected.',
    })
    return
  }

  const body = request.body ?? {}
  const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : ''
  const legalBusinessName =
    typeof body.legalBusinessName === 'string' ? body.legalBusinessName.trim() : ''
  const stateUt = typeof body.stateUt === 'string' ? body.stateUt.trim() : ''
  const pinCode = typeof body.pinCode === 'string' ? body.pinCode.trim() : ''
  const businessAddress =
    typeof body.businessAddress === 'string' ? body.businessAddress.trim() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
  const businessEmail =
    typeof body.businessEmail === 'string' ? body.businessEmail.trim().toLowerCase() : ''
  const gstRegistration =
    typeof body.gstRegistration === 'string'
      ? body.gstRegistration.trim()
      : 'Unregistered'
  const gstin =
    gstRegistration === 'Unregistered'
      ? ''
      : typeof body.gstin === 'string'
      ? body.gstin.trim().toUpperCase()
      : ''
  const pan = typeof body.pan === 'string' ? body.pan.trim().toUpperCase() : ''
  const invoicePrefix =
    typeof body.invoicePrefix === 'string' ? body.invoicePrefix.trim().toUpperCase() : ''

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PIN_REGEX = /^[1-9][0-9]{5}$/
const PHONE_ALLOWED_REGEX = /^[0-9+\-\s()]+$/
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
const INVOICE_PREFIX_REGEX = /^[A-Z0-9_-]{1,10}$/

  if (!companyName || companyName.length < 2 || companyName.length > 120) {
    response.status(400).json({
      message: 'Company name is required (2–120 characters).',
    })
    return
  }

  if (
    !legalBusinessName ||
    legalBusinessName.length < 2 ||
    legalBusinessName.length > 160
  ) {
    response.status(400).json({
      message: 'Legal business name is required (2–160 characters).',
    })
    return
  }

  if (!stateUt || stateUt.length < 2 || stateUt.length > 80) {
    response.status(400).json({
      message: 'State / UT is required (2–80 characters).',
    })
    return
  }

  if (pinCode && !PIN_REGEX.test(pinCode)) {
    response.status(400).json({ message: 'Enter a valid 6-digit PIN code.' })
    return
  }

  if (phone) {
    const digitsOnly = phone.replace(/\D/g, '')
    if (!PHONE_ALLOWED_REGEX.test(phone) || digitsOnly.length < 10 || digitsOnly.length > 15) {
      response.status(400).json({
        message: 'Enter a valid 10 to 15 digit phone number.',
      })
      return
    }
  }

  if (businessEmail && !EMAIL_REGEX.test(businessEmail)) {
    response.status(400).json({ message: 'Enter a valid business email address.' })
    return
  }

  if (!GST_REGISTRATION_TYPES.includes(gstRegistration)) {
    response.status(400).json({ message: 'Invalid GST registration type.' })
    return
  }

  if (gstRegistration !== 'Unregistered' && !gstin) {
    response.status(400).json({
      message: 'GSTIN is required for registered businesses.',
    })
    return
  }

  if (gstin && !GSTIN_REGEX.test(gstin)) {
    response.status(400).json({
      message: 'Enter a valid 15-character GSTIN (e.g. 32ABCDE1234F1Z5).',
    })
    return
  }

  if (pan && !PAN_REGEX.test(pan)) {
    response.status(400).json({
      message: 'Enter a valid 10-character PAN (e.g. ABCDE1234F).',
    })
    return
  }

  if (gstin && pan && gstin.slice(2, 12) !== pan) {
    response.status(400).json({
      message: 'PAN does not match the PAN embedded in GSTIN.',
    })
    return
  }

  if (!invoicePrefix || !INVOICE_PREFIX_REGEX.test(invoicePrefix)) {
    response.status(400).json({
      message:
        'Invoice prefix is required (1–10 letters, numbers, hyphens, or underscores).',
    })
    return
  }

  const existing = await CompanySettings.findOne({ key: 'default' }).lean()

  const payload = {
    companyName,
    legalBusinessName,
    stateUt,
    pinCode,
    businessAddress,
    phone,
    businessEmail,
    gstRegistration,
    gstin,
    pan,
    invoicePrefix,
    updatedBy: request.authUser?._id || null,
  }

  const updated = await CompanySettings.findOneAndUpdate(
    { key: 'default' },
    { $set: payload, $setOnInsert: { key: 'default' } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean()

  await recordActivity({
    request,
    action: existing ? 'Updated' : 'Created',
    resource: 'Company settings',
    record: updated.companyName,
    recordId: updated._id,
    before: existing ? formatSettings(existing) : null,
    after: formatSettings(updated),
  })

  response.json({ settings: formatSettings(updated) })
})

export default router
