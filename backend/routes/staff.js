import { Router } from 'express'
import mongoose from 'mongoose'
import { hashPassword } from '../lib/auth.js'
import { recordActivity } from '../lib/activityLogger.js'
import { authenticate, requireStaffManager } from '../middleware/auth.js'
import { STAFF_PERMISSION_KEYS, STAFF_ROLES, User } from '../models/User.js'

const router = Router()
const roleSet = new Set(STAFF_ROLES)
const permissionSet = new Set(STAFF_PERMISSION_KEYS)

router.use(authenticate, requireStaffManager)

function publicStaff(user) {
  return {
    id: user.id,
    fullName: user.name,
    employeeCode: user.employeeCode,
    email: user.email,
    role: user.role,
    active: user.active,
    createSignupCode: user.createSignupCode,
    permissions: Object.fromEntries(
      STAFF_PERMISSION_KEYS.map((key) => [key, Boolean(user.permissions?.[key])])
    ),
  }
}

function validatePermissions(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const entries = Object.entries(value)
  if (entries.some(([key, enabled]) => !permissionSet.has(key) || typeof enabled !== 'boolean')) {
    return null
  }
  return Object.fromEntries(STAFF_PERMISSION_KEYS.map((key) => [key, value[key] === true]))
}

function hasDuplicateKey(error) {
  return error?.code === 11000
}

router.get('/', async (request, response) => {
  const users = await User.find({ role: { $in: STAFF_ROLES } }).sort({ name: 1 })
  response.json({ staff: users.map(publicStaff) })
})

router.post('/', async (request, response) => {
  const {
    fullName,
    employeeCode,
    email,
    password,
    role,
    active,
    createSignupCode,
    permissions,
  } = request.body ?? {}
  const normalizedName = typeof fullName === 'string' ? fullName.trim() : ''
  const normalizedCode = typeof employeeCode === 'string' ? employeeCode.trim().toUpperCase() : ''
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
  const normalizedPermissions = validatePermissions(permissions)
  const normalizedCreateSignupCode =
    createSignupCode === undefined ? false : createSignupCode

  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    response.status(400).json({ message: 'Password must be between 6 and 128 characters.' })
    return
  }

  if (
    normalizedName.length < 2 ||
    normalizedName.length > 100 ||
    !normalizedCode ||
    normalizedCode.length > 32 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
    normalizedEmail.length > 254 ||
    !roleSet.has(role) ||
    typeof active !== 'boolean' ||
    typeof normalizedCreateSignupCode !== 'boolean' ||
    !normalizedPermissions
  ) {
    response.status(400).json({ message: 'Staff profile contains invalid or missing fields.' })
    return
  }

  try {
    const user = await User.create({
      name: normalizedName,
      employeeCode: normalizedCode,
      email: normalizedEmail,
      passwordHash: await hashPassword(password),
      role,
      active,
      createSignupCode: normalizedCreateSignupCode,
      permissions: normalizedPermissions,
    })
    const staffRecord = publicStaff(user)
    await recordActivity({
      request,
      action: 'Created',
      resource: 'Staff',
      record: user.name,
      recordId: user.id,
      before: null,
      after: staffRecord,
    })
    response.status(201).json({ staff: staffRecord })
  } catch (error) {
    if (hasDuplicateKey(error)) {
      response.status(409).json({ message: 'That email or employee code is already in use.' })
      return
    }
    throw error
  }
})

router.patch('/:id', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    response.status(400).json({ message: 'Invalid staff profile ID.' })
    return
  }

  const { role, active, createSignupCode, permissions } = request.body ?? {}
  const normalizedPermissions = validatePermissions(permissions)
  const hasCreateSignupCode = createSignupCode !== undefined
  if (
    !roleSet.has(role) ||
    typeof active !== 'boolean' ||
    (hasCreateSignupCode && typeof createSignupCode !== 'boolean') ||
    !normalizedPermissions
  ) {
    response.status(400).json({ message: 'Access settings contain invalid or missing fields.' })
    return
  }

  const existingUser = await User.findOne({ _id: request.params.id, role: { $in: STAFF_ROLES } })
  if (!existingUser) {
    response.status(404).json({ message: 'Staff profile not found.' })
    return
  }

  const beforeSnapshot = publicStaff(existingUser)
  const updateFields = { role, active, permissions: normalizedPermissions }
  if (hasCreateSignupCode) {
    updateFields.createSignupCode = createSignupCode
  }

  const user = await User.findOneAndUpdate(
    { _id: request.params.id, role: { $in: STAFF_ROLES } },
    { $set: updateFields },
    { returnDocument: 'after', runValidators: true }
  )
  const afterSnapshot = publicStaff(user)
  await recordActivity({
    request,
    action: 'Updated',
    resource: 'Staff',
    record: user.name,
    recordId: user.id,
    before: beforeSnapshot,
    after: afterSnapshot,
  })
  response.json({ staff: afterSnapshot })
})

export default router
