import { CheckCircle2, CloudOff, RefreshCw } from 'lucide-react'
import { useInventory } from '../context/InventoryContext'
import { formatDateTime, formatPrice } from '../lib/format'

const OP_LABEL = { create: 'Add', update: 'Edit', delete: 'Delete' }
const OP_TONE = {
  create: 'bg-emerald-100 text-emerald-700',
  update: 'bg-blue-100 text-blue-700',
  delete: 'bg-red-100 text-red-700',
}

const REASONS = {
  modified: {
    text: 'This product was changed on the server after you edited it.',
    local: 'Keep my version',
    server: 'Use server version',
  },
  deleted: {
    text: 'This product was deleted on the server, but you edited it.',
    local: 'Re-create my version',
    server: 'Accept deletion',
  },
  rejected: {
    text: 'The server rejected this change.',
    local: 'Retry',
    server: 'Discard my change',
  },
}

function Snapshot({ title, product, empty }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</h4>
      {product ? (
        <dl className="mt-2 space-y-1 text-sm">
          <div className="font-medium text-slate-900">{product.name}</div>
          <div className="text-slate-600">{product.category}</div>
          <div>
            {formatPrice(product.price)} · {product.quantity} in stock
          </div>
          {product.description && <div className="text-slate-500">{product.description}</div>}
          {product.updatedAt && (
            <div className="text-xs text-slate-400">Updated {formatDateTime(product.updatedAt)}</div>
          )}
        </dl>
      ) : (
        <p className="mt-2 text-sm text-slate-500">{empty}</p>
      )}
    </div>
  )
}

export default function SyncPage() {
  const {
    online,
    syncing,
    pendingChanges,
    conflicts,
    lastSynced,
    syncNow,
    resolveConflict,
  } = useInventory()

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Sync</h1>
          <p className="text-sm text-slate-500">
            Last synced: {lastSynced ? formatDateTime(lastSynced) : 'never'}
          </p>
        </div>
        <button
          onClick={syncNow}
          disabled={!online || syncing}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 sm:min-h-0"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing…' : 'Sync now'}
        </button>
      </div>

      {conflicts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-red-700">Conflicts ({conflicts.length})</h2>
          {conflicts.map((c) => {
            const copy = REASONS[c.reason] ?? REASONS.rejected
            const isDelete = c.op.type === 'delete'
            return (
              <div key={c.id} className="space-y-4 rounded-xl border border-red-200 bg-white p-4 shadow-sm sm:p-5">
                <p className="text-sm text-red-800">
                  {copy.text}
                  {c.reason === 'rejected' && c.message ? ` (${c.message})` : ''}
                  {isDelete && ' You had deleted it.'}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Snapshot
                    title={isDelete ? 'Product (you deleted it)' : 'Your version'}
                    product={c.local}
                    empty="No local copy"
                  />
                  <Snapshot title="Server version" product={c.server} empty="Deleted on the server" />
                </div>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
                  <button
                    onClick={() => resolveConflict(c.id, 'server')}
                    className="min-h-11 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:min-h-0"
                  >
                    {copy.server}
                  </button>
                  <button
                    onClick={() => resolveConflict(c.id, 'local')}
                    className="min-h-11 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 sm:min-h-0"
                  >
                    {copy.local}
                  </button>
                </div>
              </div>
            )
          })}
        </section>
      )}

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold">Waiting to sync ({pendingChanges.length})</h2>
        </div>
        {pendingChanges.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-10 text-sm text-slate-500">
            {online ? (
              <CheckCircle2 className="h-8 w-8 text-emerald-500" />
            ) : (
              <CloudOff className="h-8 w-8 text-slate-400" />
            )}
            {online ? 'Everything is up to date.' : "You're offline. New changes will appear here."}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {pendingChanges.map((op) => (
              <li key={op.opId} className="flex flex-col items-start justify-between gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${OP_TONE[op.type]}`}>
                    {OP_LABEL[op.type]}
                  </span>
                  <span className="break-words font-medium">{op.name}</span>
                </div>
                <span className="text-xs text-slate-400">{formatDateTime(op.ts)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
