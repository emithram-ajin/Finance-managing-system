import mongoose from 'mongoose'

export const INVOICE_STATUSES = ['draft', 'sent', 'paid', 'overdue']

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    issueDate: {
      type: Date,
      required: true,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      default: 'draft',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
)

invoiceSchema.index({ invoiceNumber: 1 })
invoiceSchema.index({ customerName: 1, updatedAt: -1 })

export const Invoice =
  mongoose.models.Invoice || mongoose.model('Invoice', invoiceSchema)

export default Invoice
