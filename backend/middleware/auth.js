import mongoose from 'mongoose'
import { readAuthCookie, verifyAuthToken } from '../lib/auth.js'
import { User } from '../models/User.js'

export async function authenticate(request, response, next) {
  if (mongoose.connection.readyState !== 1) {
    response.status(503).json({ message: 'Authentication is unavailable until the database is connected.' })
    return
  }

  const claims = verifyAuthToken(readAuthCookie(request))
  if (!claims) {
    response.status(401).json({ message: 'Authentication required.' })
    return
  }

  const user = await User.findById(claims.userId)
  if (!user || !user.active) {
    response.status(401).json({ message: 'Authentication required.' })
    return
  }

  request.authUser = user
  next()
}

export function requireSuperadmin(request, response, next) {
  if (request.authUser?.role !== 'superadmin') {
    response.status(403).json({ message: 'Superadmin access required.' })
    return
  }
  next()
}

export function requireStaffManager(request, response, next) {
  const user = request.authUser
  const isSuperadmin = user?.role === 'superadmin'
  const isPermittedAdmin =
    user?.role === 'Admin' && Boolean(user?.permissions?.onboardStaff)

  if (!isSuperadmin && !isPermittedAdmin) {
    response.status(403).json({ message: 'Staff management permission required.' })
    return
  }
  next()
}

export function requireAdminAccess(request, response, next) {
  const role = request.authUser?.role
  if (role !== 'superadmin' && role !== 'Admin') {
    response.status(403).json({ message: 'Administrator access required.' })
    return
  }
  next()
}

export function requireFinanceAccess(request, response, next) {
  const user = request.authUser
  const isAdmin = user?.role === 'superadmin' || user?.role === 'Admin'
  const canRecordFinance = Boolean(user?.permissions?.recordIncomeExpenses)

  if (!isAdmin && !canRecordFinance) {
    response.status(403).json({
      message: 'Income and expense permission required.',
    })
    return
  }
  next()
}
