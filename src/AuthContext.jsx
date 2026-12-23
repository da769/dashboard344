/* eslint-disable react-refresh/only-export-components, react/prop-types */
import { createContext, useContext, useEffect, useState } from 'react'
import { authApi } from './api'

const AuthContext = createContext(null)
const TOKEN_KEY = 'northstar_access_token'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(Boolean(token))

  useEffect(() => {
    const handleUnauthorized = () => {
      sessionStorage.removeItem(TOKEN_KEY)
      setToken(null)
      setUser(null)
      setIsLoading(false)
    }
    window.addEventListener('api:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('api:unauthorized', handleUnauthorized)
  }, [])

  useEffect(() => {
    let active = true
    if (!token) {
      setUser(null)
      setIsLoading(false)
      return undefined
    }

    setIsLoading(true)
    authApi.me()
      .then((result) => { if (active) setUser(result.user) })
      .catch(() => {
        if (active) {
          sessionStorage.removeItem(TOKEN_KEY)
          setToken(null)
          setUser(null)
        }
      })
      .finally(() => { if (active) setIsLoading(false) })

    return () => { active = false }
  }, [token])

  async function login(credentials) {
    const result = await authApi.login(credentials)
    sessionStorage.setItem(TOKEN_KEY, result.accessToken)
    setToken(result.accessToken)
    setUser(result.user)
    return result.user
  }

  async function register(data) {
    await authApi.register(data)
    return login({ email: data.email, password: data.password })
  }

  async function logout() {
    try {
      if (sessionStorage.getItem(TOKEN_KEY)) await authApi.logout()
    } finally {
      sessionStorage.removeItem(TOKEN_KEY)
      setToken(null)
      setUser(null)
    }
  }

  const value = { user, token, isLoading, login, register, logout }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
