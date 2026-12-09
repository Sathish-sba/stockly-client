const DEFAULT_API_BASE = import.meta.env.DEV
  ? 'http://localhost:3000/api'
  : 'https://stockly-i6hn.onrender.com/api'
const configuredApiBase = import.meta.env.VITE_API_URL
const isLocalApiBase = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(?:\/|$)/i.test(
  configuredApiBase || ''
)
const API_BASE =
  import.meta.env.PROD && isLocalApiBase ? DEFAULT_API_BASE : configuredApiBase || DEFAULT_API_BASE
const BASE = API_BASE.replace(/\/+$/, '')
const TIMEOUT_MS = 8000
const ADMIN_TOKEN_KEY = 'stockly_admin_token'

export class ApiError extends Error {
  constructor(message, { status = 0, isNetwork = false } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.isNetwork = isNetwork
  }
}

export const getAdminToken = () => sessionStorage.getItem(ADMIN_TOKEN_KEY)
export const clearAdminToken = () => sessionStorage.removeItem(ADMIN_TOKEN_KEY)

async function request(path, { method = 'GET', body } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  const headers = new Headers(body ? { 'Content-Type': 'application/json' } : undefined)
  const token = getAdminToken()
  if (token && path !== '/admin/login') headers.set('Authorization', `Bearer ${token}`)

  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
  } catch (err) {
    throw new ApiError(
      err.name === 'AbortError' ? 'The server took too long to respond' : 'Cannot reach the server',
      { isNetwork: true }
    )
  } finally {
    clearTimeout(timer)
  }

  let text = ''
  try {
    text = await res.text()
  } catch {
    throw new ApiError('Connection lost while reading the response', { isNetwork: true })
  }

  let payload = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      /* non-JSON body */
    }
  }

  if (!res.ok) {
    const message = payload?.message || payload?.error || `Request failed (${res.status})`
    if (res.status === 401 && path !== '/admin/login') {
      clearAdminToken()
      window.dispatchEvent(new Event('stockly:auth-expired'))
    }
    throw new ApiError(message, { status: res.status })
  }
  return payload
}

// The backend may answer with a bare object/array or wrap it ({ data }, { products }, { product }).
const unwrap = (payload, keys) => {
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    for (const key of keys) if (payload[key] !== undefined) return payload[key]
  }
  return payload
}

const normalize = (p) => {
  if (!p || typeof p !== 'object') return null
  const id = p._id ?? p.id
  if (id === undefined || id === null) return null
  return { ...p, _id: String(id), price: Number(p.price), quantity: Number(p.quantity) }
}

const toList = (payload) => {
  const value = unwrap(payload, ['data', 'products', 'items'])
  return Array.isArray(value) ? value.map(normalize).filter(Boolean) : []
}

const toOne = (payload) => normalize(unwrap(payload, ['data', 'product']))

const enc = encodeURIComponent

export const loginAdmin = async (email, password) => {
  const response = await request('/admin/login', { method: 'POST', body: { email, password } })
  if (!response?.token) throw new ApiError('The server did not return an admin session')
  sessionStorage.setItem(ADMIN_TOKEN_KEY, response.token)
}

export const getProducts = async () => toList(await request('/products'))

export const getProduct = async (id) => {
  const product = toOne(await request(`/products/${enc(id)}`))
  if (!product) throw new ApiError('Unexpected response from the server')
  return product
}

export const createProduct = async (data) => {
  const product = toOne(await request('/products', { method: 'POST', body: data }))
  if (!product) throw new ApiError('The server did not return the created product')
  return product
}

export const updateProduct = async (id, data) => {
  const payload = await request(`/products/${enc(id)}`, { method: 'PUT', body: data })
  return toOne(payload) ?? getProduct(id)
}

export const deleteProduct = async (id) => {
  await request(`/products/${enc(id)}`, { method: 'DELETE' })
  return true
}
