import mongoose from 'mongoose'

const recurringSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
    name: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0.01 },
    frequencyValue: { type: Number, required: true, min: 1 },
    frequencyUnit: { type: String, enum: ['day', 'week', 'month', 'year'], required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    endAfterTimes: { type: Number, min: 1 },
    nextOccurrence: { type: Date, index: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
)

export const RecurringTemplate = mongoose.model('RecurringTemplate', recurringSchema)