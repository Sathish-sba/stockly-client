import { Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { InventoryProvider } from './context/InventoryContext'
import AdminLogin from './pages/AdminLogin'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import ProductFormPage from './pages/ProductFormPage'
import SyncPage from './pages/SyncPage'
import NotFound from './pages/NotFound'

function AppContent() {
  const { authenticated } = useAuth()
  if (!authenticated) return <AdminLogin />

  return (
    <InventoryProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="products/new" element={<ProductFormPage />} />
          <Route path="products/:id" element={<ProductDetail />} />
          <Route path="products/:id/edit" element={<ProductFormPage />} />
          <Route path="sync" element={<SyncPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </InventoryProvider>
  )
}

export default function App() {
  return (
    <>
      <Toaster position="top-center" toastOptions={{ duration: 3500 }} />
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </>
  )
}
