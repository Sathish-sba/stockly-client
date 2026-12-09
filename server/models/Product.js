import mongoose from 'mongoose'

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must be 100 characters or fewer'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description must be 500 characters or fewer'],
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: [50, 'Category must be 50 characters or fewer'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be 0 or greater'],
      validate: {
        validator: Number.isFinite,
        message: 'Price must be a valid number',
      },
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity must be 0 or greater'],
      validate: [
        { validator: Number.isInteger, message: 'Quantity must be a whole number' },
        { validator: Number.isFinite, message: 'Quantity must be a valid number' },
      ],
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: [2048, 'Image URL must be 2048 characters or fewer'],
      default: '',
    },
  },
  { timestamps: true }
)

const Product = mongoose.model('Product', productSchema)

export default Product
