import { useEffect, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import DashboardIcon from '../components/DashboardIcon.jsx'
import DashboardModal from '../components/DashboardModal.jsx'
import api, { getApiErrorMessage } from '../services/api.js'
import { clearStoredAuth, getStoredUser, saveStoredUser } from '../utils/authStorage.js'

const EMPTY_PASSWORD = { currentPassword: '', newPassword: '', confirmPassword: '' }
const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function Profile() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [editForm, setEditForm] = useState(null)
  const [editErrors, setEditErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileSuccess, setProfileSuccess] = useState('')
  const [password, setPassword] = useState(EMPTY_PASSWORD)
  const [passwordErrors, setPasswordErrors] = useState({})
  const [savingPassword, setSavingPassword] = useState(false)

  const loadProfile = async (signal) => {
    const response = await api.get('/profile', { signal })
    setProfile(response.data)
  }

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      setLoadError('')
      try {
        await loadProfile(controller.signal)
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load profile.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [])

  const openEdit = () => { setEditForm({ fullName: profile.fullName, email: profile.email, phone: profile.phone || '' }); setEditErrors({}); setProfileSuccess('') }
  const updateEdit = ({ target: { name, value } }) => {
    const nextValue = name === 'phone' ? value.replace(/[^\d+\-\s()]/g, '').slice(0, 18) : value
    setEditForm((current) => ({ ...current, [name]: nextValue }))
    if (editErrors[name] || editErrors.api) setEditErrors((current) => ({ ...current, [name]: '', api: '' }))
  }
  const saveProfile = async (event) => {
    event.preventDefault()
    const errors = {}; const phoneDigits = editForm.phone.replace(/\D/g, '')
    if (!editForm.fullName.trim()) errors.fullName = 'Full name is required.'
    if (!editForm.email.trim()) errors.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email)) errors.email = 'Enter a valid email address.'
    if (editForm.phone && (phoneDigits.length < 7 || phoneDigits.length > 15)) errors.phone = 'Enter a valid phone number.'
    if (Object.keys(errors).length) { setEditErrors(errors); return }
    setSavingProfile(true)
    const previousEmail = profile.email
    try {
      const requestedEmail = editForm.email.trim()
      const updateResponse = await api.put('/profile', { fullName: editForm.fullName.trim(), email: requestedEmail, phone: editForm.phone.trim() })
      if (requestedEmail !== previousEmail) {
        clearStoredAuth()
        window.location.replace('/login')
        return
      }
      const updatedProfile = updateResponse.data?.userId ? updateResponse.data : (await api.get('/profile')).data
      setProfile(updatedProfile)
      const currentUser = getStoredUser()
      saveStoredUser({ ...(currentUser || {}), userId: updatedProfile.userId, fullName: updatedProfile.fullName, email: updatedProfile.email, role: updatedProfile.role })
      setEditForm(null)
      setProfileSuccess('Profile updated successfully.')
    } catch (error) {
      setEditErrors((current) => ({ ...current, api: getApiErrorMessage(error) }))
    } finally {
      setSavingProfile(false)
    }
  }

  const updatePassword = ({ target: { name, value } }) => { setPassword((current) => ({ ...current, [name]: value })); if (passwordErrors[name] || passwordErrors.api) setPasswordErrors((current) => ({ ...current, [name]: '', api: '' })) }
  const submitPassword = async (event) => {
    event.preventDefault()
    const errors = {}
    if (!password.currentPassword) errors.currentPassword = 'Current password is required.'
    if (!password.newPassword) errors.newPassword = 'New password is required.'
    else if (password.newPassword.length < 6) errors.newPassword = 'New password must be at least 6 characters.'
    else if (password.newPassword === password.currentPassword) errors.newPassword = 'New password must be different from current password.'
    if (!password.confirmPassword) errors.confirmPassword = 'Please confirm your new password.'
    else if (password.newPassword !== password.confirmPassword) errors.confirmPassword = 'Passwords do not match.'
    if (Object.keys(errors).length) { setPasswordErrors(errors); return }
    setSavingPassword(true)
    try {
      await api.put('/profile/password', password)
      setPassword(EMPTY_PASSWORD)
      setPasswordErrors({})
      clearStoredAuth()
      window.location.replace('/login')
    } catch (error) {
      setPasswordErrors((current) => ({ ...current, api: getApiErrorMessage(error) }))
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="My Profile" subtitle="View and manage your account information." />
        <main className="dashboard-content profile-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          {profileSuccess && <div className="alert alert-success profile-alert" role="status">{profileSuccess}</div>}
          {loading ? <section className="dashboard-panel groups-empty">Loading profile...</section> : profile && <section className="dashboard-panel profile-card">
            <div className="profile-card-header"><span className="profile-avatar"><DashboardIcon name="profile" size={34} /></span><div><h2>{profile.fullName}</h2><p>{profile.role} Account</p></div><button className="btn-codeb-outline profile-edit-button" type="button" onClick={openEdit}><DashboardIcon name="edit" size={16} /> Edit Profile</button></div>
            <dl className="profile-details"><div><dt>Full Name</dt><dd>{profile.fullName}</dd></div><div><dt>Email</dt><dd>{profile.email}</dd></div><div><dt>Phone</dt><dd>{profile.phone || '—'}</dd></div><div><dt>Role</dt><dd>{profile.role}</dd></div><div><dt>Account Status</dt><dd><span className={`badge rounded-pill ${profile.active ? 'group-status-active' : 'group-status-inactive'}`}>{profile.active ? 'Active' : 'Inactive'}</span></dd></div><div><dt>Created Date</dt><dd>{formatDate(profile.createdAt)}</dd></div><div><dt>Updated Date</dt><dd>{formatDate(profile.updatedAt)}</dd></div></dl>
          </section>}

          <section className="dashboard-panel password-card">
            <div className="settings-section-head"><div><h2>Change Password</h2><p>Use a secure password with at least six characters.</p></div></div>
            {passwordErrors.api && <div className="alert alert-danger profile-alert" role="alert">{passwordErrors.api}</div>}
            <form className="settings-form password-form" onSubmit={submitPassword} noValidate>
              <ProfileInput id="current-password" label="Current Password" name="currentPassword" type="password" value={password.currentPassword} onChange={updatePassword} error={passwordErrors.currentPassword} autoComplete="current-password" />
              <ProfileInput id="new-password" label="New Password" name="newPassword" type="password" value={password.newPassword} onChange={updatePassword} error={passwordErrors.newPassword} autoComplete="new-password" />
              <ProfileInput id="confirm-new-password" label="Confirm New Password" name="confirmPassword" type="password" value={password.confirmPassword} onChange={updatePassword} error={passwordErrors.confirmPassword} autoComplete="new-password" />
              <div><button className="btn-codeb-primary" type="submit" disabled={savingPassword}>{savingPassword ? 'Updating...' : 'Update Password'}</button></div>
            </form>
          </section>
        </main>
      </div>

      {editForm && <DashboardModal title="Edit Profile" onClose={() => { if (!savingProfile) setEditForm(null) }}><form className="group-form" onSubmit={saveProfile} noValidate>{editErrors.api && <div className="alert alert-danger" role="alert">{editErrors.api}</div>}<ProfileInput id="profile-name" label="Full Name" name="fullName" value={editForm.fullName} onChange={updateEdit} error={editErrors.fullName} autoFocus /><ProfileInput id="profile-email" label="Email" name="email" type="email" value={editForm.email} onChange={updateEdit} error={editErrors.email} /><ProfileInput id="profile-phone" label="Phone" name="phone" type="tel" value={editForm.phone} onChange={updateEdit} error={editErrors.phone} /><div className="profile-role-note"><span>Role</span><strong>{profile.role}</strong><small>Role cannot be changed from your profile.</small></div><div className="modal-actions"><button className="modal-cancel" type="button" onClick={() => setEditForm(null)} disabled={savingProfile}>Cancel</button><button className="btn-codeb-primary" type="submit" disabled={savingProfile}>{savingProfile ? 'Saving...' : 'Save Changes'}</button></div></form></DashboardModal>}
    </div>
  )
}

function ProfileInput({ id, label, error, ...inputProps }) {
  return <div><label htmlFor={id}>{label}</label><input id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...inputProps} />{error && <span className="field-error" id={`${id}-error`}>{error}</span>}</div>
}

export default Profile
