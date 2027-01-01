import { Router } from 'express'
import {
  createQuotation,
  deleteQuotation,
  listQuotations,
  updateQuotation,
} from '../controllers/quotationController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

// GET /api/quotations — List prepared quotations
router.get('/', authenticate, listQuotations)

// POST /api/quotations — Prepare and save a new standard quotation
router.post('/', authenticate, createQuotation)

// PUT /api/quotations/:id — Update an existing quotation
router.put('/:id', authenticate, updateQuotation)

// DELETE /api/quotations/:id — Delete a quotation
router.delete('/:id', authenticate, deleteQuotation)

export default router
