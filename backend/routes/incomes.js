import { Router } from 'express'
import {
  createIncome,
  deleteIncome,
  getIncome,
  listIncomes,
  updateIncome,
} from '../controllers/incomeController.js'
import { authenticate, requireAdminAccess } from '../middleware/auth.js'

const router = Router()

router.use(authenticate, requireAdminAccess)

router.get('/', listIncomes)
router.get('/:id', getIncome)
router.post('/', createIncome)
router.patch('/:id', updateIncome)
router.delete('/:id', deleteIncome)

export default router
