import { useEffect, useMemo, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import DashboardIcon from '../components/DashboardIcon.jsx'
import StatCard from '../components/StatCard.jsx'
import DashboardModal from '../components/DashboardModal.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

const EMPTY_FORM = { name: '', description: '', status: 'Active' }

function formatDate(timestamp) {
  if (!timestamp) return '—'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

function ClientGroups() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [formModal, setFormModal] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [nameError, setNameError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [viewGroup, setViewGroup] = useState(null)
  const [confirmGroup, setConfirmGroup] = useState(null)
  const [statusError, setStatusError] = useState('')
  const [changingStatus, setChangingStatus] = useState(false)

  const loadGroups = async (signal) => {
    setLoadError('')
    try {
      const response = await api.get('/groups', { signal })
      setGroups(Array.isArray(response.data) ? response.data : [])
    } catch (error) {
      if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load client groups.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    loadGroups(controller.signal)
    return () => controller.abort()
  }, [])

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase()
    return groups.filter((group) => {
      const matchesSearch = !query || group.groupName.toLowerCase().includes(query) || (group.description || '').toLowerCase().includes(query)
      const status = group.active ? 'Active' : 'Inactive'
      return matchesSearch && (statusFilter === 'All' || status === statusFilter)
    })
  }, [groups, search, statusFilter])

  const activeCount = groups.filter((group) => group.active === true).length
  const openAddModal = () => { setForm(EMPTY_FORM); setNameError(''); setFormError(''); setFormModal({ mode: 'add' }) }
  const openEditModal = (group) => { setForm({ name: group.groupName, description: group.description || '', status: group.active ? 'Active' : 'Inactive' }); setNameError(''); setFormError(''); setFormModal({ mode: 'edit', groupId: group.groupId }) }
  const closeFormModal = () => { if (saving) return; setFormModal(null); setNameError(''); setFormError('') }

  const saveGroup = async (event) => {
    event.preventDefault()
    if (!form.name.trim()) { setNameError('Group name is required.'); return }
    setFormError('')
    setSaving(true)
    const body = { groupName: form.name.trim(), description: form.description.trim(), active: form.status === 'Active' }
    try {
      if (formModal.mode === 'edit') await api.put(`/groups/${formModal.groupId}`, body)
      else await api.post('/groups', body)
      await loadGroups()
      setFormModal(null)
      setForm(EMPTY_FORM)
    } catch (error) {
      setFormError(getApiErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async () => {
    setStatusError('')
    setChangingStatus(true)
    try {
      await api.patch(`/groups/${confirmGroup.groupId}/status`, { active: !confirmGroup.active })
      await loadGroups()
      setConfirmGroup(null)
    } catch (error) {
      setStatusError(getApiErrorMessage(error))
    } finally {
      setChangingStatus(false)
    }
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="Client Groups" subtitle="Manage client groups used to organize chains and clients.">
          <button className="btn-codeb-primary groups-add-button" type="button" onClick={openAddModal}><DashboardIcon name="plus" size={17} /> Add Group</button>
        </DashboardNavbar>

        <main className="dashboard-content groups-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          <section className="groups-summary-grid" aria-label="Client group summary">
            <StatCard title="Total Groups" value={String(groups.length)} icon="groups" />
            <StatCard title="Active Groups" value={String(activeCount)} icon="check" />
            <StatCard title="Inactive Groups" value={String(groups.length - activeCount)} icon="inactive" />
          </section>

          <section className="dashboard-panel groups-panel">
            <div className="groups-toolbar">
              <label className="groups-search">
                <DashboardIcon name="search" size={17} />
                <span className="visually-hidden">Search groups</span>
                <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search groups..." />
              </label>
              <label className="groups-filter">
                <span className="visually-hidden">Filter by status</span>
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option>All</option><option>Active</option><option>Inactive</option>
                </select>
              </label>
            </div>

            <div className="table-responsive">
              <table className="table dashboard-table groups-table align-middle mb-0">
                <thead><tr><th>Group ID</th><th>Group Name</th><th>Description</th><th>Status</th><th>Created Date</th><th className="text-end">Actions</th></tr></thead>
                <tbody>
                  {loading && <tr><td colSpan="6"><div className="groups-empty">Loading client groups...</div></td></tr>}
                  {!loading && filteredGroups.map((group) => (
                    <tr key={group.groupId}>
                      <td className="invoice-id">GRP-{String(group.groupId).padStart(3, '0')}</td>
                      <td className="group-name-cell">{group.groupName}</td>
                      <td>{group.description || '—'}</td>
                      <td><span className={`badge rounded-pill ${group.active ? 'group-status-active' : 'group-status-inactive'}`}>{group.active ? 'Active' : 'Inactive'}</span></td>
                      <td className="text-nowrap">{formatDate(group.createdAt)}</td>
                      <td><div className="group-row-actions">
                        <button type="button" title="View group" aria-label={`View ${group.groupName}`} onClick={() => setViewGroup(group)}><DashboardIcon name="eye" size={16} /><span>View</span></button>
                        <button type="button" title="Edit group" aria-label={`Edit ${group.groupName}`} onClick={() => openEditModal(group)}><DashboardIcon name="edit" size={16} /><span>Edit</span></button>
                        <button type="button" className="status-action" onClick={() => { setStatusError(''); setConfirmGroup(group) }}>{group.active ? 'Deactivate' : 'Activate'}</button>
                      </div></td>
                    </tr>
                  ))}
                  {!loading && !filteredGroups.length && <tr><td colSpan="6"><div className="groups-empty">No groups found.</div></td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {formModal && (
        <DashboardModal title={formModal.mode === 'add' ? 'Add Client Group' : 'Edit Client Group'} onClose={closeFormModal}>
          <form onSubmit={saveGroup} className="group-form" noValidate>
            {formError && <div className="alert alert-danger" role="alert">{formError}</div>}
            <div><label htmlFor="group-name">Group Name <span aria-hidden="true">*</span></label><input id="group-name" value={form.name} onChange={(event) => { setForm({ ...form, name: event.target.value }); if (nameError) setNameError('') }} autoFocus aria-invalid={Boolean(nameError)} aria-describedby={nameError ? 'group-name-error' : undefined} placeholder="Enter group name" />{nameError && <span className="field-error" id="group-name-error">{nameError}</span>}</div>
            <div><label htmlFor="group-description">Description</label><textarea id="group-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows="3" placeholder="Add a short description" /></div>
            <div><label htmlFor="group-status">Status</label><select id="group-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option>Active</option><option>Inactive</option></select></div>
            <div className="modal-actions"><button className="modal-cancel" type="button" onClick={closeFormModal} disabled={saving}>Cancel</button><button className="btn-codeb-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Group'}</button></div>
          </form>
        </DashboardModal>
      )}

      {viewGroup && (
        <DashboardModal title="Group Details" onClose={() => setViewGroup(null)}>
          <dl className="group-details">
            <div><dt>Group ID</dt><dd>GRP-{String(viewGroup.groupId).padStart(3, '0')}</dd></div>
            <div><dt>Group Name</dt><dd>{viewGroup.groupName}</dd></div>
            <div><dt>Description</dt><dd>{viewGroup.description || '—'}</dd></div>
            <div><dt>Status</dt><dd><span className={`badge rounded-pill ${viewGroup.active ? 'group-status-active' : 'group-status-inactive'}`}>{viewGroup.active ? 'Active' : 'Inactive'}</span></dd></div>
            <div><dt>Created Date</dt><dd>{formatDate(viewGroup.createdAt)}</dd></div>
            <div><dt>Updated Date</dt><dd>{formatDate(viewGroup.updatedAt)}</dd></div>
          </dl>
          <div className="modal-actions"><button className="btn-codeb-primary" type="button" onClick={() => setViewGroup(null)}>Close</button></div>
        </DashboardModal>
      )}

      {confirmGroup && (
        <DashboardModal title={`${confirmGroup.active ? 'Deactivate' : 'Activate'} Group`} onClose={() => { if (!changingStatus) setConfirmGroup(null) }} compact>
          {statusError && <div className="alert alert-danger" role="alert">{statusError}</div>}
          <p className="confirm-message">Are you sure you want to {confirmGroup.active ? 'deactivate' : 'activate'} <strong>{confirmGroup.groupName}</strong>?</p>
          <div className="modal-actions"><button className="modal-cancel" type="button" onClick={() => setConfirmGroup(null)} disabled={changingStatus}>Cancel</button><button className={confirmGroup.active ? 'modal-danger' : 'btn-codeb-primary'} type="button" onClick={changeStatus} disabled={changingStatus}>{changingStatus ? 'Updating...' : confirmGroup.active ? 'Deactivate' : 'Activate'}</button></div>
        </DashboardModal>
      )}
    </div>
  )
}

export default ClientGroups
