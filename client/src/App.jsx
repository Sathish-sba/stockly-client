import { Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { InventoryProvider } from './context/InventoryContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import ProductFormPage from './pages/ProductFormPage'
import SyncPage from './pages/SyncPage'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <>
      <InventoryProvider>
        <Toaster position="top-center" toastOptions={{ duration: 3500 }} />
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
    </>
  )
}
