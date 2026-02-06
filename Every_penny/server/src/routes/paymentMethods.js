import express from 'express'
import { body, validationResult } from 'express-validator'
import { authRequired } from '../middleware/auth.js'
import { PaymentMethod } from '../models/PaymentMethod.js'

const router = express.Router()

router.get('/', authRequired, async (req, res, next) => {
  try {
    const items = await PaymentMethod.find({ $or: [{ owner: req.user.id }, { isDefault: true }] }).sort({ name: 1 })
    res.json(items)
  } catch (e) {
    next(e)
  }
})

router.post('/', authRequired, [body('name').isLength({ min: 1 })], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })
    const { name } = req.body
    const pm = await PaymentMethod.create({ owner: req.user.id, name })
    res.status(201).json(pm)
  } catch (e) {
    next(e)
  }
})

router.put('/:id', authRequired, [body('name').optional().isLength({ min: 1 })], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })
    const update = (({ name }) => ({ name }))(req.body)
    const pm = await PaymentMethod.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, update, { new: true })
    if (!pm) return res.status(404).json({ error: 'Not found' })
    res.json(pm)
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', authRequired, async (req, res, next) => {
  try {
    const pm = await PaymentMethod.findOneAndDelete({ _id: req.params.id, owner: req.user.id })
    if (!pm) return res.status(404).json({ error: 'Not found' })
    res.json({ ok: true })
  } catch (e) {
    next(e)
  }
})

export default router