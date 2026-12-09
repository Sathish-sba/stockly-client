import jwt from 'jsonwebtoken'

export default function requireAdmin(req, res, next) {
  const secret = process.env.JWT_SECRET
  if (!secret || Buffer.byteLength(secret) < 32) {
    return res.status(503).json({
      message:
        'Admin authentication is not configured. Set a JWT_SECRET of at least 32 bytes on the server.',
    })
  }

  const authorization = req.get('authorization') || ''
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!token) {
    return res.status(401).json({ message: 'Admin login required' })
  }

  try {
    const payload = jwt.verify(token, secret)
    if (typeof payload === 'string' || payload.sub !== 'admin') {
      return res.status(401).json({ message: 'Admin login required' })
    }
    return next()
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError' ||
      error.name === 'NotBeforeError'
    ) {
      return res.status(401).json({ message: 'Admin session expired. Please log in again.' })
    }
    return next(error)
  }
}
