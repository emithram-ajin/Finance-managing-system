import mongoose from 'mongoose'

const noteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 160,
      default: 'Untitled note',
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    pinned: {
      type: Boolean,
      default: false,
      index: true,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
  }
)

noteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })
noteSchema.index({ userId: 1, pinned: -1, createdAt: -1 })

export const Note = mongoose.model('Note', noteSchema)
