import express from 'express'
import { authRequired } from '../middleware/auth.js'
import { Transaction } from '../models/Transaction.js'
import { Budget } from '../models/Budget.js'
import { Category } from '../models/Category.js'
import mongoose from 'mongoose'

const router = express.Router()

// Get dashboard summary data with comparison
router.get('/summary', authRequired, async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query

    // 1. Determine Current Date Range
    let start, end
    if (startDate && endDate) {
      start = new Date(startDate)
      end = new Date(endDate)
    } else {
      // Default to current month if no dates provided
      const now = new Date()
      start = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1))
      end = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999))
    }

    // 2. Determine Previous Date Range (for comparison)
    const duration = end.getTime() - start.getTime()
    const prevEnd = new Date(start.getTime() - 1)
    const prevStart = new Date(prevEnd.getTime() - duration)

    // 3. Helper to calculate stats for a range
    const getStats = async (s, e) => {
      const transactions = await Transaction.find({
        user: req.user.id,
        date: { $gte: s, $lte: e }
      })

      let income = 0
      let expense = 0
      transactions.forEach(tx => {
        if (tx.type === 'Income') income += tx.amount
        else expense += tx.amount
      })
      return { income, expense, balance: income - expense }
    }

    // 4. Run queries in parallel
    const [current, previous, globalStats, user] = await Promise.all([
      getStats(start, end),
      getStats(prevStart, prevEnd),
      Transaction.aggregate([
        { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
        {
          $group: {
            _id: null,
            totalIncome: { $sum: { $cond: [{ $eq: ["$type", "Income"] }, "$amount", 0] } },
            totalExpense: { $sum: { $cond: [{ $eq: ["$type", "Expense"] }, "$amount", 0] } }
          }
        }
      ]),
      import('../models/User.js').then(m => m.User.findById(req.user.id).select('initialBalance'))
    ])

    // 5. Calculate Global Balance
    const initialBalance = user ? (user.initialBalance || 0) : 0
    const allTimeIncome = globalStats[0] ? globalStats[0].totalIncome : 0
    const allTimeExpense = globalStats[0] ? globalStats[0].totalExpense : 0
    const globalBalance = initialBalance + allTimeIncome - allTimeExpense

    // 6. Calculate Comparison Percentages
    const calcPct = (curr, prev) => {
      if (prev === 0) return curr === 0 ? 0 : 100 // If prev is 0 and curr > 0, treating as 100% increase
      return ((curr - prev) / prev) * 100
    }

    res.json({
      totalIncome: current.income,
      totalExpense: current.expense,
      balance: globalBalance,
      allTimeIncome,  // Added for balance breakdown
      allTimeExpense, // Added for balance breakdown
      initialBalance, // Added for balance breakdown
      comparison: {
        incomePct: calcPct(current.income, previous.income),
        expensePct: calcPct(current.expense, previous.expense),
        balancePct: calcPct(current.balance, previous.balance)
      }
    })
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
          total: 0
        }
      }
      categoryMap[categoryId].total += tx.amount
    })

    // Convert to array, sort by total amount (descending), and take top 3
    const result = Object.values(categoryMap)
      .sort((a, b) => b.total - a.total)
      .slice(0, 3)

    res.json(result)
  } catch (e) {
    next(e)
  }
})

// Get recent transactions
router.get('/recent', authRequired, async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query

    // Use custom date range if provided
    let start, end
    if (startDate) start = new Date(startDate)
    if (endDate) end = new Date(endDate)

    // Build query
    const query = { user: req.user.id }
    if (start || end) {
      query.date = {}
      if (start) query.date.$gte = start
      if (end) query.date.$lte = end
    }

    const transactions = await Transaction.find(query)
      .sort({ date: -1, createdAt: -1 })
      .limit(5)
      .populate('category')

    res.json(transactions)
  } catch (e) {
    next(e)
  }
})

// Get daily spending trends (Income and Expense)
router.get('/trends', authRequired, async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query

    // Default to last 30 days if no range provided
    const end = endDate ? new Date(endDate) : new Date()
    const start = startDate ? new Date(startDate) : new Date(new Date().setDate(end.getDate() - 30))

    // Ensure start/end are valid dates
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: 'Invalid date format' })
    }

    // Set times to start/end of day
    start.setHours(0, 0, 0, 0)
    end.setHours(23, 59, 59, 999)

    const transactions = await Transaction.find({
      user: req.user.id,
      date: { $gte: start, $lte: end }
    }).sort({ date: 1 })

    // Create a map of daily totals
    const dailyMap = {}

    // Initialize all days in range with 0
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0]
      dailyMap[dateStr] = { income: 0, expense: 0 }
    }

    // Fill with actual data
    transactions.forEach(tx => {
      const dateStr = tx.date.toISOString().split('T')[0]
      if (dailyMap[dateStr]) {
        if (tx.type === 'Income') {
          dailyMap[dateStr].income += tx.amount
        } else {
          dailyMap[dateStr].expense += tx.amount
        }
      }
    })

    // Convert to array
    const result = Object.entries(dailyMap).map(([date, data]) => ({
      date,
      income: data.income,
      expense: data.expense,
      savings: data.income - data.expense
    }))

    res.json(result)
  } catch (e) {
    next(e)
  }
})


export default router