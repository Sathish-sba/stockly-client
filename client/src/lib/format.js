export const LOW_STOCK_THRESHOLD = 5

export const DEFAULT_CATEGORIES = [
  'Grocery',
  'Beverages',
  'Snacks',
  'Dairy',
  'Household',
  'Personal Care',
  'Stationery',
  'Electronics',
  'Other',
]

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

export const formatPrice = (value) => currency.format(Number(value) || 0)

export const isLowStock = (product) => Number(product.quantity) < LOW_STOCK_THRESHOLD

export const formatDateTime = (value) => {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}
