import { Router } from 'express'
import mongoose from 'mongoose'
import { cloudinary } from '../configs/cloudinary.js'
import { upload } from '../configs/multer.js'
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

router.post('/upload-image', (req, res, next) => {
  upload.single('image')(req, res, (error) => {
    if (!error) return next()
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'Image must be 5 MB or smaller' })
    }
    return res.status(400).json({ message: 'Invalid image upload' })
  })
}, async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose an image to upload' })
  if (!req.file.mimetype.startsWith('image/')) {
    return res.status(400).json({ message: 'Only image files are supported' })
  }

  let result
  try {
    result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'inventory-products' },
        (error, uploaded) => {
          if (error) reject(error)
          else resolve(uploaded)
        }
      )
      stream.end(req.file.buffer)
    })
  } catch (error) {
    const upstreamStatus = Number(error?.http_code)
    const message =
      typeof error?.message === 'string'
        ? error.message
        : error instanceof Error
          ? error.message
          : 'Unknown upload error'
    console.error('Cloudinary product image upload failed:', {
      name: error?.name,
      http_code: upstreamStatus || undefined,
      message,
    })
    return res.status(upstreamStatus ? 502 : 500).json({
      message: process.env.NODE_ENV === 'development' ? message : 'Image upload failed',
      ...(upstreamStatus ? { upstreamStatus } : {}),
    })
  }

  if (!result?.secure_url) throw new Error('Cloudinary did not return an image URL')
  res.status(201).json({ imageUrl: result.secure_url })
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
