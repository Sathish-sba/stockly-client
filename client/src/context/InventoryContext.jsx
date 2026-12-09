import {createContext, useCallback, useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import toast from 'react-hot-toast'
import * as api from '../lib/api'
import { loadState, saveState } from '../lib/storage'
import { derive, enqueue, newId, sanitize } from '../lib/syncQueue'

const InventoryContext = createContext(null)

const initialState = () => {
  const saved = loadState()
  return {
    cache: saved?.cache ?? [], // last known copy of the server's products
    queue: saved?.queue ?? [], // local changes waiting to be synced
    conflicts: saved?.conflicts ?? [], // changes the server could not accept as-is
    idMap: saved?.idMap ?? {}, // temp id -> real id, so old URLs keep working
    lastSynced: saved?.lastSynced ?? null,
  }
}

export function InventoryProvider({ children }) {
  const [state, setState] = useState(initialState)
  const stateRef = useRef(state)
  const syncPromise = useRef(null)
  const syncEpoch = useRef(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [browserOnline, setBrowserOnline] = useState(() => navigator.onLine)
  const [serverReachable, setServerReachable] = useState(true)

  const online = browserOnline && serverReachable
  const onlineRef = useRef(online)
  onlineRef.current = online

  // Single place that changes persisted state: update ref, React state and localStorage together.
  const commit = useCallback((fn) => {
    const next = fn(stateRef.current)
    stateRef.current = next
    setState(next)
    saveState(next)
  }, [])

  /* ------------------------------ sync engine ------------------------------ */

  const toConflict = useCallback(
    (op, reason, server = null, message = '') => {
      commit((s) => {
        const base = s.cache.find((p) => p._id === op.productId)
        const local = op.type === 'delete' ? base : { ...(base || {}), ...(op.data || {}) }
        const conflict = {
          id: op.opId,
          reason, // 'modified' | 'deleted' | 'rejected'
          message,
          op,
          productId: op.productId,
          local,
          server,
          ts: Date.now(),
        }

        let cache = s.cache
        if (reason === 'modified' && server) {
          cache = [...s.cache.filter((p) => p._id !== server._id), server]
        } else if (reason === 'deleted') {
          cache = s.cache.filter((p) => p._id !== op.productId)
        }

        return {
          ...s,
          cache,
          queue: s.queue.filter((q) => q.opId !== op.opId),
          conflicts: [...s.conflicts, conflict],
        }
      })
      return 'conflict'
    },
    [commit]
  )

  // Sends ONE operation. Returns 'synced' | 'conflict'. Throws on network/server errors,
  // which leaves the operation in the queue to be retried later.
  const processOp = useCallback(
    async (op) => {
      try {
        if (op.type === 'create') {
          const created = await api.createProduct(op.data)
          syncEpoch.current += 1
          commit((s) => ({
            ...s,
            cache: [...s.cache.filter((p) => p._id !== created._id), created],
            queue: s.queue.filter((q) => q.opId !== op.opId),
            idMap: { ...s.idMap, [op.productId]: created._id },
            lastSynced: Date.now(),
          }))
          return 'synced'
        }

        // update / delete: look at the server's current copy first
        let server = null
        try {
          server = await api.getProduct(op.productId)
        } catch (err) {
          if (err.status !== 404) throw err
        }

        if (!server) {
          if (op.type === 'delete') {
            // already gone on the server, nothing left to do
            syncEpoch.current += 1
            commit((s) => ({
              ...s,
              cache: s.cache.filter((p) => p._id !== op.productId),
              queue: s.queue.filter((q) => q.opId !== op.opId),
            }))
            return 'synced'
          }
          return toConflict(op, 'deleted')
        }

        if (op.baseUpdatedAt && server.updatedAt && server.updatedAt !== op.baseUpdatedAt) {
          return toConflict(op, 'modified', server)
        }

        if (op.type === 'update') {
          const saved = await api.updateProduct(op.productId, op.data)
          syncEpoch.current += 1
          commit((s) => ({
            ...s,
            cache: [...s.cache.filter((p) => p._id !== saved._id), saved],
            queue: s.queue.filter((q) => q.opId !== op.opId),
            lastSynced: Date.now(),
          }))
          return 'synced'
        }

        await api.deleteProduct(op.productId)
        syncEpoch.current += 1
        commit((s) => ({
          ...s,
          cache: s.cache.filter((p) => p._id !== op.productId),
          queue: s.queue.filter((q) => q.opId !== op.opId),
          lastSynced: Date.now(),
        }))
        return 'synced'
      } catch (err) {
        if (err.isNetwork || err.status >= 500) throw err
        // 4xx (validation etc.): the server refuses this change, let the user decide
        return toConflict(op, 'rejected', null, err.message)
      }
    },
    [commit, toConflict]
  )

  // Drains the queue in order. Concurrent callers share the same run.
  const runSync = useCallback(
    ({ notify = false } = {}) => {
      if (syncPromise.current) return syncPromise.current
      if (!navigator.onLine || stateRef.current.queue.length === 0) return Promise.resolve()

      const run = (async () => {
        setSyncing(true)
        let synced = 0
        let conflicts = 0
        try {
          while (stateRef.current.queue.length > 0) {
            const outcome = await processOp(stateRef.current.queue[0])
            if (outcome === 'synced') synced += 1
            else conflicts += 1
          }
          setServerReachable(true)
        } catch (err) {
          if (err.isNetwork) setServerReachable(false)
          else toast.error('The server returned an error. Will retry shortly.', { id: 'sync-error' })
        } finally {
          setSyncing(false)
        }
        if (notify && synced > 0) {
          toast.success(`Synced ${synced} change${synced > 1 ? 's' : ''}`)
        }
        if (conflicts > 0) {
          toast.error(
            `${conflicts} change${conflicts > 1 ? 's' : ''} conflict with the server. Please review.`,
            { id: 'conflict' }
          )
        }
      })().finally(() => {
        syncPromise.current = null
      })

      syncPromise.current = run
      return run
    },
    [processOp]
  )

  // Push local changes first, then pull the latest list from the server.
  const refresh = useCallback(
    async ({ notify = false } = {}) => {
      if (!navigator.onLine) {
        setLoading(false)
        return
      }
      await runSync({ notify })

      const epoch = syncEpoch.current
      try {
        const list = await api.getProducts()
        if (epoch !== syncEpoch.current) return refresh() // something synced meanwhile, list is stale
        commit((s) => ({ ...s, cache: list, lastSynced: Date.now() }))
        setServerReachable(true)
        setError(null)
      } catch (err) {
        if (err.isNetwork) setServerReachable(false)
        setError(err.message)
      } finally {
        setLoading(false)
      }
    },
    [commit, runSync]
  )

  /* ------------------------------ lifecycle ------------------------------ */

  useEffect(() => {
    refresh()
    const goOnline = () => {
      setBrowserOnline(true)
      refresh({ notify: true })
    }
    const goOffline = () => setBrowserOnline(false)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [refresh])

  // Retry while the server is unreachable or changes are stuck in the queue.
  useEffect(() => {
    const id = setInterval(() => {
      if (!navigator.onLine) return
      if (!onlineRef.current) refresh({ notify: true })
      else if (stateRef.current.queue.length > 0) runSync({ notify: true })
    }, 15000)
    return () => clearInterval(id)
  }, [refresh, runSync])

  const prevOnline = useRef(online)
  useEffect(() => {
    if (prevOnline.current === online) return
    prevOnline.current = online
    if (online) toast.success('Back online', { id: 'net' })
    else toast("You're offline. Changes are kept on this device.", { id: 'net' })
  }, [online])

  /* ------------------------------ mutations ------------------------------ */

  const savedMessage = (text) =>
    toast.success(onlineRef.current ? text : "Saved offline. It will sync when you're back online.")

  const blockedByConflict = (id) => {
    if (stateRef.current.conflicts.some((c) => c.productId === id)) {
      toast.error('This product has a sync conflict. Resolve it first.', { id: 'blocked' })
      return true
    }
    return false
  }

  // silent: true skips the per-product toast (used when adding many products at once)
  const addProduct = useCallback(
    async (data, { silent = false } = {}) => {
      const id = newId('tmp')
      commit((s) => ({
        ...s,
        queue: enqueue(s.queue, {
          opId: id,
          type: 'create',
          productId: id,
          data: sanitize(data),
          ts: Date.now(),
        }),
      }))
      if (!silent) savedMessage('Product added')
      runSync()
      return id
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [commit, runSync]
  )

  const updateProduct = useCallback(
    async (id, data) => {
      if (blockedByConflict(id)) return false
      const cached = stateRef.current.cache.find((p) => p._id === id)
      commit((s) => ({
        ...s,
        queue: enqueue(s.queue, {
          opId: newId('op'),
          type: 'update',
          productId: id,
          data: sanitize(data),
          baseUpdatedAt: cached?.updatedAt, // the version the user was looking at
          ts: Date.now(),
        }),
      }))
      savedMessage('Product updated')
      runSync()
      return true
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [commit, runSync]
  )

  const deleteProduct = useCallback(
    async (id) => {
      if (blockedByConflict(id)) return false
      const cached = stateRef.current.cache.find((p) => p._id === id)
      commit((s) => ({
        ...s,
        queue: enqueue(s.queue, {
          opId: newId('op'),
          type: 'delete',
          productId: id,
          baseUpdatedAt: cached?.updatedAt,
          ts: Date.now(),
        }),
      }))
      savedMessage('Product deleted')
      runSync()
      return true
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [commit, runSync]
  )

  // choice: 'local' = keep my change (re-queued on top of the server's current version)
  //         'server' = drop my change and keep what the server has
  const resolveConflict = useCallback(
    async (conflictId, choice) => {
      const conflict = stateRef.current.conflicts.find((c) => c.id === conflictId)
      if (!conflict) return

      commit((s) => {
        const conflicts = s.conflicts.filter((c) => c.id !== conflictId)
        if (choice === 'server') return { ...s, conflicts }

        const ts = Date.now()
        let queue = s.queue
        if (conflict.reason === 'deleted') {
          // the product no longer exists on the server: re-create it from my copy
          const id = newId('tmp')
          queue = enqueue(queue, {
            opId: id,
            type: 'create',
            productId: id,
            data: sanitize(conflict.local),
            ts,
          })
        } else {
          queue = enqueue(queue, {
            ...conflict.op,
            opId: newId('op'),
            baseUpdatedAt: conflict.server?.updatedAt ?? conflict.op.baseUpdatedAt,
            ts,
          })
        }
        return { ...s, conflicts, queue }
      })

      if (choice === 'local') {
        toast.success('Your version will be synced')
        runSync({ notify: false })
      } else {
        toast.success('Kept the server version')
      }
    },
    [commit, runSync]
  )

  /* ------------------------------ derived values ------------------------------ */

  const products = useMemo(
    () => derive(state.cache, state.queue, state.conflicts),
    [state.cache, state.queue, state.conflicts]
  )

  const pendingChanges = useMemo(
    () =>
      state.queue.map((op) => ({
        ...op,
        name:
          op.data?.name ?? state.cache.find((p) => p._id === op.productId)?.name ?? 'Unknown product',
      })),
    [state.queue, state.cache]
  )

  const resolveId = useCallback((id) => state.idMap[id] ?? id, [state.idMap])

  const value = useMemo(
    () => ({
      products,
      loading,
      error,
      syncing,
      online,
      lastSynced: state.lastSynced,
      pendingChanges,
      pendingCount: state.queue.length,
      conflicts: state.conflicts,
      resolveId,
      refresh,
      syncNow: () => refresh({ notify: true }),
      addProduct,
      updateProduct,
      deleteProduct,
      resolveConflict,
    }),
    [
      products,
      loading,
      error,
      syncing,
      online,
      state.lastSynced,
      state.queue.length,
      state.conflicts,
      pendingChanges,
      resolveId,
      refresh,
      addProduct,
      updateProduct,
      deleteProduct,
      resolveConflict,
    ]
  )

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useInventory() {
  const ctx = useContext(InventoryContext)
  if (!ctx) throw new Error('useInventory must be used inside <InventoryProvider>')
  return ctx
}