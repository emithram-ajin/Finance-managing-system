import mongoose from 'mongoose'

const dailyCloseoutSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      unique: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    status: {
      type: String,
      enum: ['open', 'closed'],
      default: 'closed',
      required: true,
    },
    openingBalance: { type: Number, default: 0 },
    incomeTotal: { type: Number, default: 0 },
    expenseTotal: { type: Number, default: 0 },
    refundTotal: { type: Number, default: 0 },
    difference: { type: Number, default: 0 },
    closingBalance: { type: Number, default: 0 },
    cashClosingBalance: { type: Number, default: 0 },
    bankClosingBalance: { type: Number, default: 0 },
    entryCount: { type: Number, default: 0 },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    closedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    closedByName: { type: String, trim: true, default: '' },
    closedAt: { type: Date, default: null },
    reopenedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reopenedByName: { type: String, trim: true, default: '' },
    reopenedAt: { type: Date, default: null },
    reopenReason: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
)

export const DailyCloseout =
  mongoose.models.DailyCloseout ||
  mongoose.model('DailyCloseout', dailyCloseoutSchema)

export async function isDateClosed(dateKey) {
  if (!dateKey || mongoose.connection.readyState !== 1) return false
  const found = await DailyCloseout.exists({ date: dateKey, status: 'closed' })
  return Boolean(found)
}
