/* eslint-disable react/prop-types */
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export function RequireAuth({ children }) {
  const { isLoading, user } = useAuth()
  if (isLoading) return <div className="auth-screen"><p className="state-message">Checking your session…</p></div>
  if (!user) return <Navigate to="/login" replace />
  return children
}

function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { user, login, register } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (isRegister && form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const credentials = { email: form.email, password: form.password }
      if (isRegister) await register({ ...credentials, name: form.name })
      else await login(credentials)
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } catch (requestError) {
      setError(requestError.message || 'Authentication failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <main className="auth-screen">
    <section className="auth-card">
      <div className="auth-brand"><span className="brand-mark">N</span><strong>Northstar</strong></div>
      <p className="eyebrow">Business suite</p>
      <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
      <p className="auth-copy">{isRegister ? 'Sign up to access your business dashboard.' : 'Sign in to continue to your dashboard.'}</p>
      <form className="auth-form" onSubmit={submit}>
        {isRegister && <label>Full name<input name="name" autoComplete="name" minLength="2" maxLength="200" required value={form.name} onChange={change} /></label>}
        <label>Email<input name="email" type="email" autoComplete="email" maxLength="320" required value={form.email} onChange={change} /></label>
        <label>Password<input name="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 12 : 1} maxLength="72" required value={form.password} onChange={change} /></label>
        {isRegister && <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" minLength="12" maxLength="72" required value={form.confirmPassword} onChange={change} /></label>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to Northstar?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
    </section>
  </main>
}

export function LoginPage() { return <AuthPage mode="login" /> }
export function RegisterPage() { return <AuthPage mode="register" /> }
