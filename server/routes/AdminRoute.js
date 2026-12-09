import { Router } from 'express'
import { timingSafeEqual } from 'node:crypto'
import jwt from 'jsonwebtoken'

const router = Router()

function matchesSecret(value, expected) {
  const supplied = Buffer.from(value)
  const configured = Buffer.from(expected)
  return supplied.length === configured.length && timingSafeEqual(supplied, configured)
}

router.post('/login', (req, res) => {
  const { email, password } = req.body ?? {}
  const configuredEmail = process.env.SELLER_EMAIL
  const configuredPassword = process.env.SELLER_PASSWORD
  const jwtSecret = process.env.JWT_SECRET

  if (!configuredEmail || !configuredPassword || !jwtSecret || Buffer.byteLength(jwtSecret) < 32) {
    return res.status(503).json({
      message:
        'Admin authentication is not configured. Set SELLER_EMAIL, SELLER_PASSWORD, and a JWT_SECRET of at least 32 bytes on the server.',
    })
  }

  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  const emailMatches = matchesSecret(email.trim().toLowerCase(), configuredEmail.trim().toLowerCase())
  const passwordMatches = matchesSecret(password, configuredPassword)
  if (!emailMatches || !passwordMatches) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  const token = jwt.sign({ sub: 'admin' }, jwtSecret, { expiresIn: '12h' })
  return res.json({ token })
})

export default router
