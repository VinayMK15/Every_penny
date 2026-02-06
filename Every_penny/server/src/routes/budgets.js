import express from 'express'
import { body, validationResult } from 'express-validator'
import { authRequired } from '../middleware/auth.js'
import { Budget } from '../models/Budget.js'

const router = express.Router()

router.get('/', authRequired, async (req, res, next) => {
  try {
    const { month, year } = req.query
    let query = { owner: req.user.id }

    if (month) query.month = parseInt(month)
    if (year) query.year = parseInt(year)

    const items = await Budget.find(query).sort({ year: -1, month: -1 })
    res.json(items)
  } catch (e) {
    next(e)
  }
})

// Get budget summary (limits + usage) for a specific month
router.get('/summary', authRequired, async (req, res, next) => {
  try {
    const { month } = req.query // Format: YYYY-MM
    if (!month) return res.status(400).json({ error: 'Month is required' })

    const [yearStr, monthStr] = month.split('-')
    const year = parseInt(yearStr)
    const monthNum = parseInt(monthStr)

    // 1. Get Budget Limits
    const budget = await Budget.findOne({ owner: req.user.id, year, month: monthNum })
    const overallLimit = budget ? budget.overallLimit : 0
    // Use stored category limits
    const categoryLimitsMap = new Map()
    if (budget && budget.perCategory) {
      budget.perCategory.forEach(c => {
        categoryLimitsMap.set(String(c.category), c.limit)
      })
    }

    // 2. Calculate Actual Usage
    // Use UTC to match the consistency of reports.js
    const start = new Date(Date.UTC(year, monthNum - 1, 1))
    const end = new Date(Date.UTC(year, monthNum, 0, 23, 59, 59, 999))

    const { Transaction } = await import('../models/Transaction.js')



    // Let's use standard find() to avoid ObjectId casting issues in aggregation without importing mongoose
    const transactions = await Transaction.find({
      user: req.user.id,
      type: 'Expense',
      date: { $gte: start, $lte: end }
    })

    const totalExpense = transactions.reduce((sum, t) => sum + t.amount, 0)

    // Calculate per-category usage
    const categoryUsage = {}
    transactions.forEach(t => {
      if (t.category) {
        const catId = String(t.category)
        categoryUsage[catId] = (categoryUsage[catId] || 0) + t.amount
      }
    })

    // Construct per-category result
    const perCategory = []
    // Add all categories that have limits
    categoryLimitsMap.forEach((limit, catId) => {
      perCategory.push({
        category: catId,
        limit: limit,
        spent: categoryUsage[catId] || 0,
        remaining: limit - (categoryUsage[catId] || 0)
      })
    })
    // Add categories that have spending but no limit (optional, but good for "unbudgeted" tracking)
    Object.keys(categoryUsage).forEach(catId => {
      if (!categoryLimitsMap.has(catId)) {
        perCategory.push({
          category: catId,
          limit: 0,
          spent: categoryUsage[catId],
          remaining: 0 - categoryUsage[catId]
        })
      }
    })

    res.json({
      overallLimit,
      totalExpense,
      perCategory
    })

  } catch (e) {
    next(e)
  }
})


// Handle both :month/:year format and :monthYear format (e.g., 2023-11)
router.get('/:monthYearOrMonth/:year?', authRequired, async (req, res, next) => {
  try {
    let month, year

    // If only one parameter is provided, it's in YYYY-MM format
    if (!req.params.year) {
      const [yearStr, monthStr] = req.params.monthYearOrMonth.split('-')
      year = parseInt(yearStr)
      month = parseInt(monthStr)
    } else {
      // If two parameters are provided, they are month and year
      month = parseInt(req.params.monthYearOrMonth)
      year = parseInt(req.params.year)
    }

    const budget = await Budget.findOne({ owner: req.user.id, month, year })

    // Calculate Usage Logic (duplicated from summary but formatted for this struct)
    const start = new Date(Date.UTC(year, month - 1, 1))
    const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999))
    const { Transaction } = await import('../models/Transaction.js')

    const transactions = await Transaction.find({
      user: req.user.id,
      type: 'Expense',
      date: { $gte: start, $lte: end }
    })

    const overallUsage = transactions.reduce((sum, t) => sum + t.amount, 0)

    // Calculate per-category usage
    const categoryUsageMap = {}
    transactions.forEach(t => {
      if (t.category) {
        categoryUsageMap[String(t.category)] = (categoryUsageMap[String(t.category)] || 0) + t.amount
      }
    })

    if (!budget) {
      // Return empty structure with stats if budget doesn't exist yet but user has spending
      return res.json({
        overallLimit: 0,
        overallUsage,
        perCategory: Object.keys(categoryUsageMap).map(catId => ({
          category: catId,
          limit: 0,
          usage: categoryUsageMap[catId]
        }))
      })
    }

    const response = budget.toObject()
    response.overallUsage = overallUsage
    if (response.perCategory) {
      response.perCategory = response.perCategory.map(c => ({
        ...c,
        usage: categoryUsageMap[String(c.category)] || 0
      }))
    }

    res.json(response)
  } catch (e) {
    next(e)
  }
})

router.put(
  '/:monthYearOrMonth/:year?',
  authRequired,
  [
    body('overallLimit').optional().isFloat({ min: 0 }),
    body('perCategory').optional().isArray()
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

      let month, year

      // If only one parameter is provided, it's in YYYY-MM format
      if (!req.params.year) {
        const [yearStr, monthStr] = req.params.monthYearOrMonth.split('-')
        year = parseInt(yearStr)
        month = parseInt(monthStr)
      } else {
        // If two parameters are provided, they are month and year
        month = parseInt(req.params.monthYearOrMonth)
        year = parseInt(req.params.year)
      }

      const update = (({ overallLimit, perCategory }) => ({ overallLimit, perCategory }))(req.body)

      // Validation: Ensure category budget sum does not exceed overall budget
      if (update.overallLimit !== undefined && update.perCategory) {
        const totalCategoryBudget = update.perCategory.reduce((sum, cat) => sum + (cat.limit || 0), 0)
        if (totalCategoryBudget > update.overallLimit) {
          return res.status(400).json({
            error: `Sum of category budgets (${totalCategoryBudget}) cannot exceed overall monthly budget (${update.overallLimit})`
          })
        }
      }

      const item = await Budget.findOneAndUpdate(
        { owner: req.user.id, month, year },
        { owner: req.user.id, month, year, ...update },
        { new: true, upsert: true }
      )
      res.json(item)
    } catch (e) {
      next(e)
    }
  }
)

export default router