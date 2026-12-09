import { LOW_STOCK_THRESHOLD } from '../lib/format'

export default function StockBadge({ quantity }) {
  const q = Number(quantity)

  if (q === 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        Out of stock
      </span>
    )
  }
  if (q < LOW_STOCK_THRESHOLD) {
    return (
      <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
        {q} · Low stock
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      {q} in stock
    </span>
  )
}
