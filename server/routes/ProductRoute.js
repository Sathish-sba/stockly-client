import { Router } from 'express'
import mongoose from 'mongoose'
import Product from '../models/Product.js'

const router = Router()
const productFields = ['name', 'description', 'category', 'price', 'quantity', 'imageUrl']

function pickProductFields(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {}
  return Object.fromEntries(
    productFields.filter((field) => body[field] !== undefined).map((field) => [field, body[field]])
  )
}

function isValidId(id) {
  return mongoose.isValidObjectId(id)
}

function validationMessage(error) {
  if (error.name !== 'ValidationError') return error.message
  return Object.values(error.errors)
    .map((item) => item.message)
    .join('. ')
}

router.get('/', async (_req, res) => {
  const products = await Product.find().sort({ name: 1 })
  res.json({ products })
})

router.get('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' })
  }

  const product = await Product.findById(req.params.id)
  if (!product) return res.status(404).json({ message: 'Product not found' })
  res.json({ product })
})

router.post('/', async (req, res) => {
  try {
    const product = await Product.create(pickProductFields(req.body))
    res.status(201).json({ product })
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: validationMessage(error) })
    }
    throw error
  }
})

router.put('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' })
  }

  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      pickProductFields(req.body),
      { returnDocument: 'after', runValidators: true, context: 'query' }
    )
    if (!product) return res.status(404).json({ message: 'Product not found' })
    res.json({ product })
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: validationMessage(error) })
    }
    throw error
  }
})

router.delete('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid product ID' })
  }

  const product = await Product.findByIdAndDelete(req.params.id)
  if (!product) return res.status(404).json({ message: 'Product not found' })
  res.json({ message: 'Product deleted successfully' })
})

export default router
