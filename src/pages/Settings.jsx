import { useEffect, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

function toSettingsForm(data) {
  return {
    defaultGstPercentage: String(data.defaultGstPercentage ?? ''),
    currency: data.currency || '',
    dateFormat: data.dateFormat || '',
    defaultInvoiceDueDays: String(data.defaultInvoiceDueDays ?? ''),
    defaultEstimateValidityDays: String(data.defaultEstimateValidityDays ?? ''),
    paymentNotifications: Boolean(data.paymentNotifications),
    invoiceDueReminders: Boolean(data.invoiceDueReminders),
    estimateStatusNotifications: Boolean(data.estimateStatusNotifications),
    businessName: data.businessName || '',
    businessEmail: data.businessEmail || '',
    businessPhone: data.businessPhone || '',
    businessAddress: data.businessAddress || '',
    gstNumber: data.gstNumber || '',
  }
}

function Settings() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const loadSettings = async () => {
      setLoadError('')
      try {
        const response = await api.get('/settings', { signal: controller.signal })
        setSettings(toSettingsForm(response.data || {}))
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load settings.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadSettings()
    return () => controller.abort()
  }, [])

  const updateSetting = ({ target: { name, value, type, checked } }) => {
    setSettings((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
    setErrors((current) => ({ ...current, [name]: '', api: '' }))
    setSaved(false)
  }
  const saveSettings = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (settings.defaultGstPercentage === '' || Number(settings.defaultGstPercentage) < 0) nextErrors.defaultGstPercentage = 'GST percentage must be 0 or greater.'
    if (!settings.currency) nextErrors.currency = 'Currency is required.'
    if (!settings.dateFormat) nextErrors.dateFormat = 'Date format is required.'
    if (settings.defaultInvoiceDueDays === '' || Number(settings.defaultInvoiceDueDays) < 0) nextErrors.defaultInvoiceDueDays = 'Invoice due days must be 0 or greater.'
    if (settings.defaultEstimateValidityDays === '' || Number(settings.defaultEstimateValidityDays) < 0) nextErrors.defaultEstimateValidityDays = 'Estimate validity days must be 0 or greater.'
    if (settings.businessEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.businessEmail)) nextErrors.businessEmail = 'Enter a valid business email.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); setSaved(false); return }

    setSaving(true)
    setSaved(false)
    const body = {
      defaultGstPercentage: Number(settings.defaultGstPercentage), currency: settings.currency, dateFormat: settings.dateFormat,
      defaultInvoiceDueDays: Number(settings.defaultInvoiceDueDays), defaultEstimateValidityDays: Number(settings.defaultEstimateValidityDays),
      paymentNotifications: settings.paymentNotifications, invoiceDueReminders: settings.invoiceDueReminders, estimateStatusNotifications: settings.estimateStatusNotifications,
      businessName: settings.businessName.trim(), businessEmail: settings.businessEmail.trim(), businessPhone: settings.businessPhone.trim(), businessAddress: settings.businessAddress.trim(), gstNumber: settings.gstNumber.trim(),
    }
    try {
      const response = await api.put('/settings', body)
      const authoritative = response.data?.settingsId ? response.data : (await api.get('/settings')).data
      setSettings(toSettingsForm(authoritative))
      setErrors({})
      setSaved(true)
    } catch (error) {
      setErrors((current) => ({ ...current, api: getApiErrorMessage(error) }))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="Settings" subtitle="Configure basic application preferences." />
        <main className="dashboard-content settings-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          {saved && <div className="alert alert-success settings-success" role="status">Settings saved successfully.</div>}
          {errors.api && <div className="alert alert-danger" role="alert">{errors.api}</div>}
          {loading ? <section className="dashboard-panel groups-empty">Loading settings...</section> : settings && <form onSubmit={saveSettings} className="settings-page-form" noValidate>
            <div className="settings-top-grid">
              <section className="dashboard-panel settings-card">
                <div className="settings-section-head"><div><h2>Application Preferences</h2><p>Set defaults used across estimates and invoices.</p></div></div>
                <div className="settings-form settings-preferences-grid">
                  <SettingsInput id="default-gst" label="Default GST Percentage" name="defaultGstPercentage" type="number" min="0" step="0.01" value={settings.defaultGstPercentage} onChange={updateSetting} error={errors.defaultGstPercentage} />
                  <SettingsSelect id="currency" label="Currency" name="currency" value={settings.currency} onChange={updateSetting} options={[{ value: 'INR', label: 'INR - Indian Rupee' }]} error={errors.currency} />
                  <SettingsSelect id="date-format" label="Date Format" name="dateFormat" value={settings.dateFormat} onChange={updateSetting} options={['DD/MM/YYYY', 'DD MMM YYYY', 'YYYY-MM-DD'].map((value) => ({ value, label: value }))} error={errors.dateFormat} />
                  <SettingsInput id="invoice-due-days" label="Default Invoice Due Days" name="defaultInvoiceDueDays" type="number" min="0" value={settings.defaultInvoiceDueDays} onChange={updateSetting} error={errors.defaultInvoiceDueDays} />
                  <SettingsInput id="estimate-validity" label="Default Estimate Validity Days" name="defaultEstimateValidityDays" type="number" min="0" value={settings.defaultEstimateValidityDays} onChange={updateSetting} error={errors.defaultEstimateValidityDays} />
                </div>
              </section>

              <section className="dashboard-panel settings-card notification-card">
                <div className="settings-section-head"><div><h2>Notifications</h2><p>Choose the business updates you want to receive.</p></div></div>
                <div className="notification-list">
                  <NotificationSwitch id="payment-notifications" label="Payment Notifications" name="paymentNotifications" checked={settings.paymentNotifications} onChange={updateSetting} />
                  <NotificationSwitch id="invoice-reminders" label="Invoice Due Reminders" name="invoiceDueReminders" checked={settings.invoiceDueReminders} onChange={updateSetting} />
                  <NotificationSwitch id="estimate-notifications" label="Estimate Status Notifications" name="estimateStatusNotifications" checked={settings.estimateStatusNotifications} onChange={updateSetting} />
                </div>
              </section>
            </div>

            <section className="dashboard-panel settings-card business-card">
              <div className="settings-section-head"><div><h2>Business Information</h2><p>These details will be used in future invoice documents.</p></div></div>
              <div className="settings-form business-settings-grid">
                <SettingsInput id="business-name" label="Business Name" name="businessName" value={settings.businessName} onChange={updateSetting} />
                <SettingsInput id="business-email" label="Business Email" name="businessEmail" type="email" value={settings.businessEmail} onChange={updateSetting} error={errors.businessEmail} />
                <SettingsInput id="business-phone" label="Business Phone" name="businessPhone" type="tel" value={settings.businessPhone} onChange={updateSetting} />
                <SettingsInput id="business-gst" label="GST Number" name="gstNumber" value={settings.gstNumber} onChange={updateSetting} />
                <div className="settings-field-full"><label htmlFor="business-address">Address</label><textarea id="business-address" name="businessAddress" value={settings.businessAddress} onChange={updateSetting} rows="3" /></div>
              </div>
              <div className="settings-save-row"><button className="btn-codeb-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</button></div>
            </section>
          </form>}
        </main>
      </div>
    </div>
  )
}

function SettingsInput({ id, label, error, ...inputProps }) { return <div><label htmlFor={id}>{label}</label><input id={id} aria-invalid={Boolean(error)} {...inputProps} />{error && <span className="field-error">{error}</span>}</div> }
function SettingsSelect({ id, label, options, error, ...selectProps }) { return <div><label htmlFor={id}>{label}</label><select id={id} aria-invalid={Boolean(error)} {...selectProps}>{options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select>{error && <span className="field-error">{error}</span>}</div> }
function NotificationSwitch({ id, label, ...inputProps }) { return <div className="form-check form-switch notification-switch"><label className="form-check-label" htmlFor={id}>{label}</label><input className="form-check-input" id={id} type="checkbox" role="switch" {...inputProps} /></div> }

export default Settings
