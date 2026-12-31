import mongoose from 'mongoose'
import { PAYMENT_METHODS } from './Income.js'

const expenseRefundSchema = new mongoose.Schema(
  {
    customer: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    refundAmount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    transactionDate: {
      type: Date,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    payingBankAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
      default: null,
    },
    refundReason: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 1000,
    },
    paymentReference: {
      type: String,
      trim: true,
      maxlength: 120,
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

expenseRefundSchema.index({ transactionDate: -1 })

export const ExpenseRefund =
  mongoose.models.ExpenseRefund ||
  mongoose.model('ExpenseRefund', expenseRefundSchema)
