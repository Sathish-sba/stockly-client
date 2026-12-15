import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import { useInventory } from '../context/InventoryContext'
import * as api from '../lib/api'
import { RouteLink as Link } from '../components/RouteLinks'
import { DEFAULT_CATEGORIES } from '../lib/format'
import { productImages, sampleProducts } from '../lib/productImages'
import ProductImage from '../components/ProductImage'
import ImagePicker from '../components/ImagePicker'
import ErrorState from '../components/ErrorState'
import { PageLoader, Spinner } from '../components/Loader'
import NotFound from './NotFound'

const EMPTY = { name: '', description: '', category: '', price: '', quantity: '', imageUrl: '' }

function validate(v) {
  const e = {}

  const name = v.name.trim()
  if (!name) e.name = 'Name is required'
  else if (name.length < 2) e.name = 'Name must be at least 2 characters'
  else if (name.length > 100) e.name = 'Name must be 100 characters or fewer'

  if (v.description.trim().length > 500) e.description = 'Description must be 500 characters or fewer'

  const category = v.category.trim()
  if (!category) e.category = 'Category is required'
  else if (category.length > 50) e.category = 'Category must be 50 characters or fewer'

  if (v.price === '') e.price = 'Price is required'
  else if (!Number.isFinite(Number(v.price)) || Number(v.price) < 0)
    e.price = 'Enter a valid price (0 or more)'

  if (v.quantity === '') e.quantity = 'Quantity is required'
  else if (!Number.isInteger(Number(v.quantity)) || Number(v.quantity) < 0)
    e.quantity = 'Quantity must be a whole number (0 or more)'

  const img = v.imageUrl.trim()
  if (img && !/^https?:\/\/.+/i.test(img) && !productImages[img])
    e.imageUrl = 'Pick an image below, or paste a link starting with http:// or https://'

  return e
}

function Field({ label, htmlFor, error, hint, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>
      )}
    </div>
  )
}

const inputClass = (hasError) =>
  `w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
      : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200'
  }`

