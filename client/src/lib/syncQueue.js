// Pure helpers for the offline change queue. No React, no network.
//
// Model:
//   cache  = last known copy of the server's products
//   queue  = local changes not yet accepted by the server (at most ONE per product)
//   what the user sees = derive(cache, queue, conflicts)

export const newId = (prefix = 'tmp') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

export const isTempId = (id) => typeof id === 'string' && id.startsWith('tmp_')

// Keep only the fields the API accepts, with the right types.
export function sanitize(data = {}) {
  const out = {}
  if (data.name !== undefined) out.name = String(data.name).trim()
  if (data.description !== undefined) out.description = String(data.description).trim()
  if (data.category !== undefined) out.category = String(data.category).trim()
  if (data.price !== undefined) out.price = Number(data.price)
  if (data.quantity !== undefined) out.quantity = Number(data.quantity)
  if (data.imageUrl !== undefined) out.imageUrl = String(data.imageUrl).trim()
  return out
}

// Add an operation to the queue, merging it with any existing operation on the
// same product so the queue never holds more than one entry per product.
export function enqueue(queue, op) {
  const i = queue.findIndex((q) => q.productId === op.productId)
  if (i === -1) return [...queue, op]

  const existing = queue[i]
  const replaceAt = (item) => queue.map((q, idx) => (idx === i ? item : q))

  if (existing.type === 'create') {
    // create + update -> create with merged data
    if (op.type === 'update') {
      return replaceAt({ ...existing, data: { ...existing.data, ...op.data } })
    }
    // create + delete -> the server never needs to hear about it
    if (op.type === 'delete') return queue.filter((_, idx) => idx !== i)
  }

  if (existing.type === 'update') {
    // update + update -> one update; keep the ORIGINAL base version
    if (op.type === 'update') {
      return replaceAt({ ...existing, data: { ...existing.data, ...op.data } })
    }
    // update + delete -> delete, still guarded by the original base version
    if (op.type === 'delete') {
      return replaceAt({ ...existing, type: 'delete', data: undefined })
    }
  }

  // delete + anything: the product is already gone locally, ignore
  return queue
}

// Apply pending operations on top of the cached server data.
export function derive(cache, queue, conflicts = []) {
  const conflictIds = new Set(conflicts.map((c) => c.productId))
  let list = cache.map((p) => ({ ...p }))

  for (const op of queue) {
    if (op.type === 'create') {
      list.push({ _id: op.productId, ...op.data, createdAt: op.ts, _pending: true })
    } else if (op.type === 'update') {
      list = list.map((p) => (p._id === op.productId ? { ...p, ...op.data, _pending: true } : p))
    } else if (op.type === 'delete') {
      list = list.filter((p) => p._id !== op.productId)
    }
  }

  return list.map((p) => (conflictIds.has(p._id) ? { ...p, _conflict: true } : p))
}
