import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import PasswordInput from '../components/PasswordInput.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

const INITIAL_FORM = { fullName: '', email: '', phone: '', password: '', confirmPassword: '' }

function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const updateField = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }))
    if (errors[name]) setErrors((current) => ({ ...current, [name]: '' }))
    if (apiError) setApiError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (loading) return

    const nextErrors = {}
    if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required.'
    if (!form.email.trim()) nextErrors.email = 'Email address is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = 'Enter a valid email address.'
    if (!form.phone.trim()) nextErrors.phone = 'Phone number is required.'
    if (!form.password) nextErrors.password = 'Password is required.'
    else if (form.password.length < 6) nextErrors.password = 'Password must be at least 6 characters.'
    if (!form.confirmPassword) nextErrors.confirmPassword = 'Please confirm your password.'
    else if (form.password !== form.confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return }

    setLoading(true)
    setApiError('')
    try {
      const { data } = await api.post('/auth/register', { fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password })
      if (!data?.success) { setApiError(data?.message || 'Unable to create your account. Please try again.'); setLoading(false); return }
      setSuccess('Registration successful. Please login.')
      window.setTimeout(() => navigate('/login'), 900)
    } catch (error) {
      setApiError(getApiErrorMessage(error))
      setLoading(false)
    }
  }

  const fieldProps = (name) => ({ name, value: form[name], onChange: updateField, disabled: loading, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? `${name}-error` : undefined })

  return (
    <AuthShell eyebrow="Create your account" title="Get started with Code-B" subtitle="Create your account and simplify your daily business workflow.">
      {success && <div className="alert alert-success auth-alert" role="status">{success}</div>}
      {apiError && <div className="alert alert-danger auth-alert" role="alert">{apiError}</div>}
      <form aria-busy={loading} className="auth-form" onSubmit={handleSubmit} noValidate>
        <div><label htmlFor="full-name">Full Name</label><input id="full-name" type="text" placeholder="Your full name" autoComplete="name" {...fieldProps('fullName')} />{errors.fullName && <span className="field-error" id="fullName-error">{errors.fullName}</span>}</div>
        <div><label htmlFor="register-email">Email Address</label><input id="register-email" type="email" placeholder="you@company.com" autoComplete="email" {...fieldProps('email')} />{errors.email && <span className="field-error" id="email-error">{errors.email}</span>}</div>
        <div><label htmlFor="phone">Phone Number</label><input id="phone" type="tel" placeholder="Enter your phone number" autoComplete="tel" {...fieldProps('phone')} />{errors.phone && <span className="field-error" id="phone-error">{errors.phone}</span>}</div>
        <div className="auth-field-row">
          <div><label htmlFor="register-password">Password</label><PasswordInput id="register-password" placeholder="Minimum 6 characters" autoComplete="new-password" {...fieldProps('password')} aria-describedby={errors.password ? 'password-error password-hint' : 'password-hint'} /><span className="password-hint" id="password-hint">Use at least 6 characters.</span>{errors.password && <span className="field-error" id="password-error">{errors.password}</span>}</div>
          <div><label htmlFor="confirm-password">Confirm Password</label><PasswordInput visibilityLabel="confirm password" id="confirm-password" placeholder="Repeat password" autoComplete="new-password" {...fieldProps('confirmPassword')} />{errors.confirmPassword && <span className="field-error" id="confirmPassword-error">{errors.confirmPassword}</span>}</div>
        </div>
        <button className="btn-codeb-primary auth-submit" type="submit" disabled={loading}>{loading ? 'Creating Account...' : 'Create Account'}</button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Login</Link></p>
    </AuthShell>
  )
}

export default RegisterPage
