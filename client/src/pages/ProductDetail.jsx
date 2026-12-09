import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useInventory } from '../context/InventoryContext'
import { RouteLink as Link } from '../components/RouteLinks'
import { formatDateTime, formatPrice, isLowStock } from '../lib/format'
import StockBadge from '../components/StockBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorState from '../components/ErrorState'
import { PageLoader } from '../components/Loader'
import NotFound from './NotFound'

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900">{children}</dd>
    </div>
  )
}

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { products, loading, error, refresh, resolveId, deleteProduct } = useInventory()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // A product created offline gets a new id once synced; keep old URLs working.
  const realId = resolveId(id)
  if (realId !== id) return <Navigate to={`/products/${realId}`} replace />

  const product = products.find((p) => p._id === id)

  if (!product) {
    if (loading) return <PageLoader label="Loading product…" />
    if (error && products.length === 0) return <ErrorState message={error} onRetry={refresh} />
    return (
      <NotFound
        title="Product not found"
        message="This product doesn't exist or may have been deleted."
        backTo="/products"
        backLabel="Back to products"
      />
    )
  }

  const handleDelete = async () => {
    setDeleting(true)
    const ok = await deleteProduct(product._id)
    setDeleting(false)
    setConfirming(false)
    if (ok) navigate('/products', { replace: true })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        to="/products"
        className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to products
      </Link>

      {isLowStock(product) && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {product.quantity === 0
            ? 'This product is out of stock.'
            : `Low stock: only ${product.quantity} left.`}
        </div>
      )}

      {product._conflict && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          This product has a sync conflict.{' '}
          <Link to="/sync" className="font-semibold underline">
            Review it
          </Link>
          .
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold">{product.name}</h1>
            <p className="mt-1 text-sm text-slate-500">{product.category}</p>
            {product._pending && (
              <span className="mt-2 inline-block rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">
                Not synced yet
              </span>
            )}
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <Link
              to={`/products/${product._id}/edit`}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 sm:flex-none sm:min-h-0"
            >
              <Pencil className="h-4 w-4" /> Edit
            </Link>
            <button
              onClick={() => setConfirming(true)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 sm:flex-none sm:min-h-0"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field label="Price">{formatPrice(product.price)}</Field>
          <Field label="Stock">
            <StockBadge quantity={product.quantity} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              {product.description ? (
                <p className="whitespace-pre-wrap">{product.description}</p>
              ) : (
                <span className="text-slate-400">No description</span>
              )}
            </Field>
          </div>
          <Field label="Added">{formatDateTime(product.createdAt)}</Field>
          <Field label="Last updated">{formatDateTime(product.updatedAt)}</Field>
        </dl>
      </div>

      <ConfirmDialog
        open={confirming}
        title="Delete product?"
        message={`“${product.name}” will be removed from your inventory.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}
