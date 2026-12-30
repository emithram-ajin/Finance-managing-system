import { Router } from 'express'
import {
  createNote,
  deleteNote,
  listNotes,
  togglePinNote,
  updateNote,
} from '../controllers/notesController.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()

router.use(authenticate)

router.get('/', listNotes)
router.post('/', createNote)
router.patch('/:id', updateNote)
router.patch('/:id/pin', togglePinNote)
router.delete('/:id', deleteNote)

export default router
