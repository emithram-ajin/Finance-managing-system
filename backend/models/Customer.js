import mongoose from 'mongoose'

// Defines how each Customer document is stored in MongoDB
const customerSchema = new mongoose.Schema(
  {
    // Customer or business name (required)
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    // Phone number or email address for the customer (required)
    contact: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    // Whether the customer is registered for GST or not
    gstStatus: {
      type: String,
      enum: ['Unregistered', 'Registered'],
      default: 'Unregistered',
    },

    // Optional 15-character GSTIN (stored in uppercase)
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 15,
      default: '',
    },

    // Active or inactive customer status
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },

    // Optional billing address
    address: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },

    // Tracks which user created this customer record
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    // Automatically adds createdAt and updatedAt timestamps
    timestamps: true,
  }
)

// Speeds up searching by customer name
customerSchema.index({ name: 1 })

// Reuse existing model if already compiled, otherwise create it
export const Customer =
  mongoose.models.Customer || mongoose.model('Customer', customerSchema)

