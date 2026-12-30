import { Router } from 'express'
import { createBdo } from '../controllers/bdoController.js'
import { authenticate, requireAdminAccess } from '../middleware/auth.js'

const router = Router()

router.post('/', authenticate, requireAdminAccess, createBdo)

export default router
