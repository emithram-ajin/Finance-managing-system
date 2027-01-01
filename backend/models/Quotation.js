import mongoose from 'mongoose'

export const QUOTATION_STATUSES = ['draft', 'sent', 'accepted', 'expired']

const quotationLineItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    isProposedProduct: {
      type: Boolean,
      default: false,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    hsnCode: {
      type: String,
      trim: true,
      default: '',
    },
    unit: {
      type: String,
      trim: true,
      default: 'pcs',
    },
    qty: {
      type: Number,
      required: true,
      min: 0.01,
    },
    rate: {
      type: Number,
      required: true,
      min: 0,
    },
    taxRate: {
      type: Number,
      min: 0,
      default: 0,
    },
    taxAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    lineTotal: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { _id: false }
)

const quotationSchema = new mongoose.Schema(
  {
    quotationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    mode: {
      type: String,
      enum: ['standard', 'detailed'],
      default: 'standard',
    },
    proposalTitle: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    // Store customer details as a snapshot so printed quotations stay accurate even if the customer is edited later
    customerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    customerContact: {
      type: String,
      trim: true,
      default: '',
    },
    customerGstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    customerAddress: {
      type: String,
      trim: true,
      default: '',
    },
    lineItems: {
      type: [quotationLineItemSchema],
      default: [],
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    taxTotal: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    validUntil: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    status: {
      type: String,
      enum: QUOTATION_STATUSES,
      default: 'draft',
      index: true,
    },
    preparedBy: {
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

quotationSchema.index({ createdAt: -1 })

export const Quotation =
  mongoose.models.Quotation || mongoose.model('Quotation', quotationSchema)
