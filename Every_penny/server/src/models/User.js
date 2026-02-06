import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
    dateOfBirth: { type: Date },
    gender: { type: String },
    phone: { type: String },
    address: { type: String },
    country: { type: String },
    currency: { type: String, default: 'USD' },
    avatarUrl: { type: String },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    initialBalance: { type: Number, default: 0 },
    hasSetInitialBalance: { type: Boolean, default: false } // Track if user has set their initial balance
  },
  { timestamps: true }
)

export const User = mongoose.model('User', userSchema)