import { Router } from 'express'
import {
  closeDay,
  getDailyBalanceSheet,
  reopenDay,
} from '../controllers/balanceSheetController.js'
import {
  authenticate,
  requireFinanceAccess,
  requireSuperadmin,
} from '../middleware/auth.js'

const router = Router()

router.get('/', authenticate, getDailyBalanceSheet)
router.post('/close', authenticate, requireFinanceAccess, closeDay)
router.post('/reopen', authenticate, requireSuperadmin, reopenDay)

export default router
