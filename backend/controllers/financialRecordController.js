import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { formatDisplayDate, toDateKeyIST } from '../lib/dateIST.js'
import { BankAccount } from '../models/BankAccount.js'
import { BDO } from '../models/BDO.js'
import { CategoryGroup } from '../models/CategoryGroup.js'
import { isDateClosed } from '../models/DailyCloseout.js'
import { PAYMENT_METHODS } from '../models/Income.js'

export function createFinancialRecordController({
  Model,
  categoryKind,
  resource,
  responseKey,
  bankAccountField,
}) {
  const recordName = resource.toLowerCase()
  const fields = [
    'amount',
    'transactionDate',
    'categoryGroup',
    'category',
    'subcategory',
    'paymentMethod',
    bankAccountField,
    'description',
    'paymentReference',
    'productOrService',
    'bdo',
    'document',
  ]

  function formatRecord(doc) {
    return {
      id: String(doc._id),
      amount: doc.amount,
      transactionDate: new Date(doc.transactionDate).toISOString(),
      categoryGroup: String(doc.categoryGroup),
      category: String(doc.category),
      subcategory: String(doc.subcategory),
      paymentMethod: doc.paymentMethod,
      [bankAccountField]: doc[bankAccountField]
        ? String(doc[bankAccountField])
        : null,
      description: doc.description,
      paymentReference: doc.paymentReference || '',
      productOrService: doc.productOrService ? String(doc.productOrService) : null,
      bdo: doc.bdo ? String(doc.bdo) : null,
      document: doc.document || '',
      createdBy: String(doc.createdBy),
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
      updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
    }
  }

  function normalizePayload(body, existing = null) {
    const values = {}
    for (const field of fields) {
      values[field] =
        Object.prototype.hasOwnProperty.call(body || {}, field)
          ? body[field]
          : existing?.[field]
    }

    const amountText = String(values.amount ?? '').trim()
    const amount = Number(amountText)
    if (
      !/^\d+(\.\d{1,2})?$/.test(amountText) ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return { error: 'Amount must be greater than zero and have at most 2 decimal places.' }
    }

    const transactionDate = new Date(values.transactionDate)
    if (!values.transactionDate || Number.isNaN(transactionDate.getTime())) {
      return { error: 'A valid transaction date is required.' }
    }

    const ids = {}
    for (const field of [
      'categoryGroup',
      'category',
      'subcategory',
      bankAccountField,
      'productOrService',
      'bdo',
    ]) {
      const raw = values[field]
      const required = ['categoryGroup', 'category', 'subcategory'].includes(field)
      if (raw === '' || raw === null || raw === undefined) {
        if (required) return { error: `${field} is required.` }
        ids[field] = null
        continue
      }
      if (!mongoose.isValidObjectId(raw)) {
        return { error: `${field} must be a valid ID.` }
      }
      ids[field] = new mongoose.Types.ObjectId(raw)
    }

    const paymentMethod =
      typeof values.paymentMethod === 'string' ? values.paymentMethod.trim() : ''
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return { error: 'Select a valid payment method.' }
    }
    if (paymentMethod !== 'cash' && !ids[bankAccountField]) {
      return { error: `${bankAccountField} is required for non-cash payments.` }
    }

    const description =
      typeof values.description === 'string' ? values.description.trim() : ''
    if (!description || description.length > 1000) {
      return { error: 'Description is required and must be 1000 characters or fewer.' }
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

    const document = typeof values.document === 'string' ? values.document.trim() : ''
    if (values.document != null && typeof values.document !== 'string') {
      return { error: 'Document must be a URL or storage reference.' }
    }
    if (document.length > 2048) {
      return { error: 'Document reference must be 2048 characters or fewer.' }
    }

    return {
      payload: {
        amount,
        transactionDate,
        ...ids,
        paymentMethod,
        description,
        paymentReference,
        document,
      },
    }
  }

  async function validateReferences(payload) {
    const group = await CategoryGroup.findOne({
      _id: payload.categoryGroup,
      kind: categoryKind,
    })
    if (!group) return `${resource} category group not found.`

    const category = group.categories.id(payload.category)
    if (!category) return 'Category does not belong to the selected group.'

    const hasSubcategory = (category.subcategories || []).some(
      (item) =>
        item &&
        typeof item === 'object' &&
        mongoose.isValidObjectId(item._id) &&
        String(item._id) === String(payload.subcategory)
    )
    if (!hasSubcategory) return 'Subcategory does not belong to the selected category.'

    const bankAccountId = payload[bankAccountField]
    if (
      bankAccountId &&
      !(await BankAccount.exists({ _id: bankAccountId, active: true }))
    ) {
      return 'Bank account not found.'
    }
    if (payload.bdo && !(await BDO.exists({ _id: payload.bdo }))) {
      return 'BDO not found.'
    }
    return ''
  }

  async function listRecords(request, response) {
    const records = await Model.find({})
      .sort({ transactionDate: -1, createdAt: -1 })
      .lean()
    response.json({ [responseKey]: records.map(formatRecord) })
  }

  async function getRecord(request, response) {
    const { id } = request.params
    if (!mongoose.isValidObjectId(id)) {
      response.status(400).json({ message: `Invalid ${recordName} ID.` })
      return
    }

    const record = await Model.findById(id).lean()
    if (!record) {
      response.status(404).json({ message: `${resource} not found.` })
      return
    }
    response.json({ [recordName]: formatRecord(record) })
  }

  async function createRecord(request, response) {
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
        message: `${formatDisplayDate(dateKey)} is closed. Reopen the day before adding entries.`,
      })
      return
    }

    const created = await Model.create({
      ...payload,
      createdBy: request.authUser._id,
    })
    const formatted = formatRecord(created)

    await recordActivity({
      request,
      action: 'Created',
      resource,
      record: formatted.description,
      recordId: formatted.id,
      after: formatted,
    })

    response.status(201).json({ [recordName]: formatted })
  }

  async function updateRecord(request, response) {
    const { id } = request.params
    if (!mongoose.isValidObjectId(id)) {
      response.status(400).json({ message: `Invalid ${recordName} ID.` })
      return
    }

    const existing = await Model.findById(id)
    if (!existing) {
      response.status(404).json({ message: `${resource} not found.` })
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
        message: `${formatDisplayDate(oldDateKey)} is closed. Reopen the day before editing entries.`,
      })
      return
    }
    if (newDateKey !== oldDateKey && (await isDateClosed(newDateKey))) {
      response.status(409).json({
        message: `${formatDisplayDate(newDateKey)} is closed. Reopen the day before moving entries there.`,
      })
      return
    }

    const before = formatRecord(existing)
    Object.assign(existing, payload)
    await existing.save()
    const formatted = formatRecord(existing)

    await recordActivity({
      request,
      action: 'Updated',
      resource,
      record: formatted.description,
      recordId: formatted.id,
      before,
      after: formatted,
    })

    response.json({ [recordName]: formatted })
  }

  async function deleteRecord(request, response) {
    const { id } = request.params
    if (!mongoose.isValidObjectId(id)) {
      response.status(400).json({ message: `Invalid ${recordName} ID.` })
      return
    }

    const existing = await Model.findById(id).lean()
    if (!existing) {
      response.status(404).json({ message: `${resource} not found.` })
      return
    }

    const dateKey = toDateKeyIST(existing.transactionDate)
    if (await isDateClosed(dateKey)) {
      response.status(409).json({
        message: `${formatDisplayDate(dateKey)} is closed. Reopen the day before deleting entries.`,
      })
      return
    }

    const deleted = await Model.findByIdAndDelete(id).lean()
    if (!deleted) {
      response.status(404).json({ message: `${resource} not found.` })
      return
    }

    const before = formatRecord(deleted)
    await recordActivity({
      request,
      action: 'Deleted',
      resource,
      record: before.description,
      recordId: before.id,
      before,
      after: null,
    })

    response.json({ deleted: true, id: before.id })
  }

  return {
    list: listRecords,
    get: getRecord,
    create: createRecord,
    update: updateRecord,
    delete: deleteRecord,
  }
}
