import dotenv from 'dotenv'
dotenv.config()

import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import { connectDB } from './utils/db.js'
import { ensureDefaults } from './utils/seedDefaults.js'
import authRoutes from './routes/auth.js'
import transactionRoutes from './routes/transactions.js'
import categoryRoutes from './routes/categories.js'
import paymentMethodRoutes from './routes/paymentMethods.js'
import budgetRoutes from './routes/budgets.js'
import recurringRoutes from './routes/recurring.js'
import reportRoutes from './routes/reports.js'
import exportRoutes from './routes/export.js'
import dashboardRoutes from './routes/dashboard.js'
import { startRecurringWorker } from './jobs/recurring.js'

const app = express()

app.use(cors())
app.use(helmet())
app.use(express.json({ limit: '1mb' }))
app.use(morgan('dev'))

app.get('/api/health', (req, res) => {
  res.json({ ok: true, name: 'Expense Tracker API' })
})

app.use('/api/auth', authRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/payment-methods', paymentMethodRoutes)
app.use('/api/budgets', budgetRoutes)
app.use('/api/recurring', recurringRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/export', exportRoutes)
app.use('/api/dashboard', dashboardRoutes)

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err)
  const status = err.status || 500
  res.status(status).json({ error: err.message || 'Server error' })
})

const PORT = process.env.PORT || 5000

if (process.env.NODE_ENV !== 'test') {
  ; (async () => {
    await connectDB()
    await ensureDefaults()
    app.listen(PORT, () => {
      console.log(`API running on port ${PORT}`)
    })
    startRecurringWorker()
  })()
}

export default app