import express from 'express'
import { body, validationResult } from 'express-validator'
import multer from 'multer'
import { authRequired } from '../middleware/auth.js'
import { Transaction } from '../models/Transaction.js'
import { Category } from '../models/Category.js'
import { checkBudgetAlerts } from '../utils/budget.js'

const router = express.Router()
const upload = multer({ storage: multer.memoryStorage() })

const createValidators = [
  body('note').isLength({ min: 1 }).withMessage('Transaction name is required'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
  body('date').isISO8601().withMessage('Invalid date format').custom((value) => {
    const transactionDate = new Date(value)
    const today = new Date()
    today.setHours(23, 59, 59, 999)
    if (transactionDate > today) {
      throw new Error('Cannot create transactions for future dates')
    }
    return true
  }),
  body('type').isIn(['Income', 'Expense']).withMessage('Type must be Income or Expense')
]

router.post('/', authRequired, createValidators, async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      const errorMsg = errors.array()[0]?.msg || 'Validation error'
      return res.status(400).json({ error: errorMsg })
    }
    const { amount, date, type, category, paymentMethod, note } = req.body
    const tx = await Transaction.create({ user: req.user.id, amount, date, type, category, paymentMethod, note })
    const alerts = await checkBudgetAlerts(req.user.id, new Date(date), category)
    res.status(201).json({ transaction: tx, alerts })
  } catch (e) {
    next(e)
  }
})

router.get('/', authRequired, async (req, res, next) => {
  try {
    const { category, paymentMethod, type, startDate, endDate, search, sortBy = 'date', order = 'desc', page = 1, limit = 20 } = req.query
    const q = { user: req.user.id }
    if (category) q.category = category
    if (paymentMethod) q.paymentMethod = paymentMethod
    if (type) q.type = type
    if (startDate || endDate) {
      q.date = {}
      if (startDate) q.date.$gte = new Date(startDate)
      if (endDate) q.date.$lte = new Date(endDate)
    }
    if (search) q.note = { $regex: search, $options: 'i' }

    // Validate sortBy field to prevent injection
    const allowedSortFields = ['date', 'amount', 'type']
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'date'

    let sort = {}
    if (sortBy === 'category') {
      // For category sorting, we need to sort by the populated category name
      sort = { 'category.name': order === 'asc' ? 1 : -1 }
    } else {
      sort = { [sortField]: order === 'asc' ? 1 : -1 }
    }
    const skip = (Number(page) - 1) * Number(limit)
    const [items, total] = await Promise.all([
      Transaction.find(q).sort(sort).skip(skip).limit(Number(limit)).populate('category').populate('paymentMethod'),
      Transaction.countDocuments(q)
    ])
    res.json({ items, total, page: Number(page), limit: Number(limit) })
  } catch (e) {
    next(e)
  }
})



// Import transactions from Excel
router.post('/import', authRequired, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' })

    const ExcelJS = await import('exceljs')
    const Workbook = ExcelJS.default?.Workbook || ExcelJS.Workbook
    const workbook = new Workbook()
    await workbook.xlsx.load(req.file.buffer)

    const worksheet = workbook.getWorksheet(1)
    if (!worksheet) return res.status(400).json({ error: 'Invalid Excel file' })

    const transactions = []
    const categories = await Category.find({})
    const categoryMap = new Map(categories.map(c => [c.name.toLowerCase(), c._id]))

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return // Skip header

      // Columns: Date(1), Category(2), Description(3), Type(4), Amount(5)
      const dateVal = row.getCell(1).value
      const catVal = row.getCell(2).value
      const noteVal = row.getCell(3).value
      const typeVal = row.getCell(4).value
      const amountVal = row.getCell(5).value

      if (!dateVal || !amountVal) return

      let categoryId = null
      if (catVal) {
        const normalized = String(catVal).trim().toLowerCase()
        categoryId = categoryMap.get(normalized)
      }

      // Default to Expense or read Type
      const type = String(typeVal || 'Expense').toLowerCase() === 'income' ? 'Income' : 'Expense'

      transactions.push({
        user: req.user.id,
        date: new Date(dateVal),
        category: categoryId,
        note: String(noteVal || 'Imported'),
        type,
        amount: Number(amountVal)
      })
    })

    if (transactions.length > 0) {
      await Transaction.insertMany(transactions)
    }

    res.json({ count: transactions.length })
  } catch (e) {
    next(e)
  }
})

router.get('/:id', authRequired, async (req, res, next) => {
  try {
    const tx = await Transaction.findOne({ _id: req.params.id, user: req.user.id }).populate('category').populate('paymentMethod')
    if (!tx) return res.status(404).json({ error: 'Not found' })
    res.json(tx)
  } catch (e) {
    next(e)
  }
})

router.put('/:id', authRequired, createValidators, async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      const errorMsg = errors.array()[0]?.msg || 'Validation error'
      return res.status(400).json({ error: errorMsg })
    }
    const update = (({ amount, date, type, category, paymentMethod, note }) => ({ amount, date, type, category, paymentMethod, note }))(req.body)
    const tx = await Transaction.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, update, { new: true }).populate('category').populate('paymentMethod')
    if (!tx) return res.status(404).json({ error: 'Not found' })
    const alerts = await checkBudgetAlerts(req.user.id, new Date(tx.date), tx.category)
    res.json({ transaction: tx, alerts })
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', authRequired, async (req, res, next) => {
  try {
    const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user.id })
    if (!tx) return res.status(404).json({ error: 'Not found' })
    res.json({ ok: true })
  } catch (e) {
    next(e)
  }
})


export default router