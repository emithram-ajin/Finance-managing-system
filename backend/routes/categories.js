import { Router } from 'express'
import mongoose from 'mongoose'
import { recordActivity } from '../lib/activityLogger.js'
import { authenticate, requireAdminAccess, requireFinanceAccess } from '../middleware/auth.js'
import { CATEGORY_KINDS, CategoryGroup } from '../models/CategoryGroup.js'

const router = Router()

function formatGroup(doc) {
  return {
    id: String(doc._id),
    kind: doc.kind,
    name: doc.name,
    isUngrouped: Boolean(doc.isUngrouped),
    categories: (doc.categories || []).map((cat) => ({
      id: String(cat._id),
      name: cat.name,
      subcategories: (Array.isArray(cat.subcategories) ? cat.subcategories : [])
        .map((item) => (typeof item === 'string' ? item : item?.name))
        .filter((name) => typeof name === 'string'),
      subcategoryItems: (Array.isArray(cat.subcategories) ? cat.subcategories : [])
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({ id: String(item._id), name: item.name })),
    })),
  }
}

function ensureSubcategoryIds(group) {
  let changed = false
  for (const category of group.categories || []) {
    const subcategories = Array.isArray(category.subcategories)
      ? category.subcategories
      : []
    const normalized = subcategories
      .map((item) => {
        const name = typeof item === 'string' ? item.trim() : item?.name?.trim()
        if (!name) return null
        if (item && typeof item === 'object' && mongoose.isValidObjectId(item._id)) {
          if (item._id instanceof mongoose.Types.ObjectId) return item
          changed = true
          return { _id: new mongoose.Types.ObjectId(item._id), name }
        }
        changed = true
        return { _id: new mongoose.Types.ObjectId(), name }
      })
      .filter(Boolean)

    if (
      normalized.length !== subcategories.length ||
      normalized.some((item, index) => item !== subcategories[index])
    ) {
      category.subcategories = normalized
      changed = true
    }
  }
  return changed
}

function normalizeSubcategories(raw, existing = []) {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const result = []
  for (const item of raw) {
    const trimmed = typeof item === 'string' ? item.trim() : item?.name?.trim() || ''
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    const old = existing.find(
      (entry) =>
        (typeof entry === 'string' ? entry : entry?.name)?.toLowerCase() === key
    )
    result.push({
      _id:
        old?._id ||
        (mongoose.isValidObjectId(item?._id)
          ? item._id
          : new mongoose.Types.ObjectId()),
      name: trimmed,
    })
  }
  return result
}

function subcategoryNames(subcategories) {
  return (Array.isArray(subcategories) ? subcategories : [])
    .map((item) => (typeof item === 'string' ? item : item?.name))
    .filter((name) => typeof name === 'string')
}

function sortGroups(groups) {
  return [...groups].sort((a, b) => {
    if (a.isUngrouped !== b.isUngrouped) return a.isUngrouped ? 1 : -1
    return 0
  })
}

async function ensureUngroupedGroups(userId) {
  for (const kind of CATEGORY_KINDS) {
    const exists = await CategoryGroup.exists({ kind, isUngrouped: true })
    if (!exists) {
      await CategoryGroup.create({
        kind,
        name: 'Ungrouped',
        isUngrouped: true,
        categories: [],
        createdBy: userId || null,
      })
    }
  }
}

function ensureConnected(response) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({
      message: 'Categories are unavailable until the database is connected.',
    })
    return false
  }
  return true
}

router.get('/', authenticate, requireFinanceAccess, async (request, response) => {
  if (!ensureConnected(response)) return

  await ensureUngroupedGroups(request.authUser?._id)
  const docs = await CategoryGroup.find({}).sort({ createdAt: 1 })
  for (const doc of docs) {
    if (ensureSubcategoryIds(doc)) {
      doc.markModified('categories')
      await doc.save()
    }
  }

  const income = sortGroups(docs.filter((d) => d.kind === 'income')).map(formatGroup)
  const expenses = sortGroups(docs.filter((d) => d.kind === 'expenses')).map(formatGroup)

  response.json({ income, expenses })
})

