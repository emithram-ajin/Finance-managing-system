import { Router } from 'express'
import {
  createExpenseRefund,
  deleteExpenseRefund,
  getExpenseRefund,
  listExpenseRefunds,
  updateExpenseRefund,
} from '../controllers/expenseRefundController.js'
import { authenticate, requireFinanceAccess } from '../middleware/auth.js'

const router = Router()

router.use(authenticate, requireFinanceAccess)

router.get('/', listExpenseRefunds)
router.get('/:id', getExpenseRefund)
router.post('/', createExpenseRefund)
router.patch('/:id', updateExpenseRefund)
router.delete('/:id', deleteExpenseRefund)

export default router
