import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { clearAdminToken, getAdminToken, loginAdmin } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [authenticated, setAuthenticated] = useState(() => Boolean(getAdminToken()))

  const login = useCallback(async (email, password) => {
    await loginAdmin(email, password)
    setAuthenticated(true)
  }, [])

  const logout = useCallback(() => {
    clearAdminToken()
    setAuthenticated(false)
  }, [])

  useEffect(() => {
    window.addEventListener('stockly:auth-expired', logout)
    return () => window.removeEventListener('stockly:auth-expired', logout)
  }, [logout])

  const value = useMemo(() => ({ authenticated, login, logout }), [authenticated, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
