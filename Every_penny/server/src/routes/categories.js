import express from 'express'
import { body, validationResult } from 'express-validator'
import { authRequired } from '../middleware/auth.js'
import { Category } from '../models/Category.js'

const router = express.Router()

router.get('/', authRequired, async (req, res, next) => {
  try {
    const items = await Category.find({ $or: [{ owner: req.user.id }, { isDefault: true }] }).sort({ name: 1 })
    res.json(items)
  } catch (e) {
    next(e)
  }
})

router.post('/', authRequired, [
  body('name').isLength({ min: 1 }).withMessage('Category name is required'),
  body('type').isIn(['Income', 'Expense', 'Both']).withMessage('Invalid category type')
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      const errorMsg = errors.array()[0]?.msg || 'Validation error'
      return res.status(400).json({ error: errorMsg })
    }
    const { name, type, icon } = req.body
    const cat = await Category.create({ owner: req.user.id, name, type: type || 'Both', icon })
    res.status(201).json(cat)
  } catch (e) {
    next(e)
  }
})

router.put('/:id', authRequired, [
  body('name').optional().isLength({ min: 1 }).withMessage('Category name cannot be empty'),
  body('type').optional().isIn(['Income', 'Expense', 'Both']).withMessage('Invalid category type')
], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      const errorMsg = errors.array()[0]?.msg || 'Validation error'
      return res.status(400).json({ error: errorMsg })
    }
    
    // Check if this is a default category
    const existingCategory = await Category.findById(req.params.id)
    if (existingCategory.isDefault) {
      return res.status(400).json({ error: 'Cannot modify default categories' })
    }
    
    const update = (({ name, type, icon }) => ({ name, type, icon }))(req.body)
    const cat = await Category.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, update, { new: true })
    if (!cat) return res.status(404).json({ error: 'Not found' })
    res.json(cat)
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', authRequired, async (req, res, next) => {
  try {
    // Check if this is a default category
    const existingCategory = await Category.findById(req.params.id)
    if (existingCategory.isDefault) {
      return res.status(400).json({ error: 'Cannot delete default categories' })
    }
    
    const cat = await Category.findOneAndDelete({ _id: req.params.id, owner: req.user.id })
    if (!cat) return res.status(404).json({ error: 'Not found' })
    res.json({ ok: true })
  } catch (e) {
    next(e)
  }
})

export default router