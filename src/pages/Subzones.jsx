import { useEffect, useMemo, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import DashboardIcon from '../components/DashboardIcon.jsx'
import DashboardModal from '../components/DashboardModal.jsx'
import StatCard from '../components/StatCard.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

const ZONES = ['West', 'North', 'South', 'East', 'Central']

const EMPTY_FORM = { name: '', city: '', state: '', zone: '', status: 'Active' }

function formatDate(timestamp) {
  if (!timestamp) return '—'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

function getSubzoneErrorMessage(error) {
  const message = getApiErrorMessage(error)
  if (message !== 'Something went wrong. Please try again.') return message
  if (error.response?.status === 404) return 'The requested subzone was not found.'
  if (error.response?.status === 409) return 'A subzone with these details already exists.'
  if (error.response?.status >= 500) return 'The server could not complete the request. Please try again.'
  return message
}

function Subzones() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [subzones, setSubzones] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [zoneFilter, setZoneFilter] = useState('All Zones')
  const [statusFilter, setStatusFilter] = useState('All')
  const [formModal, setFormModal] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [viewSubzone, setViewSubzone] = useState(null)
  const [confirmSubzone, setConfirmSubzone] = useState(null)
  const [statusError, setStatusError] = useState('')
  const [changingStatus, setChangingStatus] = useState(false)

  const loadSubzones = async (signal) => {
    const response = await api.get('/subzones', { signal })
    setSubzones(Array.isArray(response.data) ? response.data : [])
  }

  useEffect(() => {
    const controller = new AbortController()
    const loadPageData = async () => {
      setLoadError('')
      try {
        await loadSubzones(controller.signal)
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load subzones.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadPageData()
    return () => controller.abort()
  }, [])

  const filteredSubzones = useMemo(() => {
    const query = search.trim().toLowerCase()
    return subzones.filter((subzone) => {
      const matchesSearch = !query || [subzone.subzoneName, subzone.city, subzone.state, subzone.zone].some((value) => (value || '').toLowerCase().includes(query))
      const matchesZone = zoneFilter === 'All Zones' || subzone.zone === zoneFilter
      const matchesStatus = statusFilter === 'All' || (subzone.active ? 'Active' : 'Inactive') === statusFilter
      return matchesSearch && matchesZone && matchesStatus
    })
  }, [subzones, search, zoneFilter, statusFilter])

  const activeCount = subzones.filter((subzone) => subzone.active === true).length
  const openAddModal = () => { setForm(EMPTY_FORM); setErrors({}); setFormModal({ mode: 'add' }) }
  const openEditModal = (subzone) => { setForm({ name: subzone.subzoneName, city: subzone.city, state: subzone.state, zone: subzone.zone, status: subzone.active ? 'Active' : 'Inactive' }); setErrors({}); setFormModal({ mode: 'edit', subzoneId: subzone.subzoneId }) }
  const closeFormModal = () => { if (saving) return; setFormModal(null); setErrors({}) }

  const updateForm = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }))
    if (errors[name] || errors.api) setErrors((current) => ({ ...current, [name]: '', api: '' }))
  }

  const saveSubzone = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Subzone name is required.'
    if (!form.city.trim()) nextErrors.city = 'City is required.'
    if (!form.state.trim()) nextErrors.state = 'State is required.'
    if (!form.zone) nextErrors.zone = 'Zone is required.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return }

    setSaving(true)
    const body = { subzoneName: form.name.trim(), city: form.city.trim(), state: form.state.trim(), zone: form.zone, active: form.status === 'Active' }
    try {
      if (formModal.mode === 'edit') await api.put(`/subzones/${formModal.subzoneId}`, body)
      else await api.post('/subzones', body)
      await loadSubzones()
      setFormModal(null)
      setForm(EMPTY_FORM)
    } catch (error) {
      setErrors((current) => ({ ...current, api: getSubzoneErrorMessage(error) }))
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async () => {
    setStatusError('')
    setChangingStatus(true)
    try {
      await api.patch(`/subzones/${confirmSubzone.subzoneId}/status`, { active: !confirmSubzone.active })
      await loadSubzones()
      setConfirmSubzone(null)
    } catch (error) {
      setStatusError(getSubzoneErrorMessage(error))
    } finally {
      setChangingStatus(false)
    }
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="Subzones" subtitle="Manage geographical subzones used for client organization.">
          <button className="btn-codeb-primary groups-add-button" type="button" onClick={openAddModal}><DashboardIcon name="plus" size={17} /> Add Subzone</button>
        </DashboardNavbar>

        <main className="dashboard-content groups-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          <section className="groups-summary-grid" aria-label="Subzone summary">
            <StatCard title="Total Subzones" value={String(subzones.length)} icon="location" />
            <StatCard title="Active Subzones" value={String(activeCount)} icon="check" />
            <StatCard title="Inactive Subzones" value={String(subzones.length - activeCount)} icon="inactive" />
          </section>

          <section className="dashboard-panel groups-panel">
            <div className="groups-toolbar chains-toolbar">
              <label className="groups-search"><DashboardIcon name="search" size={17} /><span className="visually-hidden">Search subzones</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search subzones..." /></label>
              <div className="chains-filter-group">
                <label className="groups-filter"><span className="visually-hidden">Filter by zone</span><select value={zoneFilter} onChange={(event) => setZoneFilter(event.target.value)}><option>All Zones</option>{ZONES.map((zone) => <option key={zone}>{zone}</option>)}</select></label>
                <label className="groups-filter"><span className="visually-hidden">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option><option>Active</option><option>Inactive</option></select></label>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table dashboard-table subzones-table align-middle mb-0">
                <thead><tr><th>Subzone ID</th><th>Subzone Name</th><th>City</th><th>State</th><th>Zone</th><th>Status</th><th>Created Date</th><th className="text-end">Actions</th></tr></thead>
                <tbody>
                  {loading && <tr><td colSpan="8"><div className="groups-empty">Loading subzones...</div></td></tr>}
                  {!loading && filteredSubzones.map((subzone) => (
                    <tr key={subzone.subzoneId}>
                      <td className="invoice-id">SUB-{String(subzone.subzoneId).padStart(3, '0')}</td><td className="group-name-cell">{subzone.subzoneName}</td><td>{subzone.city}</td><td>{subzone.state}</td><td>{subzone.zone}</td>
                      <td><span className={`badge rounded-pill ${subzone.active ? 'group-status-active' : 'group-status-inactive'}`}>{subzone.active ? 'Active' : 'Inactive'}</span></td><td className="text-nowrap">{formatDate(subzone.createdAt)}</td>
                      <td><div className="group-row-actions"><button type="button" title="View subzone" aria-label={`View ${subzone.subzoneName}`} onClick={() => setViewSubzone(subzone)}><DashboardIcon name="eye" size={16} /><span>View</span></button><button type="button" title="Edit subzone" aria-label={`Edit ${subzone.subzoneName}`} onClick={() => openEditModal(subzone)}><DashboardIcon name="edit" size={16} /><span>Edit</span></button><button type="button" className="status-action" onClick={() => { setStatusError(''); setConfirmSubzone(subzone) }}>{subzone.active ? 'Deactivate' : 'Activate'}</button></div></td>
                    </tr>
                  ))}
                  {!loading && !filteredSubzones.length && <tr><td colSpan="8"><div className="groups-empty">No subzones found.</div></td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {formModal && (
        <DashboardModal title={formModal.mode === 'add' ? 'Add Subzone' : 'Edit Subzone'} onClose={closeFormModal}>
          <form onSubmit={saveSubzone} className="group-form" noValidate>
            {errors.api && <div className="alert alert-danger" role="alert">{errors.api}</div>}
            <FormField id="subzone-name" label="Subzone Name" name="name" value={form.name} error={errors.name} onChange={updateForm} placeholder="Enter subzone name" autoFocus />
            <FormField id="subzone-city" label="City" name="city" value={form.city} error={errors.city} onChange={updateForm} placeholder="Enter city" />
            <FormField id="subzone-state" label="State" name="state" value={form.state} error={errors.state} onChange={updateForm} placeholder="Enter state" />
            <div><label htmlFor="subzone-zone">Zone <span aria-hidden="true">*</span></label><select id="subzone-zone" name="zone" value={form.zone} onChange={updateForm} aria-invalid={Boolean(errors.zone)} aria-describedby={errors.zone ? 'subzone-zone-error' : undefined}><option value="">Select zone</option>{ZONES.map((zone) => <option key={zone}>{zone}</option>)}</select>{errors.zone && <span className="field-error" id="subzone-zone-error">{errors.zone}</span>}</div>
            <div><label htmlFor="subzone-status">Status</label><select id="subzone-status" name="status" value={form.status} onChange={updateForm}><option>Active</option><option>Inactive</option></select></div>
            <div className="modal-actions"><button className="modal-cancel" type="button" onClick={closeFormModal} disabled={saving}>Cancel</button><button className="btn-codeb-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Subzone'}</button></div>
          </form>
        </DashboardModal>
      )}

      {viewSubzone && (
        <DashboardModal title="Subzone Details" onClose={() => setViewSubzone(null)}>
          <dl className="group-details"><div><dt>Subzone ID</dt><dd>SUB-{String(viewSubzone.subzoneId).padStart(3, '0')}</dd></div><div><dt>Subzone Name</dt><dd>{viewSubzone.subzoneName}</dd></div><div><dt>City</dt><dd>{viewSubzone.city}</dd></div><div><dt>State</dt><dd>{viewSubzone.state}</dd></div><div><dt>Zone</dt><dd>{viewSubzone.zone}</dd></div><div><dt>Status</dt><dd><span className={`badge rounded-pill ${viewSubzone.active ? 'group-status-active' : 'group-status-inactive'}`}>{viewSubzone.active ? 'Active' : 'Inactive'}</span></dd></div><div><dt>Created Date</dt><dd>{formatDate(viewSubzone.createdAt)}</dd></div><div><dt>Updated Date</dt><dd>{formatDate(viewSubzone.updatedAt)}</dd></div></dl>
          <div className="modal-actions"><button className="btn-codeb-primary" type="button" onClick={() => setViewSubzone(null)}>Close</button></div>
        </DashboardModal>
      )}

      {confirmSubzone && (
        <DashboardModal title={`${confirmSubzone.active ? 'Deactivate' : 'Activate'} Subzone`} onClose={() => { if (!changingStatus) setConfirmSubzone(null) }} compact>
          {statusError && <div className="alert alert-danger" role="alert">{statusError}</div>}
          <p className="confirm-message">Are you sure you want to {confirmSubzone.active ? 'deactivate' : 'activate'} <strong>{confirmSubzone.subzoneName}</strong>?</p>
          <div className="modal-actions"><button className="modal-cancel" type="button" onClick={() => setConfirmSubzone(null)} disabled={changingStatus}>Cancel</button><button className={confirmSubzone.active ? 'modal-danger' : 'btn-codeb-primary'} type="button" onClick={changeStatus} disabled={changingStatus}>{changingStatus ? 'Updating...' : confirmSubzone.active ? 'Deactivate' : 'Activate'}</button></div>
        </DashboardModal>
      )}
    </div>
  )
}

function FormField({ id, label, name, value, error, onChange, placeholder, autoFocus = false }) {
  return <div><label htmlFor={id}>{label} <span aria-hidden="true">*</span></label><input id={id} name={name} value={value} onChange={onChange} placeholder={placeholder} autoFocus={autoFocus} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />{error && <span className="field-error" id={`${id}-error`}>{error}</span>}</div>
}

export default Subzones
