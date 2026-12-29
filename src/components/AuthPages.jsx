/* eslint-disable react/prop-types */
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export function RequireAuth({ children }) {
  const { isLoading, user } = useAuth()
  if (isLoading) return <div className="auth-screen"><p className="state-message">Checking your session...</p></div>
  if (!user) return <Navigate to="/login" replace />
  return children
}

export function LoginPage() {
  const { user, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(form)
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
      <h1>Welcome back</h1>
      <p className="auth-copy">Sign in to continue to your dashboard. Ask your administrator for an account.</p>
      <form className="auth-form" onSubmit={submit}>
        <label>Email<input name="email" type="email" autoComplete="email" maxLength="320" required value={form.email} onChange={change} /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" maxLength="72" required value={form.password} onChange={change} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button auth-submit" disabled={busy}>{busy ? 'Please wait...' : 'Sign in'}</button>
      </form>
    </section>
  </main>
}
