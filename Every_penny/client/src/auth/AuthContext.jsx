import { useMemo, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { http } from '../services/http.js'
import { AuthCtx } from './AuthContext.js'
import { handleApiError, logError } from '../utils/errorHandler.js'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [user, setUser] = useState(null)
  const [justRegistered, setJustRegistered] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const initializeAuth = async () => {
      if (token) {
        setLoading(true)
        try {
          const r = await http.get('/api/auth/me')
          setUser(r.data)
          // If user just registered and hasn't set initial balance, show initial balance modal
          if (justRegistered && !r.data.hasSetInitialBalance) {
            // Keep justRegistered flag for the Layout component to use
          } else {
            setJustRegistered(false)
          }
        } catch (err) {
          handleApiError(err);
          logError(err, 'loadUser');
          setToken('')
          localStorage.removeItem('token')
          setUser(null)
          setJustRegistered(false)
          // Redirect to login if auth fails
          navigate('/login')
        } finally {
          setLoading(false)
        }
      }
    }

    initializeAuth()
  }, [token, justRegistered, navigate])

  const login = useCallback(async (email, password) => {
    try {
      const r = await http.post('/api/auth/login', { email, password })
      setToken(r.data.token)
      localStorage.setItem('token', r.data.token)
      setUser(r.data.user)
      setJustRegistered(false) // Not a new registration
      navigate('/app')
    } catch (err) {
      const errorMessage = handleApiError(err);
      logError(err, 'login');
      throw new Error(errorMessage);
    }
  }, [navigate])

  const register = useCallback(async (payload) => {
    try {
      const r = await http.post('/api/auth/register', payload)
      setToken(r.data.token)
      localStorage.setItem('token', r.data.token)
      setUser(r.data.user)
      setJustRegistered(true) // Mark as newly registered
      navigate('/app')
    } catch (err) {
      const errorMessage = handleApiError(err);
      logError(err, 'register');
      throw new Error(errorMessage);
    }
  }, [navigate])

  const logout = useCallback(() => {
    setToken('')
    setUser(null)
    setJustRegistered(false)
    localStorage.removeItem('token')
    navigate('/login')
  }, [navigate])

  const updateUser = useCallback((userData) => {
    setUser(prev => ({ ...prev, ...userData }))
  }, [])

  const value = useMemo(() => ({
    token,
    user,
    login,
    register,
    logout,
    updateUser,
    justRegistered,
    loading
  }), [token, user, login, register, logout, updateUser, justRegistered, loading])

  return (
    <AuthCtx.Provider value={value}>
      {children}
    </AuthCtx.Provider>
  )
}