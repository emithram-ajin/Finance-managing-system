import { Router } from 'express'
import {
  createExpense,
  deleteExpense,
  getExpense,
  listExpenses,
  updateExpense,
} from '../controllers/expenseController.js'
import { authenticate, requireFinanceAccess } from '../middleware/auth.js'

const router = Router()

router.use(authenticate, requireFinanceAccess)

router.get('/', listExpenses)
router.get('/:id', getExpense)
router.post('/', createExpense)
router.patch('/:id', updateExpense)
router.delete('/:id', deleteExpense)

export default router
