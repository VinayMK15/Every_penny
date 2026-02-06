import mongoose from 'mongoose'

const categorySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['Income', 'Expense', 'Both'], default: 'Both' },
    icon: { type: String },
    isDefault: { type: Boolean, default: false }
  },
  { timestamps: true }
)

categorySchema.index({ owner: 1, name: 1 }, { unique: true, partialFilterExpression: { owner: { $type: 'objectId' } } })

export const Category = mongoose.model('Category', categorySchema)