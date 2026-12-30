import mongoose from 'mongoose'
import { Note } from '../models/Note.js'

const NOTE_TTL_MS = 24 * 60 * 60 * 1000

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function formatNoteDate(dateValue) {
  const dt = dateValue ? new Date(dateValue) : new Date()
  if (Number.isNaN(dt.getTime())) return ''
  const day = String(dt.getDate()).padStart(2, '0')
  const month = SHORT_MONTHS[dt.getMonth()]
  const year = dt.getFullYear()
  return `${day} ${month} ${year}`
}

function formatNote(doc) {
  return {
    id: String(doc._id),
    title: doc.title || 'Untitled note',
    body: doc.body,
    pinned: Boolean(doc.pinned),
    date: formatNoteDate(doc.createdAt),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
    expiresAt: doc.expiresAt ? new Date(doc.expiresAt).toISOString() : null,
  }
}

export async function listNotes(request, response) {
  const docs = await Note.find({
    userId: request.authUser._id,
    expiresAt: { $gt: new Date() },
  })
    .sort({ pinned: -1, createdAt: -1 })
    .lean()

  response.json({
    notes: docs.map(formatNote),
  })
}

export async function createNote(request, response) {
  const rawTitle = typeof request.body?.title === 'string' ? request.body.title.trim() : ''
  const rawBody = typeof request.body?.body === 'string' ? request.body.body.trim() : ''
  const pinned = Boolean(request.body?.pinned)

  if (!rawBody) {
    response.status(400).json({ message: 'Note content is required.' })
    return
  }

  if (rawTitle.length > 160) {
    response.status(400).json({ message: 'Title must be 160 characters or less.' })
    return
  }

  if (rawBody.length > 5000) {
    response.status(400).json({ message: 'Note must be 5000 characters or less.' })
    return
  }

  const created = await Note.create({
    userId: request.authUser._id,
    title: rawTitle || 'Untitled note',
    body: rawBody,
    pinned,
    expiresAt: new Date(Date.now() + NOTE_TTL_MS),
  })

  response.status(201).json({
    note: formatNote(created),
  })
}

export async function updateNote(request, response) {
  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid note ID.' })
    return
  }

  const updates = {}
  if (typeof request.body?.title === 'string') {
    const title = request.body.title.trim()
    if (title.length > 160) {
      response.status(400).json({ message: 'Title must be 160 characters or less.' })
      return
    }
    updates.title = title || 'Untitled note'
  }

  if (typeof request.body?.body === 'string') {
    const body = request.body.body.trim()
    if (!body) {
      response.status(400).json({ message: 'Note content cannot be empty.' })
      return
    }
    if (body.length > 5000) {
      response.status(400).json({ message: 'Note must be 5000 characters or less.' })
      return
    }
    updates.body = body
  }

  if (typeof request.body?.pinned === 'boolean') {
    updates.pinned = request.body.pinned
  }

  if (Object.keys(updates).length === 0) {
    response.status(400).json({ message: 'No valid fields provided to update.' })
    return
  }

  const updated = await Note.findOneAndUpdate(
    {
      _id: id,
      userId: request.authUser._id,
      expiresAt: { $gt: new Date() },
    },
    { $set: updates },
    { new: true }
  ).lean()

  if (!updated) {
    response.status(404).json({ message: 'Note not found.' })
    return
  }

  response.json({
    note: formatNote(updated),
  })
}

export async function togglePinNote(request, response) {
  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid note ID.' })
    return
  }

  const existing = await Note.findOne({
    _id: id,
    userId: request.authUser._id,
    expiresAt: { $gt: new Date() },
  })
  if (!existing) {
    response.status(404).json({ message: 'Note not found.' })
    return
  }

  existing.pinned =
    typeof request.body?.pinned === 'boolean' ? request.body.pinned : !existing.pinned
  await existing.save()

  response.json({
    note: formatNote(existing),
  })
}

export async function deleteNote(request, response) {
  const { id } = request.params
  if (!mongoose.isValidObjectId(id)) {
    response.status(400).json({ message: 'Invalid note ID.' })
    return
  }

  const deleted = await Note.findOneAndDelete({
    _id: id,
    userId: request.authUser._id,
  }).lean()

  if (!deleted) {
    response.status(404).json({ message: 'Note not found.' })
    return
  }

  response.json({
    deletedId: id,
  })
}
