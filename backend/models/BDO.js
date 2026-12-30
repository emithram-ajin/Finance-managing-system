import mongoose from 'mongoose'

const bdoSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    bdoCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 32,
      unique: true,
    },
    territory: {
      type: String,
      trim: true,
      maxlength: 100,
    },
  },
  { timestamps: true }
)

export const BDO = mongoose.models.BDO || mongoose.model('BDO', bdoSchema)
