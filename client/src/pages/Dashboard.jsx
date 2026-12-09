import { useMemo } from 'react'
import { AlertTriangle, IndianRupee, Layers, Package, PackageX, Pencil, Plus } from 'lucide-react'
import { useInventory } from '../context/InventoryContext'
import { RouteLink as Link } from '../components/RouteLinks'
import { LOW_STOCK_THRESHOLD, formatPrice } from '../lib/format'
import StockBadge from '../components/StockBadge'
import ErrorState from '../components/ErrorState'
import { PageLoader } from '../components/Loader'

function StatCard({ icon: Icon, label, value, tone = 'indigo', hint }) {
  const tones = {
    indigo: 'bg-indigo-100 text-indigo-700',
    emerald: 'bg-emerald-100 text-emerald-700',
    red: 'bg-red-100 text-red-700',
    slate: 'bg-slate-200 text-slate-700',
  }
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-4">
        <div className={`rounded-lg p-3 ${tones[tone]}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-2xl font-bold text-slate-900">{value}</p>
          {hint && <p className="text-xs text-slate-400">{hint}</p>}
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
const { products, loading, error, online, refresh } = useInventory()
if (error && online && products.length === 0) return <ErrorState message={error} onRetry={refresh} />
  const stats = useMemo(() => {
    const lowStock = products
      .filter((p) => p.quantity < LOW_STOCK_THRESHOLD)
      .sort((a, b) => a.quantity - b.quantity || a.name.localeCompare(b.name))
    return {
      total: products.length,
      stock: products.reduce((sum, p) => sum + p.quantity, 0),
      value: products.reduce((sum, p) => sum + p.price * p.quantity, 0),
      outOfStock: products.filter((p) => p.quantity === 0).length,
      lowStock,
    }
  }, [products])

  if (loading && products.length === 0) return <PageLoader label="Loading dashboard…" />
  if (error && products.length === 0) return <ErrorState message={error} onRetry={refresh} />

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link
          to="/products/new"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 sm:min-h-0"
        >
          <Plus className="h-4 w-4" /> Add product
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={Package} label="Total products" value={stats.total} />
        <StatCard
          icon={Layers}
          label="Available stock"
          value={stats.stock}
          tone="emerald"
          hint="units across all products"
        />
        <StatCard
          icon={AlertTriangle}
          label="Low-stock products"
          value={stats.lowStock.length}
          tone="red"
          hint={`fewer than ${LOW_STOCK_THRESHOLD} units`}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          icon={IndianRupee}
          label="Inventory value"
          value={formatPrice(stats.value)}
          tone="slate"
        />
        <StatCard icon={PackageX} label="Out of stock" value={stats.outOfStock} tone="slate" />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          <h2 className="font-semibold">Low-stock products</h2>
        </div>

        {stats.total === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            No products yet.{' '}
            <Link to="/products/new" className="font-medium text-indigo-600 hover:underline">
              Add your first product
            </Link>
            .
          </div>
        ) : stats.lowStock.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            Everything is well stocked. 🎉
          </p>
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.lowStock.map((p) => (
                  <tr key={p._id} className="bg-red-50/40">
                    <td className="px-5 py-3 font-medium">
                      <Link to={`/products/${p._id}`} className="hover:text-indigo-600 hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{p.category}</td>
                    <td className="px-5 py-3">
                      <StockBadge quantity={p.quantity} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        to={`/products/${p._id}/edit`}
                        className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Restock
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
            <div className="space-y-3 p-3 lg:hidden">
              {stats.lowStock.map((p) => (
                <article key={p._id} className="rounded-lg border border-red-200 bg-red-50/50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={`/products/${p._id}`}
                      className="wrap-break-word font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {p.name}
                    </Link>
                    <p className="mt-1 text-sm text-slate-600">{p.category}</p>
                  </div>
                  <StockBadge quantity={p.quantity} />
                </div>
                <Link
                  to={`/products/${p._id}/edit`}
                  className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1 rounded-md border border-indigo-200 bg-white px-3 text-sm font-medium text-indigo-700"
                >
                  <Pencil className="h-4 w-4" /> Restock
                </Link>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
