import { Router } from 'express'
import {
  createBdo,
  deleteBdo,
  listBdos,
  updateBdo,
} from '../controllers/bdoController.js'
import { authenticate, requireAdminAccess } from '../middleware/auth.js'

const router = Router()

router.get('/', authenticate, requireAdminAccess, listBdos)
router.post('/', authenticate, requireAdminAccess, createBdo)
router.put('/:id', authenticate, requireAdminAccess, updateBdo)
router.delete('/:id', authenticate, requireAdminAccess, deleteBdo)

export default router
