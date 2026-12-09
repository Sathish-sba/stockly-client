import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import connectDB from './configs/db.js'
import productRouter from './routes/ProductRoute.js'

const app = express()
const PORT = Number(process.env.PORT) || 3000

await connectDB()

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '100kb' }))

app.get('/', (_req, res) => res.send('Inventory API is live'))
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
app.use('/api/products', productRouter)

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