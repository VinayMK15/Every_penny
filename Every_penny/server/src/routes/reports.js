import express from 'express'
import { authRequired } from '../middleware/auth.js'
import { Transaction } from '../models/Transaction.js'
import { Category } from '../models/Category.js'

const router = express.Router()

// Get summary data (total income, expense, balance)
router.get('/summary', authRequired, async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query
    const q = { user: req.user.id }

    if (startDate || endDate) {
      q.date = {}
      if (startDate) q.date.$gte = new Date(startDate)
      if (endDate) q.date.$lte = new Date(endDate)
    }

    const transactions = await Transaction.find(q)

    // Calculate totals
    let totalIncome = 0
    let totalExpense = 0
    transactions.forEach(tx => {
      if (tx.type === 'Income') {
        totalIncome += tx.amount
      } else {
        totalExpense += tx.amount
      }
    })

    res.json({ totalIncome, totalExpense, balance: totalIncome - totalExpense })
  } catch (e) {
    next(e)
  }
})

// Get category distribution for pie chart (expenses only)
router.get('/pie', authRequired, async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query

    // Use custom date range if provided
    let start, end
    if (startDate) start = new Date(startDate)
    if (endDate) end = new Date(endDate)

    // Always filter for expenses only
    const q = { user: req.user.id, type: 'Expense' }
    if (start) q.date = { ...q.date, $gte: start }
    if (end) q.date = { ...q.date, $lte: end }

    const transactions = await Transaction.find(q).populate('category')

    // Group by category and sum amounts
    const categoryMap = {}
    transactions.forEach(tx => {
      const categoryId = tx.category ? tx.category._id.toString() : 'uncategorized'
      const categoryName = tx.category ? tx.category.name : 'Uncategorized'

      if (!categoryMap[categoryId]) {
        categoryMap[categoryId] = {
          _id: categoryId,
          name: categoryName,
          total: 0,
          count: 0
        }
      }
      categoryMap[categoryId].total += tx.amount
      categoryMap[categoryId].count += 1
    })

    // Sort by total amount descending
    const result = Object.values(categoryMap).sort((a, b) => b.total - a.total)
    res.json(result)
  } catch (e) {
    next(e)
  }
})

// Get income vs expense for a specific month (for bar chart)
router.get('/monthly', authRequired, async (req, res, next) => {
  try {
    const { month } = req.query // Expecting format like "2023-11"

    // If month is provided, use it for date filtering
    let start, end
    if (month) {
      const d = new Date(`${month}-01`)
      start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))
      end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))
    } else {
      // Default to current month
      const now = new Date()
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
      end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
    }

    const transactions = await Transaction.find({
      user: req.user.id,
      date: { $gte: start, $lt: end }
    })

    // Calculate total income and expense for the month
    let totalIncome = 0
    let totalExpense = 0
    transactions.forEach(tx => {
      if (tx.type === 'Income') {
        totalIncome += tx.amount
      } else {
        totalExpense += tx.amount
      }
    })

    // Return data for the specific month
    const result = [{
      month: month || `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}`,
      Income: totalIncome,
      Expense: totalExpense
    }]

    res.json(result)
  } catch (e) {
    next(e)
  }
})

export default router