import { Router } from 'express'
import mongoose from 'mongoose'
import {
  clearAuthCookie,
  createAuthToken,
  readAuthCookie,
  setAuthCookie,
  verifyAuthToken,
  verifyPassword,
} from '../lib/auth.js'
import { recordActivity } from '../lib/activityLogger.js'
import { authenticate } from '../middleware/auth.js'
import { STAFF_PERMISSION_KEYS, User } from '../models/User.js'

const router = Router()

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    employeeCode: user.employeeCode || '',
    permissions: Object.fromEntries(
      STAFF_PERMISSION_KEYS.map((key) => [key, Boolean(user.permissions?.[key])])
    ),
  }
}

router.post('/login', async (request, response) => {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({ message: 'Authentication is unavailable until the database is connected.' })
    return
  }

  const { email, password } = request.body ?? {}
  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email.trim() ||
    !password ||
    password.length > 128
  ) {
    response.status(400).json({ message: 'Enter a valid email address and password.' })
    return
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash')
  if (!user || !user.active || !(await verifyPassword(password, user.passwordHash))) {
    await recordActivity({
      request,
      user: user || { email: email.trim().toLowerCase() },
      action: 'FailedLogin',
      resource: 'Auth',
      record: email.trim().toLowerCase(),
      recordId: user?.id || null,
      after: {
        reason: !user
          ? 'User not found'
          : !user.active
            ? 'Account inactive'
            : 'Invalid password',
      },
    })
    response.status(401).json({ message: 'Email or password is incorrect.' })
    return
  }

  const token = createAuthToken(user.id)
  setAuthCookie(response, token)
  const payloadUser = publicUser(user)
  await recordActivity({
    request,
    user,
    action: 'Login',
    resource: 'Auth',
    record: user.email,
    recordId: user.id,
    after: payloadUser,
  })
  response.json({ user: payloadUser })
})

router.get('/me', authenticate, (request, response) => {
  response.json({ user: publicUser(request.authUser) })
})

router.post('/logout', async (request, response) => {
  const claims = verifyAuthToken(readAuthCookie(request))
  if (claims && mongoose.connection.readyState === 1) {
    const user = await User.findById(claims.userId)
    if (user) {
      await recordActivity({
        request,
        user,
        action: 'Logout',
        resource: 'Auth',
        record: user.email,
        recordId: user.id,
      })
    }
  }
  clearAuthCookie(response)
  response.status(204).end()
})

export default router
