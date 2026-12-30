import mongoose from 'mongoose'

export const CATEGORY_KINDS = ['income', 'expenses']

const categoryItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    subcategories: {
      type: [String],
      default: [],
    },
  },
  { _id: true }
)

const categoryGroupSchema = new mongoose.Schema(
  {
    kind: {
      type: String,
      enum: CATEGORY_KINDS,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    isUngrouped: {
      type: Boolean,
      default: false,
    },
    categories: {
      type: [categoryItemSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
)

export const CategoryGroup =
  mongoose.models.CategoryGroup ||
  mongoose.model('CategoryGroup', categoryGroupSchema)
