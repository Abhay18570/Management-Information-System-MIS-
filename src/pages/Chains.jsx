import { useEffect, useMemo, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import DashboardIcon from '../components/DashboardIcon.jsx'
import DashboardModal from '../components/DashboardModal.jsx'
import StatCard from '../components/StatCard.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

const EMPTY_FORM = { name: '', groupId: '', description: '', status: 'Active' }

function formatDate(timestamp) {
  if (!timestamp) return '—'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

function getChainErrorMessage(error) {
  const message = getApiErrorMessage(error)
  if (message !== 'Something went wrong. Please try again.') return message
  if (error.response?.status === 404) return 'The requested chain or client group was not found.'
  if (error.response?.status === 409) return 'A chain with these details already exists.'
  if (error.response?.status >= 500) return 'The server could not complete the request. Please try again.'
  return message
}

function Chains() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [chains, setChains] = useState([])
  const [clientGroups, setClientGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [groupFilter, setGroupFilter] = useState('All Groups')
  const [statusFilter, setStatusFilter] = useState('All')
  const [formModal, setFormModal] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [viewChain, setViewChain] = useState(null)
  const [confirmChain, setConfirmChain] = useState(null)
  const [statusError, setStatusError] = useState('')
  const [changingStatus, setChangingStatus] = useState(false)

  const loadChains = async (signal) => {
    const response = await api.get('/chains', { signal })
    setChains(Array.isArray(response.data) ? response.data : [])
  }

  useEffect(() => {
    const controller = new AbortController()
    const loadPageData = async () => {
      setLoadError('')
      try {
        const [chainsResponse, groupsResponse] = await Promise.all([
          api.get('/chains', { signal: controller.signal }),
          api.get('/groups', { signal: controller.signal }),
        ])
        setChains(Array.isArray(chainsResponse.data) ? chainsResponse.data : [])
        setClientGroups(Array.isArray(groupsResponse.data) ? groupsResponse.data : [])
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load chains and client groups.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadPageData()
    return () => controller.abort()
  }, [])

  const filteredChains = useMemo(() => {
    const query = search.trim().toLowerCase()
    return chains.filter((chain) => {
      const matchesSearch = !query || chain.chainName.toLowerCase().includes(query) || (chain.description || '').toLowerCase().includes(query)
      const matchesGroup = groupFilter === 'All Groups' || chain.groupName === groupFilter
      const matchesStatus = statusFilter === 'All' || (chain.active ? 'Active' : 'Inactive') === statusFilter
      return matchesSearch && matchesGroup && matchesStatus
    })
  }, [chains, search, groupFilter, statusFilter])

  const activeCount = chains.filter((chain) => chain.active === true).length
  const formGroups = clientGroups.filter((group) => group.active || (formModal?.mode === 'edit' && group.groupId === Number(form.groupId)))
  const openAddModal = () => { setForm(EMPTY_FORM); setErrors({}); setFormModal({ mode: 'add' }) }
  const openEditModal = (chain) => { setForm({ name: chain.chainName, groupId: String(chain.groupId), description: chain.description || '', status: chain.active ? 'Active' : 'Inactive' }); setErrors({}); setFormModal({ mode: 'edit', chainId: chain.chainId }) }
  const closeFormModal = () => { if (saving) return; setFormModal(null); setErrors({}) }

  const updateForm = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }))
    if (errors[name] || errors.api) setErrors((current) => ({ ...current, [name]: '', api: '' }))
  }

  const saveChain = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Chain name is required.'
    if (!form.groupId) nextErrors.groupId = 'Client group is required.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return }

    setSaving(true)
    const body = { chainName: form.name.trim(), groupId: Number(form.groupId), description: form.description.trim(), active: form.status === 'Active' }
    try {
      if (formModal.mode === 'edit') await api.put(`/chains/${formModal.chainId}`, body)
      else await api.post('/chains', body)
      await loadChains()
      setFormModal(null)
      setForm(EMPTY_FORM)
    } catch (error) {
      setErrors((current) => ({ ...current, api: getChainErrorMessage(error) }))
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async () => {
    setStatusError('')
    setChangingStatus(true)
    try {
      await api.patch(`/chains/${confirmChain.chainId}/status`, { active: !confirmChain.active })
      await loadChains()
      setConfirmChain(null)
    } catch (error) {
      setStatusError(getChainErrorMessage(error))
    } finally {
      setChangingStatus(false)
    }
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="Chains" subtitle="Manage business chains linked to client groups.">
          <button className="btn-codeb-primary groups-add-button" type="button" onClick={openAddModal}><DashboardIcon name="plus" size={17} /> Add Chain</button>
        </DashboardNavbar>

        <main className="dashboard-content groups-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          <section className="groups-summary-grid" aria-label="Chain summary">
            <StatCard title="Total Chains" value={String(chains.length)} icon="chain" />
            <StatCard title="Active Chains" value={String(activeCount)} icon="check" />
            <StatCard title="Inactive Chains" value={String(chains.length - activeCount)} icon="inactive" />
          </section>

          <section className="dashboard-panel groups-panel">
            <div className="groups-toolbar chains-toolbar">
              <label className="groups-search"><DashboardIcon name="search" size={17} /><span className="visually-hidden">Search chains</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search chains..." /></label>
              <div className="chains-filter-group">
                <label className="groups-filter"><span className="visually-hidden">Filter by client group</span><select value={groupFilter} onChange={(event) => setGroupFilter(event.target.value)}><option>All Groups</option>{clientGroups.map((group) => <option key={group.groupId}>{group.groupName}</option>)}</select></label>
                <label className="groups-filter"><span className="visually-hidden">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option><option>Active</option><option>Inactive</option></select></label>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table dashboard-table chains-table align-middle mb-0">
                <thead><tr><th>Chain ID</th><th>Chain Name</th><th>Client Group</th><th>Description</th><th>Status</th><th>Created Date</th><th className="text-end">Actions</th></tr></thead>
                <tbody>
                  {loading && <tr><td colSpan="7"><div className="groups-empty">Loading chains...</div></td></tr>}
                  {!loading && filteredChains.map((chain) => (
                    <tr key={chain.chainId}>
                      <td className="invoice-id">CHN-{String(chain.chainId).padStart(3, '0')}</td><td className="group-name-cell">{chain.chainName}</td><td>{chain.groupName}</td><td>{chain.description || '—'}</td>
                      <td><span className={`badge rounded-pill ${chain.active ? 'group-status-active' : 'group-status-inactive'}`}>{chain.active ? 'Active' : 'Inactive'}</span></td><td className="text-nowrap">{formatDate(chain.createdAt)}</td>
                      <td><div className="group-row-actions"><button type="button" title="View chain" aria-label={`View ${chain.chainName}`} onClick={() => setViewChain(chain)}><DashboardIcon name="eye" size={16} /><span>View</span></button><button type="button" title="Edit chain" aria-label={`Edit ${chain.chainName}`} onClick={() => openEditModal(chain)}><DashboardIcon name="edit" size={16} /><span>Edit</span></button><button type="button" className="status-action" onClick={() => { setStatusError(''); setConfirmChain(chain) }}>{chain.active ? 'Deactivate' : 'Activate'}</button></div></td>
                    </tr>
                  ))}
                  {!loading && !filteredChains.length && <tr><td colSpan="7"><div className="groups-empty">No chains found.</div></td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {formModal && (
        <DashboardModal title={formModal.mode === 'add' ? 'Add Chain' : 'Edit Chain'} onClose={closeFormModal}>
          <form onSubmit={saveChain} className="group-form" noValidate>
            {errors.api && <div className="alert alert-danger" role="alert">{errors.api}</div>}
            <div><label htmlFor="chain-name">Chain Name <span aria-hidden="true">*</span></label><input id="chain-name" name="name" value={form.name} onChange={updateForm} autoFocus aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'chain-name-error' : undefined} placeholder="Enter chain name" />{errors.name && <span className="field-error" id="chain-name-error">{errors.name}</span>}</div>
            <div><label htmlFor="chain-group">Client Group <span aria-hidden="true">*</span></label><select id="chain-group" name="groupId" value={form.groupId} onChange={updateForm} aria-invalid={Boolean(errors.groupId)} aria-describedby={errors.groupId ? 'chain-group-error' : undefined}><option value="">Select client group</option>{formGroups.map((group) => <option value={group.groupId} key={group.groupId}>{group.groupName}</option>)}</select>{errors.groupId && <span className="field-error" id="chain-group-error">{errors.groupId}</span>}</div>
            <div><label htmlFor="chain-description">Description</label><textarea id="chain-description" name="description" value={form.description} onChange={updateForm} rows="3" placeholder="Add a short description" /></div>
            <div><label htmlFor="chain-status">Status</label><select id="chain-status" name="status" value={form.status} onChange={updateForm}><option>Active</option><option>Inactive</option></select></div>
            <div className="modal-actions"><button className="modal-cancel" type="button" onClick={closeFormModal} disabled={saving}>Cancel</button><button className="btn-codeb-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Chain'}</button></div>
          </form>
        </DashboardModal>
      )}

      {viewChain && (
        <DashboardModal title="Chain Details" onClose={() => setViewChain(null)}>
          <dl className="group-details"><div><dt>Chain ID</dt><dd>CHN-{String(viewChain.chainId).padStart(3, '0')}</dd></div><div><dt>Chain Name</dt><dd>{viewChain.chainName}</dd></div><div><dt>Client Group</dt><dd>{viewChain.groupName}</dd></div><div><dt>Description</dt><dd>{viewChain.description || '—'}</dd></div><div><dt>Status</dt><dd><span className={`badge rounded-pill ${viewChain.active ? 'group-status-active' : 'group-status-inactive'}`}>{viewChain.active ? 'Active' : 'Inactive'}</span></dd></div><div><dt>Created At</dt><dd>{formatDate(viewChain.createdAt)}</dd></div><div><dt>Updated At</dt><dd>{formatDate(viewChain.updatedAt)}</dd></div></dl>
          <div className="modal-actions"><button className="btn-codeb-primary" type="button" onClick={() => setViewChain(null)}>Close</button></div>
        </DashboardModal>
      )}

      {confirmChain && (
        <DashboardModal title={`${confirmChain.active ? 'Deactivate' : 'Activate'} Chain`} onClose={() => { if (!changingStatus) setConfirmChain(null) }} compact>
          {statusError && <div className="alert alert-danger" role="alert">{statusError}</div>}
          <p className="confirm-message">Are you sure you want to {confirmChain.active ? 'deactivate' : 'activate'} <strong>{confirmChain.chainName}</strong>?</p>
          <div className="modal-actions"><button className="modal-cancel" type="button" onClick={() => setConfirmChain(null)} disabled={changingStatus}>Cancel</button><button className={confirmChain.active ? 'modal-danger' : 'btn-codeb-primary'} type="button" onClick={changeStatus} disabled={changingStatus}>{changingStatus ? 'Updating...' : confirmChain.active ? 'Deactivate' : 'Activate'}</button></div>
        </DashboardModal>
      )}
    </div>
  )
}

export default Chains
