import mongoose from 'mongoose'

const perCategorySchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    limit: { type: Number, required: true, min: 0 }
  },
  { _id: false }
)

const budgetSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
    month: { type: Number, required: true, min: 1, max: 12, index: true },
    year: { type: Number, required: true, index: true },
    overallLimit: { type: Number, default: 0 },
    perCategory: [perCategorySchema]
  },
  { timestamps: true }
)

budgetSchema.index({ owner: 1, month: 1, year: 1 }, { unique: true })

export const Budget = mongoose.model('Budget', budgetSchema)