import { Router } from 'express'
import { createCustomer, listCustomers } from '../controllers/customerController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

// GET /api/customers — Get all customers to display in Customer Book
router.get('/', authenticate, listCustomers)

// POST /api/customers — Add a new customer (requires user to be signed in)
router.post('/', authenticate, createCustomer)

export default router

