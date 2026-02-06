import mongoose from 'mongoose'

const paymentMethodSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true },
    isDefault: { type: Boolean, default: false }
  },
  { timestamps: true }
)

paymentMethodSchema.index({ owner: 1, name: 1 }, { unique: true, partialFilterExpression: { owner: { $type: 'objectId' } } })

export const PaymentMethod = mongoose.model('PaymentMethod', paymentMethodSchema)