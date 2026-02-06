import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config()

export function authRequired(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Unauthorized' })
  try {
    const secret = process.env.JWT_SECRET || 'dev-secret'
    const payload = jwt.verify(token, secret)
    req.user = { id: payload.sub }
    next()
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' })
  }
}

export function signToken(userId) {
  const secret = process.env.JWT_SECRET || 'dev-secret'
  if (!process.env.JWT_SECRET) {
    console.warn('JWT_SECRET not set, using a non-secure development secret')
  }
  return jwt.sign({ sub: userId }, secret, { expiresIn: '7d' })
}