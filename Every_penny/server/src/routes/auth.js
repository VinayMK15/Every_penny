import express from 'express'
import { body, validationResult } from 'express-validator'
import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'
import { signToken, authRequired } from '../middleware/auth.js'

const router = express.Router()

router.post(
  '/register',
  [body('email').isEmail(), body('password').isLength({ min: 6 }), body('name').isLength({ min: 1 })],
  async (req, res, next) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })
      const { email, password, name, currency, initialBalance } = req.body
      const existing = await User.findOne({ email })
      if (existing) return res.status(400).json({ error: 'Email already registered' })
      const hash = await bcrypt.hash(password, 10)
      const user = await User.create({ 
        email, 
        passwordHash: hash, 
        name, 
        currency: currency || 'USD',
        initialBalance: initialBalance || 0,
        hasSetInitialBalance: initialBalance !== undefined && initialBalance !== null && initialBalance !== 0 // Set to true only if a non-zero initialBalance was explicitly provided
      })
      const token = signToken(user.id)
      res.json({ token, user: { 
        id: user.id, 
        email: user.email, 
        name: user.name, 
        currency: user.currency, 
        theme: user.theme,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        phone: user.phone,
        address: user.address,
        country: user.country,
        avatarUrl: user.avatarUrl,
        initialBalance: user.initialBalance,
        hasSetInitialBalance: user.hasSetInitialBalance
      } })
    } catch (e) {
      next(e)
    }
  }
)

router.post('/login', [body('email').isEmail(), body('password').isLength({ min: 6 })], async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })
    const { email, password } = req.body
    const user = await User.findOne({ email })
    if (!user) return res.status(400).json({ error: 'Invalid credentials' })
    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) return res.status(400).json({ error: 'Invalid credentials' })
    const token = signToken(user.id)
    res.json({ token, user: { 
      id: user.id, 
      email: user.email, 
      name: user.name, 
      currency: user.currency, 
      theme: user.theme,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      phone: user.phone,
      address: user.address,
      country: user.country,
      avatarUrl: user.avatarUrl,
      initialBalance: user.initialBalance,
      hasSetInitialBalance: user.hasSetInitialBalance
    } })
  } catch (e) {
    next(e)
  }
})

router.get('/me', authRequired, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
    res.json({ 
      id: user.id, 
      email: user.email, 
      name: user.name, 
      currency: user.currency, 
      theme: user.theme,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      phone: user.phone,
      address: user.address,
      country: user.country,
      avatarUrl: user.avatarUrl,
      initialBalance: user.initialBalance,
      hasSetInitialBalance: user.hasSetInitialBalance
    })
  } catch (e) {
    next(e)
  }
})

router.put('/profile', authRequired, async (req, res, next) => {
  try {
    const { name, dateOfBirth, gender, phone, address, country, currency, initialBalance } = req.body
    const user = await User.findById(req.user.id)
    if (name !== undefined) user.name = name
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth
    if (gender !== undefined) user.gender = gender
    if (phone !== undefined) user.phone = phone
    if (address !== undefined) user.address = address
    if (country !== undefined) user.country = country
    if (currency !== undefined) user.currency = currency
    // Handle initial balance update - only allow if not already set
    if (initialBalance !== undefined && !user.hasSetInitialBalance) {
      user.initialBalance = initialBalance
      user.hasSetInitialBalance = true
    }
    await user.save()
    res.json({ 
      id: user.id, 
      email: user.email, 
      name: user.name, 
      currency: user.currency, 
      theme: user.theme,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      phone: user.phone,
      address: user.address,
      country: user.country,
      avatarUrl: user.avatarUrl,
      initialBalance: user.initialBalance,
      hasSetInitialBalance: user.hasSetInitialBalance
    })
  } catch (e) {
    next(e)
  }
})

router.put('/theme', authRequired, async (req, res, next) => {
  try {
    const { theme } = req.body
    if (!['light', 'dark'].includes(theme)) {
      return res.status(400).json({ error: 'Invalid theme value' })
    }
    const user = await User.findById(req.user.id)
    user.theme = theme
    await user.save()
    res.json({ 
      id: user.id, 
      email: user.email, 
      name: user.name, 
      currency: user.currency, 
      theme: user.theme,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      phone: user.phone,
      address: user.address,
      country: user.country,
      avatarUrl: user.avatarUrl,
      initialBalance: user.initialBalance,
      hasSetInitialBalance: user.hasSetInitialBalance
    })
  } catch (e) {
    next(e)
  }
})

export default router