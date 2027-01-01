import { Router } from 'express'
import {
  createCustomer,
  deleteCustomer,
  listCustomers,
  updateCustomer,
} from '../controllers/customerController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

// GET /api/customers — Get all customers to display in Customer Book
router.get('/', authenticate, listCustomers)

// POST /api/customers — Add a new customer (requires user to be signed in)
router.post('/', authenticate, createCustomer)

// PUT /api/customers/:id — Update an existing customer
router.put('/:id', authenticate, updateCustomer)

// DELETE /api/customers/:id — Delete a customer
router.delete('/:id', authenticate, deleteCustomer)

export default router

