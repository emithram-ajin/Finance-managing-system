import mongoose from 'mongoose'

export const GST_REGISTRATION_TYPES = [
  'Unregistered',
  'Regular',
  'Composition',
  'SEZ',
]

const companySettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
      immutable: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
      default: 'test pdf',
    },
    legalBusinessName: {
      type: String,
      required: true,
      trim: true,
      default: 'test1',
    },
    stateUt: {
      type: String,
      required: true,
      trim: true,
      default: 'Kerala',
    },
    pinCode: {
      type: String,
      trim: true,
      default: '',
    },
    businessAddress: {
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    businessEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    gstRegistration: {
      type: String,
      enum: GST_REGISTRATION_TYPES,
      default: 'Unregistered',
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    pan: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    invoicePrefix: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      default: 'INV',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
)

export const CompanySettings =
  mongoose.models.CompanySettings ||
  mongoose.model('CompanySettings', companySettingsSchema)
