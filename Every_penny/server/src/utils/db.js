import mongoose from 'mongoose'

export async function connectDB() {
  let uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/expense_tracker'
  if (!process.env.MONGO_URI) {
    console.warn('MONGO_URI not set, using default local mongodb://127.0.0.1:27017/expense_tracker')
  }
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri, { autoIndex: true })
  console.log('MongoDB connected')
}