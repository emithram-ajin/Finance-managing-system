import mongoose from 'mongoose'

export const PAYROLL_TYPES = ['Salary payment', 'Advance payment']
export const PAYROLL_PAYMENT_METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Cheque']

const payrollEntrySchema = new mongoose.Schema(
  {
    paidOn: {
      type: String,
      required: true,
      trim: true,
    },
    employee: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: PAYROLL_TYPES,
      required: true,
    },
    salaryMonth: {
      type: String,
      trim: true,
      default: '—',
    },
    paymentMethod: {
      type: String,
      enum: PAYROLL_PAYMENT_METHODS,
      required: true,
    },
    referenceNote: {
      type: String,
      trim: true,
      default: '',
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
)

export const PayrollEntry =
  mongoose.models.PayrollEntry ||
  mongoose.model('PayrollEntry', payrollEntrySchema)
