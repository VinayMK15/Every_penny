import express from 'express'
import { body, validationResult } from 'express-validator'
import { authRequired } from '../middleware/auth.js'
import { RecurringTemplate } from '../models/RecurringTemplate.js'
import { runOnce } from '../jobs/recurring.js'

const router = express.Router()

const validators = [
  body('name').isLength({ min: 1 }).withMessage('Name is required'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
  body('frequencyValue').isInt({ min: 1 }).withMessage('Frequency value must be at least 1'),
  body('frequencyUnit').isIn(['day', 'week', 'month', 'year']).withMessage('Invalid frequency unit'),
  body('startDate').isISO8601().withMessage('Invalid start date'),
  body('endDate').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('Invalid end date'),
  body('endAfterTimes').optional({ nullable: true, checkFalsy: true }).isInt({ min: 1 }).withMessage('End after times must be at least 1')
]

router.get('/', authRequired, async (req, res, next) => {
  try {
    const items = await RecurringTemplate.find({ owner: req.user.id, isActive: true }).sort({ createdAt: -1 })
    res.json(items)
  } catch (e) {
    next(e)
  }
})

router.post('/', authRequired, validators, async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      const errorMsg = errors.array()[0]?.msg || 'Validation error'
      return res.status(400).json({ error: errorMsg })
    }

    let { name, amount, frequencyValue, frequencyUnit, startDate, endDate, endAfterTimes } = req.body
    if (!frequencyValue && req.body.interval) frequencyValue = req.body.interval
    if (!frequencyUnit && req.body.frequency) frequencyUnit = req.body.frequency
    const item = await RecurringTemplate.create({
      owner: req.user.id,
      name,
      amount,
      frequencyValue,
      frequencyUnit,
      startDate,
      endDate: endDate || null,
      endAfterTimes: endAfterTimes || null,
      isActive: true
    })
    res.status(201).json(item)
  } catch (e) {
    next(e)
  }
})

router.put('/:id', authRequired, validators, async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      const errorMsg = errors.array()[0]?.msg || 'Validation error'
      return res.status(400).json({ error: errorMsg })
    }

    const updateRaw = (({ name, amount, frequencyValue, frequencyUnit, startDate, endDate, endAfterTimes, isActive }) =>
      ({ name, amount, frequencyValue, frequencyUnit, startDate, endDate, endAfterTimes, isActive }))(req.body)
    if (!updateRaw.frequencyValue && req.body.interval) updateRaw.frequencyValue = req.body.interval
    if (!updateRaw.frequencyUnit && req.body.frequency) updateRaw.frequencyUnit = req.body.frequency
    const update = updateRaw

    const item = await RecurringTemplate.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      update,
      { new: true }
    )

    if (!item) return res.status(404).json({ error: 'Not found' })
    res.json(item)
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', authRequired, async (req, res, next) => {
  try {
    // Mark as inactive instead of deleting
    const item = await RecurringTemplate.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      { isActive: false },
      { new: true }
    )

    if (!item) return res.status(404).json({ error: 'Not found' })
    res.json({ ok: true })
  } catch (e) {
    next(e)
  }
})

router.post('/run', authRequired, async (req, res, next) => {
  try {
    await runOnce()
    res.json({ ok: true })
  } catch (e) {
    next(e)
  }
})

// Get upcoming recurring expenses
router.get('/upcoming', authRequired, async (req, res, next) => {
  try {
    const templates = await RecurringTemplate.find({
      owner: req.user.id,
      isActive: true,
      // Only get templates that haven't ended
      $or: [
        { endDate: null },
        { endDate: { $gt: new Date() } }
      ]
    })

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Calculate next due date for each template
    const upcoming = templates.map(t => {
      const start = new Date(t.startDate)

      // Calculate next occurrence
      // This is a simplified logic. For production, we'd need more robust Recurrence Rule logic.
      // But for this project, we just find the next date after today based on interval.

      let nextDate = new Date(start)
      const interval = t.frequencyValue || 1
      const unit = t.frequencyUnit || 'month'

      while (nextDate < today) {
        switch (unit) {
          case 'day': nextDate.setDate(nextDate.getDate() + interval); break;
          case 'week': nextDate.setDate(nextDate.getDate() + (interval * 7)); break;
          case 'month': nextDate.setMonth(nextDate.getMonth() + interval); break;
          case 'year': nextDate.setFullYear(nextDate.getFullYear() + interval); break;
        }
      }

      // Calculate days remaining
      const diffTime = nextDate - today
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      return {
        _id: t._id,
        name: t.name,
        amount: t.amount,
        nextDate: nextDate.toISOString(),
        daysRemaining: diffDays
      }
    })

    // Filter out items that are too far in future (e.g., > 30 days) if desired, 
    // or just sort and take top 5.

    upcoming.sort((a, b) => a.daysRemaining - b.daysRemaining)

    // Return all upcoming to ensure accurate calculations on frontend
    res.json(upcoming)
  } catch (e) {
    next(e)
  }
})


export default router