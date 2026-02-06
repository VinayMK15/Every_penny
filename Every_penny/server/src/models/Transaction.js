import mongoose from 'mongoose'

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: Date, required: true, index: true },
    type: { type: String, enum: ['Income', 'Expense'], required: true, index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    paymentMethod: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentMethod' },
    note: { type: String, required: true, trim: true }
  },
  { timestamps: true }
)

transactionSchema.index({ user: 1, date: -1 })
transactionSchema.index({ user: 1, type: 1, date: -1 })

export const Transaction = mongoose.model('Transaction', transactionSchema)