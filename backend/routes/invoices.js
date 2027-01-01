import { Router } from 'express'
import {
  createInvoice,
  deleteInvoice,
  getInvoiceById,
  listInvoices,
  updateInvoice,
  updateInvoiceStatus,
} from '../controllers/invoiceController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

router.get('/', authenticate, listInvoices)
router.get('/:id', authenticate, getInvoiceById)
router.post('/', authenticate, createInvoice)
router.put('/:id', authenticate, updateInvoice)
router.patch('/:id/status', authenticate, updateInvoiceStatus)
router.delete('/:id', authenticate, deleteInvoice)

export default router
