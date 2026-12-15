import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import connectDB from './configs/db.js'
import connectCloudinary from './configs/cloudinary.js'
import adminRouter from './routes/AdminRoute.js'
import productRouter from './routes/ProductRoute.js'
import requireAdmin from './middleware/requireAdmin.js'

dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)) })

const app = express()
const PORT = Number(process.env.PORT) || 3000
const clientOrigins = [
  'http://localhost:5173',
  'https://stockly-client-two.vercel.app',
  ...(process.env.CLIENT_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean),
]

connectCloudinary()
await connectDB()

app.use(cors({ origin: clientOrigins }))
app.use(express.json({ limit: '100kb' }))

app.get('/', (_req, res) => res.send('Inventory API is live'))
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
app.use('/api/admin', adminRouter)
app.use('/api/products', requireAdmin, productRouter)

app.use((_req, res) => res.status(404).json({ message: 'Route not found' }))

app.use((err, _req, res, _next) => {
  console.error(err)
  const status = Number(err.status) || 500
  res.status(status).json({
    message: status >= 500 ? 'An unexpected server error occurred' : err.message,
  })
})

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})