function ProductForm({ initial, isEdit, productId }) {
  const navigate = useNavigate()
  const { products, addProduct, updateProduct } = useInventory()

  const [values, setValues] = useState(initial)
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [imageUploadError, setImageUploadError] = useState('')

  const errors = useMemo(() => validate(values), [values])
  const show = (field) => (touched[field] || submitted) && errors[field]

  const categories = useMemo(
    () =>
      [...new Set([...DEFAULT_CATEGORIES, ...products.map((p) => p.category).filter(Boolean)])].sort(
        (a, b) => a.localeCompare(b)
      ),
    [products]
  )

  const bind = (field) => ({
    id: field,
    name: field,
    value: values[field],
    onChange: (e) => setValues((prev) => ({ ...prev, [field]: e.target.value })),
    onBlur: () => setTouched((prev) => ({ ...prev, [field]: true })),
    'aria-invalid': Boolean(show(field)),
  })

  const handleImageUpload = async (event) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return

    setUploadingImage(true)
    setImageUploadError('')
    try {
      const imageUrl = await api.uploadProductImage(file)
      setValues((prev) => ({ ...prev, imageUrl }))
      setTouched((prev) => ({ ...prev, imageUrl: true }))
    } catch (error) {
      setImageUploadError(error.message)
    } finally {
      setUploadingImage(false)
      input.value = ''
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length > 0) return
    setSaving(true)
    try {
      if (isEdit) {
        const ok = await updateProduct(productId, values)
        if (ok) navigate(`/products/${productId}`, { replace: true })
      } else {
        await addProduct(values)
        navigate('/products', { replace: true })
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      {!isEdit && (
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Quick fill (optional)</label>
          <select
            defaultValue=""
            onChange={(e) => {
              const s = sampleProducts[e.target.value]
              if (s) setValues({ ...s, price: String(s.price), quantity: '' })
            }}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200">
            <option value="">Choose a sample product…</option>
            {sampleProducts.map((s, i) => (
              <option key={i} value={i}>
                {s.name} ({s.category})
              </option>
            ))}
          </select>
        </div>
      )}

      <Field label="Product name *" htmlFor="name" error={show('name')}>
        <input {...bind('name')} type="text" maxLength={100} className={inputClass(show('name'))} />
      </Field>

      <Field label="Category *" htmlFor="category" error={show('category')} hint="Pick one or type a new one">
        <input
          {...bind('category')}
          type="text"
          list="category-options"
          maxLength={50}
          className={inputClass(show('category'))}/>
        <datalist id="category-options">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Price (₹) *" htmlFor="price" error={show('price')}>
          <input
            {...bind('price')}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            className={inputClass(show('price'))}/>
        </Field>
        <Field label="Quantity *" htmlFor="quantity" error={show('quantity')}>
          <input
            {...bind('quantity')}
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            className={inputClass(show('quantity'))}/>
        </Field>
      </div>

      <Field label="Product image" htmlFor="imageUrl" error={show('imageUrl')}
        hint="Upload an image, choose a built-in image, or paste an external link">
        <div className="space-y-3">
          <div className="flex min-w-0 items-start gap-3">
            <input {...bind('imageUrl')} type="text" disabled={uploadingImage || saving}
              placeholder="apple_image or https://..."
              className={`${inputClass(show('imageUrl'))} min-w-0`}/>
            <ProductImage src={values.imageUrl.trim()} alt="Preview" className="h-16 w-16" />
          </div>
          <label className="block text-sm font-medium text-slate-700">
            Upload to Cloudinary (max 5 MB)
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={uploadingImage || saving}
              className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-medium file:text-indigo-700 hover:file:bg-indigo-100 disabled:opacity-60"
            />
          </label>
          {uploadingImage && <p className="text-sm text-slate-500">Uploading image…</p>}
          {imageUploadError && <p className="text-sm text-red-600" role="alert">{imageUploadError}</p>}
          <ImagePicker
            value={values.imageUrl}
            disabled={uploadingImage || saving}
            onChange={(key) => setValues((prev) => ({ ...prev, imageUrl: key }))}
          />
        </div>
      </Field>

      <Field label="Description" htmlFor="description" error={show('description')}
        hint={`${values.description.length}/500`}>
        <textarea {...bind('description')} rows={4} className={inputClass(show('description'))} />
      </Field>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3">
        <button type="button"
          onClick={() => navigate(-1)}
          disabled={saving}
          className="min-h-11 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:min-h-0">
          Cancel
        </button>
        <button type="submit" disabled={saving || uploadingImage} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 sm:min-h-0">
          {saving || uploadingImage ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {isEdit ? 'Save changes' : 'Add product'}
        </button>
      </div>
    </form>
  )
}

export default function ProductFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { products, loading, error, online, refresh, resolveId } = useInventory()

  const realId = id ? resolveId(id) : null
  if (id && realId !== id) return <Navigate to={`/products/${realId}/edit`} replace />

  const product = isEdit ? products.find((p) => p._id === id) : null

  let body
  if (isEdit && !product) {
    if (loading) body = <PageLoader label="Loading product…" />
    else if (error && online && products.length === 0)
      body = <ErrorState message={error} onRetry={refresh} />
    else
      body = (
        <NotFound title="Product not found" message="This product doesn't exist or may have been deleted."
         backTo="/products" backLabel="Back to products"/>
      )
  } else {
    const initial = product
      ? {
          name: product.name ?? '',
          description: product.description ?? '',
          category: product.category ?? '',
          price: String(product.price ?? ''),
          quantity: String(product.quantity ?? ''),
          imageUrl: product.imageUrl ?? '',
        }
      : EMPTY
    body = <ProductForm key={id ?? 'new'} initial={initial} isEdit={isEdit} productId={id} />
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link
        to={isEdit ? `/products/${id}` : '/products'}
        className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>
      <h1 className="text-2xl font-bold">{isEdit ? 'Edit product' : 'Add product'}</h1>
      {body}
    </div>
  )
}