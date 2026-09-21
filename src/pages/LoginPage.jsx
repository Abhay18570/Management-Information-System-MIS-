import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import PasswordInput from '../components/PasswordInput.jsx'
import api, { getApiErrorMessage } from '../services/api.js'
import { getStoredToken, saveStoredToken, saveStoredUser } from '../utils/authStorage.js'

function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleGoogleSignIn = () => {
    setApiError('Google Sign-In is not configured yet. Please use your email and password.')
  }

  const updateField = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }))
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }))
    if (apiError) setApiError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (loading) return

    const nextErrors = {}
    if (!form.email.trim()) nextErrors.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = 'Enter a valid email address.'
    if (!form.password) nextErrors.password = 'Password is required.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return }

    setLoading(true)
    setApiError('')
    try {
      const { data } = await api.post('/auth/login', { email: form.email.trim(), password: form.password })
      if (!data?.success) { setApiError(data?.message || 'Unable to sign in. Please try again.'); return }
      if (!data.token) { setApiError('The server did not provide an authentication token. Please try again.'); return }
      saveStoredToken(data.token)
      saveStoredUser({ userId: data.userId, fullName: data.fullName, email: data.email, role: data.role })
      navigate('/dashboard')
    } catch (error) {
      setApiError(getApiErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  if (getStoredToken()) return <Navigate to="/dashboard" replace />

  return (
    <AuthShell eyebrow="Welcome back" title="Login to your account" subtitle="Enter your details to continue to Code-B MIS.">
      {apiError && <div className="alert alert-danger auth-alert" role="alert">{apiError}</div>}
      <form aria-busy={loading} className="auth-form" onSubmit={handleSubmit} noValidate>
        <div><label htmlFor="login-email">Email</label><input id="login-email" name="email" type="email" value={form.email} onChange={updateField} placeholder="you@company.com" autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'login-email-error' : undefined} />{errors.email && <span className="field-error" id="login-email-error">{errors.email}</span>}</div>
        <div><label htmlFor="login-password">Password</label><PasswordInput id="login-password" name="password" value={form.password} onChange={updateField} placeholder="Enter your password" autoComplete="current-password" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'login-password-error' : undefined} />{errors.password && <span className="field-error" id="login-password-error">{errors.password}</span>}</div>
        <div className="auth-options">
          <label className="check-label"><input type="checkbox" name="remember" /> Remember Me</label>
          <button className="text-button" type="button">Forgot Password?</button>
        </div>
        <button className="btn-codeb-primary auth-submit" type="submit" disabled={loading}>{loading ? 'Signing In...' : 'Login'}</button>
      </form>
      <div className="auth-divider"><span>or</span></div>
      <button className="google-signin-button" type="button" onClick={handleGoogleSignIn} disabled={loading}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M21.6 12.23c0-.72-.06-1.25-.2-1.8H12v3.4h5.52a4.71 4.71 0 0 1-2.05 3.1v2.2h3.32c1.94-1.79 3.06-4.42 3.06-7.5 0-.48-.08-.93-.25-1.4Z" />
          <path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.63-2.43l-3.32-2.2c-.9.6-2.07.97-3.31.97-2.6 0-4.82-1.76-5.61-4.13H2.96v2.27A10 10 0 0 0 12 22Z" />
          <path fill="#FBBC05" d="M6.39 14.21A6.05 6.05 0 0 1 6.07 12c0-.77.13-1.52.38-2.21V7.52H2.96A10 10 0 0 0 2 12c0 1.61.38 3.13 1.04 4.48l3.35-2.27Z" />
          <path fill="#EA4335" d="M12 5.66c1.48 0 2.8.51 3.84 1.5l2.88-2.88A9.67 9.67 0 0 0 12 2a10 10 0 0 0-9.04 5.52l3.49 2.27C7.25 7.42 9.4 5.66 12 5.66Z" />
        </svg>
        Continue with Google
      </button>
      <p className="auth-switch">Don&apos;t have an account? <Link to="/register">Register</Link></p>
    </AuthShell>
  )
}

export default LoginPage
