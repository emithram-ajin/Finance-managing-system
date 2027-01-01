import mongoose from 'mongoose'

export const SERVICE_STATUSES = ['active', 'inactive']

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      trim: true,
      default: '',
    },
    sacCode: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: 'Consulting',
    },
    unit: {
      type: String,
      trim: true,
      default: 'per hour',
    },
    status: {
      type: String,
      enum: SERVICE_STATUSES,
      default: 'active',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    taxRate: {
      type: String,
      trim: true,
      default: '18',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
)

export const Service =
  mongoose.models.Service || mongoose.model('Service', serviceSchema)
