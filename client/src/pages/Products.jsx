import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { useInventory } from '../context/InventoryContext'
import { RouteLink as Link } from '../components/RouteLinks'
import { formatPrice, isLowStock } from '../lib/format'
import { sampleProducts } from '../lib/productImages'
import StockBadge from '../components/StockBadge'
import ProductImage from '../components/ProductImage'
import ConfirmDialog from '../components/ConfirmDialog'
import ErrorState from '../components/ErrorState'
import { PageLoader } from '../components/Loader'

export default function Products() {
  const { products, loading, error, online, refresh, deleteProduct, addProduct } = useInventory()

  // Search and filter live in the URL, so a refresh / back / shared link keeps them.
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''

  const setParam = (key, value) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true }
    )

  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [products]
  )

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase()
    return products
      .filter((p) => !term || p.name.toLowerCase().includes(term))
      .filter((p) => !category || p.category.toLowerCase() === category.toLowerCase())
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [products, q, category])

  const confirmDelete = async () => {
    setDeleting(true)
    await deleteProduct(toDelete._id)
    setDeleting(false)
    setToDelete(null)
  }

  // Adds every sample product (some with low stock on purpose) in one go.
  const loadSamples = async () => {
    for (const [i, s] of sampleProducts.entries()) {
      await addProduct(
        { ...s, quantity: i % 6 === 0 ? 2 : 8 + ((i * 7) % 25) },
        { silent: true }
      )
    }
    toast.success(`Added ${sampleProducts.length} sample products`)
  }

  if (loading && products.length === 0) return <PageLoader label="Loading products…" />
  if (error && online && products.length === 0) return <ErrorState message={error} onRetry={refresh} />

  const filtering = Boolean(q || category)

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold">Products</h1>
        <Link
          to="/products/new"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 sm:min-h-0"
        >
          <Plus className="h-4 w-4" /> Add product
        </Link>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:flex-wrap sm:p-4">
        <div className="relative min-w-0 flex-1 sm:min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setParam('q', e.target.value)}
            placeholder="Search by product name…"
            aria-label="Search products by name"
            className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setParam('category', e.target.value)}
          aria-label="Filter by category"
          className="min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 sm:w-auto"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {filtering && (
          <button
            onClick={() => setParams({}, { replace: true })}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 sm:min-h-0"
          >
            <X className="h-4 w-4" /> Clear
          </button>
        )}
      </div>

      <p className="text-sm text-slate-500">
        Showing {visible.length} of {products.length} product{products.length === 1 ? '' : 's'}
      </p>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-slate-500">
          {products.length === 0 ? (
            <>
              No products yet.{' '}
              <Link to="/products/new" className="font-medium text-indigo-600 hover:underline">
                Add your first product
              </Link>{' '}
              or{' '}
              <button onClick={loadSamples} className="font-medium text-indigo-600 hover:underline">
                load sample products
              </button>
              .
            </>
          ) : (
            'No products match your search or filter.'
          )}
        </div>
      ) : (
        <>
          <div className="space-y-3 lg:hidden">
            {visible.map((p) => (
            <article
              key={p._id}
              className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${
                isLowStock(p) ? 'border-red-200 bg-red-50/60' : ''
              }`}
            >
              <div className="flex min-w-0 items-start gap-3">
                <ProductImage src={p.imageUrl} alt={p.name} className="h-14 w-14" />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products/${p._id}`}
                    className="break-words font-semibold text-slate-900 hover:text-indigo-600"
                  >
                    {p.name}
                  </Link>
                  <p className="mt-0.5 text-sm text-slate-600">{p.category}</p>
                  {p.description && (
                    <p className="mt-1 line-clamp-2 break-words text-xs text-slate-500">{p.description}</p>
                  )}
                  {(p._pending || p._conflict) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p._pending && (
                        <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-700">
                          Not synced
                        </span>
                      )}
                      {p._conflict && (
                        <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-700">
                          Conflict
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Price</dt>
                  <dd className="mt-1 font-medium">{formatPrice(p.price)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Stock</dt>
                  <dd className="mt-1"><StockBadge quantity={p.quantity} /></dd>
                </div>
              </dl>

              <div className="mt-3 flex gap-2 border-t border-slate-200 pt-3">
                <Link
                  to={`/products/${p._id}`}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700"
                >
                  <Eye className="h-4 w-4" /> View
                </Link>
                <Link
                  to={`/products/${p._id}/edit`}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700"
                >
                  <Pencil className="h-4 w-4" /> Edit
                </Link>
                <button
                  onClick={() => setToDelete(p)}
                  aria-label={`Delete ${p.name}`}
                  className="inline-flex min-h-10 w-11 items-center justify-center rounded-md border border-red-200 text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm lg:block">
            <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((p) => (
                <tr key={p._id} className={isLowStock(p) ? 'bg-red-50/60' : 'hover:bg-slate-50'}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProductImage src={p.imageUrl} alt={p.name} />
                      <div>
                        <Link
                          to={`/products/${p._id}`}
                          className="font-medium text-slate-900 hover:text-indigo-600 hover:underline"
                        >
                          {p.name}
                        </Link>
                        {p._pending && (
                          <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-700">
                            Not synced
                          </span>
                        )}
                        {p._conflict && (
                          <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-700">
                            Conflict
                          </span>
                        )}
                        {p.description && (
                          <p className="max-w-xs truncate text-xs text-slate-500">{p.description}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.category}</td>
                  <td className="px-4 py-3">{formatPrice(p.price)}</td>
                  <td className="px-4 py-3">
                    <StockBadge quantity={p.quantity} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link
                        to={`/products/${p._id}`}
                        title="View"
                        aria-label={`View ${p.name}`}
                        className="rounded p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <Link
                        to={`/products/${p._id}/edit`}
                        title="Edit"
                        aria-label={`Edit ${p.name}`}
                        className="rounded p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => setToDelete(p)}
                        title="Delete"
                        aria-label={`Delete ${p.name}`}
                        className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete product?"
        message={`“${toDelete?.name}” will be removed from your inventory.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}