router.post('/groups', authenticate, requireAdminAccess, async (request, response) => {
  if (!ensureConnected(response)) return

  const kind = typeof request.body?.kind === 'string' ? request.body.kind.trim() : ''
  const name = typeof request.body?.name === 'string' ? request.body.name.trim() : ''

  if (!CATEGORY_KINDS.includes(kind)) {
    response.status(400).json({ message: 'Category kind must be income or expenses.' })
    return
  }
  if (!name || name.length < 2 || name.length > 80) {
    response.status(400).json({ message: 'Group name is required (2–80 characters).' })
    return
  }

  const existing = await CategoryGroup.find({ kind }).lean()
  if (existing.some((g) => g.name.toLowerCase() === name.toLowerCase())) {
    response.status(409).json({ message: 'A group with this name already exists.' })
    return
  }

  const created = await CategoryGroup.create({
    kind,
    name,
    isUngrouped: false,
    categories: [],
    createdBy: request.authUser?._id || null,
  })

  const formatted = formatGroup(created)

  await recordActivity({
    request,
    action: 'Created',
    resource: 'Category groups',
    record: formatted.name,
    recordId: formatted.id,
    after: formatted,
  })

  response.status(201).json({ group: formatted })
})

router.put(
  '/groups/:groupId',
  authenticate,
  requireAdminAccess,
  async (request, response) => {
    if (!ensureConnected(response)) return

    const { groupId } = request.params
    if (!mongoose.isValidObjectId(groupId)) {
      response.status(400).json({ message: 'Invalid group ID.' })
      return
    }

    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : ''
    if (!name || name.length < 2 || name.length > 80) {
      response.status(400).json({ message: 'Group name is required (2–80 characters).' })
      return
    }

    const existing = await CategoryGroup.findById(groupId).lean()
    if (!existing) {
      response.status(404).json({ message: 'Category group not found.' })
      return
    }
    if (existing.isUngrouped) {
      response.status(400).json({ message: 'The Ungrouped section cannot be renamed.' })
      return
    }

    const siblings = await CategoryGroup.find({ kind: existing.kind }).lean()
    if (
      siblings.some(
        (g) =>
          String(g._id) !== String(groupId) &&
          g.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      response.status(409).json({ message: 'A group with this name already exists.' })
      return
    }

    const updated = await CategoryGroup.findByIdAndUpdate(
      groupId,
      { $set: { name } },
      { new: true }
    ).lean()

    const formatted = formatGroup(updated)

    await recordActivity({
      request,
      action: 'Updated',
      resource: 'Category groups',
      record: formatted.name,
      recordId: formatted.id,
      before: formatGroup(existing),
      after: formatted,
    })

    response.json({ group: formatted })
  }
)

router.delete(
  '/groups/:groupId',
  authenticate,
  requireAdminAccess,
  async (request, response) => {
    if (!ensureConnected(response)) return

    const { groupId } = request.params
    if (!mongoose.isValidObjectId(groupId)) {
      response.status(400).json({ message: 'Invalid group ID.' })
      return
    }

    const existing = await CategoryGroup.findById(groupId).lean()
    if (!existing) {
      response.status(404).json({ message: 'Category group not found.' })
      return
    }
    if (existing.isUngrouped) {
      response.status(400).json({ message: 'The Ungrouped section cannot be deleted.' })
      return
    }

    await CategoryGroup.deleteOne({ _id: groupId })

    const beforeSnapshot = formatGroup(existing)
    await recordActivity({
      request,
      action: 'Deleted',
      resource: 'Category groups',
      record: beforeSnapshot.name,
      recordId: beforeSnapshot.id,
      before: beforeSnapshot,
      after: null,
    })

    response.json({ deleted: true, id: groupId })
  }
)

router.post(
  '/groups/:groupId/categories',
  authenticate,
  requireAdminAccess,
  async (request, response) => {
    if (!ensureConnected(response)) return

    const { groupId } = request.params
    if (!mongoose.isValidObjectId(groupId)) {
      response.status(400).json({ message: 'Invalid group ID.' })
      return
    }

    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : ''
    const subcategories = normalizeSubcategories(request.body?.subcategories)

    if (!name || name.length > 80) {
      response.status(400).json({ message: 'Category name is required (1–80 characters).' })
      return
    }

    const group = await CategoryGroup.findById(groupId)
    if (!group) {
      response.status(404).json({ message: 'Category group not found.' })
      return
    }

    if (group.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      response.status(409).json({
        message: 'A category with this name already exists in this group.',
      })
      return
    }

    group.categories.push({ name, subcategories })
    await group.save()

    const formattedGroup = formatGroup(group)
    const createdCat = formattedGroup.categories[formattedGroup.categories.length - 1]

    await recordActivity({
      request,
      action: 'Created',
      resource: 'Categories',
      record: createdCat.name,
      recordId: createdCat.id,
      after: { ...createdCat, group: formattedGroup.name, kind: formattedGroup.kind },
    })

    response.status(201).json({ group: formattedGroup })
  }
)

router.put(
  '/groups/:groupId/categories/:categoryId',
  authenticate,
  requireAdminAccess,
  async (request, response) => {
    if (!ensureConnected(response)) return

    const { groupId, categoryId } = request.params
    if (!mongoose.isValidObjectId(groupId) || !mongoose.isValidObjectId(categoryId)) {
      response.status(400).json({ message: 'Invalid group or category ID.' })
      return
    }

    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : ''
    const targetGroupId =
      typeof request.body?.targetGroupId === 'string' && request.body.targetGroupId.trim()
        ? request.body.targetGroupId.trim()
        : groupId

    if (!name || name.length > 80) {
      response.status(400).json({ message: 'Category name is required (1–80 characters).' })
      return
    }
    if (!mongoose.isValidObjectId(targetGroupId)) {
      response.status(400).json({ message: 'Invalid target group ID.' })
      return
    }

    const sourceGroup = await CategoryGroup.findById(groupId)
    if (!sourceGroup) {
      response.status(404).json({ message: 'Category group not found.' })
      return
    }
    if (ensureSubcategoryIds(sourceGroup)) {
      sourceGroup.markModified('categories')
      await sourceGroup.save()
    }

    const categoryDoc = sourceGroup.categories.id(categoryId)
    if (!categoryDoc) {
      response.status(404).json({ message: 'Category not found.' })
      return
    }
    const subcategories = normalizeSubcategories(
      request.body?.subcategories,
      categoryDoc.subcategories
    )

    const beforeSnapshot = {
      id: String(categoryDoc._id),
      name: categoryDoc.name,
      subcategories: subcategoryNames(categoryDoc.subcategories),
      group: sourceGroup.name,
      kind: sourceGroup.kind,
    }

    if (targetGroupId === groupId) {
      const hasDup = sourceGroup.categories.some(
        (c) =>
          String(c._id) !== String(categoryId) &&
          c.name.toLowerCase() === name.toLowerCase()
      )
      if (hasDup) {
        response.status(409).json({
          message: 'A category with this name already exists in this group.',
        })
        return
      }

      categoryDoc.name = name
      categoryDoc.subcategories = subcategories
      await sourceGroup.save()

      const formattedSource = formatGroup(sourceGroup)
      await recordActivity({
        request,
        action: 'Updated',
        resource: 'Categories',
        record: name,
        recordId: categoryId,
        before: beforeSnapshot,
        after: {
          id: categoryId,
          name,
          subcategories: subcategoryNames(subcategories),
          group: sourceGroup.name,
          kind: sourceGroup.kind,
        },
      })

      response.json({ updatedGroups: [formattedSource] })
      return
    }

    const targetGroup = await CategoryGroup.findById(targetGroupId)
    if (!targetGroup || targetGroup.kind !== sourceGroup.kind) {
      response.status(400).json({ message: 'Invalid target category group.' })
      return
    }

    if (targetGroup.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      response.status(409).json({
        message: 'A category with this name already exists in the target group.',
      })
      return
    }

    sourceGroup.categories.pull({ _id: categoryId })
    targetGroup.categories.push({ _id: categoryDoc._id, name, subcategories })

    await Promise.all([sourceGroup.save(), targetGroup.save()])

    await recordActivity({
      request,
      action: 'Updated',
      resource: 'Categories',
      record: name,
      recordId: categoryId,
      before: beforeSnapshot,
      after: {
        id: categoryId,
        name,
        subcategories: subcategoryNames(subcategories),
        group: targetGroup.name,
        kind: targetGroup.kind,
      },
    })

    response.json({
      updatedGroups: [formatGroup(sourceGroup), formatGroup(targetGroup)],
    })
  }
)

router.delete(
  '/groups/:groupId/categories/:categoryId',
  authenticate,
  requireAdminAccess,
  async (request, response) => {
    if (!ensureConnected(response)) return

    const { groupId, categoryId } = request.params
    if (!mongoose.isValidObjectId(groupId) || !mongoose.isValidObjectId(categoryId)) {
      response.status(400).json({ message: 'Invalid group or category ID.' })
      return
    }

    const group = await CategoryGroup.findById(groupId)
    if (!group) {
      response.status(404).json({ message: 'Category group not found.' })
      return
    }

    const categoryDoc = group.categories.id(categoryId)
    if (!categoryDoc) {
      response.status(404).json({ message: 'Category not found.' })
      return
    }

    const beforeSnapshot = {
      id: String(categoryDoc._id),
      name: categoryDoc.name,
      subcategories: subcategoryNames(categoryDoc.subcategories),
      group: group.name,
      kind: group.kind,
    }

    group.categories.pull({ _id: categoryId })
    await group.save()

    await recordActivity({
      request,
      action: 'Deleted',
      resource: 'Categories',
      record: beforeSnapshot.name,
      recordId: beforeSnapshot.id,
      before: beforeSnapshot,
      after: null,
    })

    response.json({ group: formatGroup(group) })
  }
)

export default router
