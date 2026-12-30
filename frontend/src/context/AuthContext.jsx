import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, errorMessage, tokenStore } from '../services/api.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()))
  const [error, setError] = useState('')

  const restore = useCallback(async () => {
    if (!tokenStore.get()) { setUser(null); setLoading(false); return }
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/auth/me')
      setUser(data.user)
    } catch (e) {
      if ([401, 403].includes(e.response?.status)) tokenStore.clear()
      else setError(errorMessage(e))
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    restore()
    const expired = () => setUser(null)
    // Signing out in one tab signs out the others.
    const storage = (e) => {
      if (e.key === tokenStore.KEY && !e.newValue) setUser(null)
    }
    window.addEventListener('auth:expired', expired)
    window.addEventListener('storage', storage)
    return () => {
      window.removeEventListener('auth:expired', expired)
      window.removeEventListener('storage', storage)
    }
  }, [restore])

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    tokenStore.set(data)
    setUser(data.user)
  }

  const logout = async () => {
    try { await api.post('/auth/logout') } catch { /* clear locally anyway */ }
    tokenStore.clear()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, error, retry: restore, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
