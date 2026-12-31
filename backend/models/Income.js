import mongoose from 'mongoose'

export const PAYMENT_METHODS = [
  'cash',
  'upi',
  'bank_transfer',
  'card',
  'cheque',
]

const incomeSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    transactionDate: {
      type: Date,
      required: true,
    },
    categoryGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CategoryGroup',
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    subcategory: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    receivingBankAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      default: null,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    paymentReference: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    productOrService: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    bdo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BDO',
      default: null,
    },
    document: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
)

incomeSchema.index({ transactionDate: -1 })

export const Income =
  mongoose.models.Income || mongoose.model('Income', incomeSchema)
