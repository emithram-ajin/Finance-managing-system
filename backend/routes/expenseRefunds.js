import { Router } from 'express'
import {
  createExpenseRefund,
  deleteExpenseRefund,
  getExpenseRefund,
  listExpenseRefunds,
  updateExpenseRefund,
} from '../controllers/expenseRefundController.js'
import { authenticate, requireAdminAccess } from '../middleware/auth.js'

const router = Router()

router.use(authenticate, requireAdminAccess)

router.get('/', listExpenseRefunds)
router.get('/:id', getExpenseRefund)
router.post('/', createExpenseRefund)
router.patch('/:id', updateExpenseRefund)
router.delete('/:id', deleteExpenseRefund)

export default router
