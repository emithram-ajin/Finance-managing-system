import mongoose from 'mongoose'

export const PRODUCT_STATUSES = ['active', 'inactive']

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    sku: {
      type: String,
      trim: true,
      default: '',
    },
    hsnCode: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: 'Electronics',
    },
    unit: {
      type: String,
      trim: true,
      default: 'pcs',
    },
    status: {
      type: String,
      enum: PRODUCT_STATUSES,
      default: 'active',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    costPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    stock: {
      type: Number,
      min: 0,
      default: 0,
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

export const Product =
  mongoose.models.Product || mongoose.model('Product', productSchema)
