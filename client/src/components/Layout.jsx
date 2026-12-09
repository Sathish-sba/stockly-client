import { Outlet } from 'react-router-dom'
import {
  AlertTriangle,
  Boxes,
  LayoutDashboard,
  LogOut,
  Package,
  RefreshCw,
  Wifi,
  WifiOff,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { useInventory } from '../context/InventoryContext'
import Footer from './Footer'
import { RouteLink as Link, RouteNavLink as NavLink } from './RouteLinks'

const navClass = ({ isActive }) =>
  `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`

const TONES = {
  amber: 'border-amber-200 bg-amber-50 text-amber-900',
  blue: 'border-blue-200 bg-blue-50 text-blue-900',
  red: 'border-red-200 bg-red-50 text-red-900',
}

function Banner({ tone, icon: Icon, children }) {
  return (
    <div className={`border-b ${TONES[tone]}`} role="status">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 text-sm">
        {Icon && <Icon className="h-4 w-4 shrink-0" />}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">{children}</div>
      </div>
    </div>
  )
}

export default function Layout() {
  const { online, syncing, pendingCount, conflicts, syncNow } = useInventory()
  const { logout } = useAuth()
  const attention = pendingCount + conflicts.length

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-y-3 px-3 py-3 sm:px-6 md:flex md:justify-between md:gap-x-6">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-700 text-white">
              <Boxes className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-base font-semibold leading-tight text-slate-900">Stockly</span>
              <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                Store inventory
              </span>
            </span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="-mx-3 col-span-2 flex min-w-0 items-center gap-1 overflow-x-auto px-3 pb-0.5 sm:-mx-6 sm:px-6 md:mx-0 md:ml-auto md:flex-none md:overflow-visible md:px-0 md:pb-0"
          >
            <NavLink to="/" end className={navClass}>
              <LayoutDashboard className="h-4 w-4" /> Dashboard
            </NavLink>
            <NavLink to="/products" className={navClass}>
              <Package className="h-4 w-4" /> Products
            </NavLink>
            <NavLink to="/sync" className={navClass}>
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} /> Sync
              {attention > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 text-xs font-semibold text-white">
                  {attention}
                </span>
              )}
            </NavLink>
          </nav>

          <div className="flex items-center justify-self-end gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                online ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
              }`}
            >
              {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {online ? 'Online' : 'Offline'}
            </span>
            <button
              type="button"
              onClick={() => {
                logout()
                toast.success('Logged out')
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {!online && (
        <Banner tone="amber" icon={WifiOff}>
          <span>
            You're offline. Showing saved data; any changes are kept on this device and will sync
            automatically.
          </span>
        </Banner>
      )}
      {online && syncing && (
        <Banner tone="blue" icon={RefreshCw}>
          <span>Syncing changes…</span>
        </Banner>
      )}
      {online && !syncing && pendingCount > 0 && (
        <Banner tone="blue" icon={RefreshCw}>
          <span>
            {pendingCount} change{pendingCount > 1 ? 's' : ''} waiting to sync.
          </span>
          <button onClick={syncNow} className="font-semibold underline">
            Sync now
          </button>
        </Banner>
      )}
      {conflicts.length > 0 && (
        <Banner tone="red" icon={AlertTriangle}>
          <span>
            {conflicts.length} change{conflicts.length > 1 ? 's' : ''} conflict with the server.
          </span>
          <Link to="/sync" className="font-semibold underline">
            Review conflicts
          </Link>
        </Banner>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-6 sm:px-6 sm:py-9">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
