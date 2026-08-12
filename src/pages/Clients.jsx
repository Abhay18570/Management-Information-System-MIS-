import { useEffect, useMemo, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import DashboardIcon from '../components/DashboardIcon.jsx'
import DashboardModal from '../components/DashboardModal.jsx'
import StatCard from '../components/StatCard.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

const EMPTY_FORM = { clientName: '', organizationName: '', email: '', phone: '', address: '', gstNumber: '', groupId: '', chainId: '', brandId: '', subzoneId: '', status: 'Active' }

function formatDate(timestamp) {
  if (!timestamp) return '—'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

function getClientErrorMessage(error) {
  const message = getApiErrorMessage(error)
  if (message !== 'Something went wrong. Please try again.') return message
  if (error.response?.status === 404) return 'A selected record or the requested client was not found.'
  if (error.response?.status === 409) return 'A client with these details already exists.'
  if (error.response?.status >= 500) return 'The server could not complete the request. Please try again.'
  return message
}

const toOptions = (items, idKey, nameKey) => items.map((item) => ({ id: item[idKey], name: item[nameKey] }))

function Clients() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [clients, setClients] = useState([])
  const [groups, setGroups] = useState([])
  const [chains, setChains] = useState([])
  const [brands, setBrands] = useState([])
  const [subzones, setSubzones] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ group: 'All Groups', chain: 'All Chains', brand: 'All Brands', subzone: 'All Subzones', status: 'All' })
  const [formModal, setFormModal] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [viewClient, setViewClient] = useState(null)
  const [confirmClient, setConfirmClient] = useState(null)
  const [statusError, setStatusError] = useState('')
  const [changingStatus, setChangingStatus] = useState(false)

  const loadClients = async (signal) => {
    const response = await api.get('/clients', { signal })
    setClients(Array.isArray(response.data) ? response.data : [])
  }

  useEffect(() => {
    const controller = new AbortController()
    const loadPageData = async () => {
      setLoadError('')
      try {
        const [clientsResponse, groupsResponse, chainsResponse, brandsResponse, subzonesResponse] = await Promise.all([
          api.get('/clients', { signal: controller.signal }),
          api.get('/groups', { signal: controller.signal }),
          api.get('/chains', { signal: controller.signal }),
          api.get('/brands', { signal: controller.signal }),
          api.get('/subzones', { signal: controller.signal }),
        ])
        setClients(Array.isArray(clientsResponse.data) ? clientsResponse.data : [])
        setGroups(Array.isArray(groupsResponse.data) ? groupsResponse.data : [])
        setChains(Array.isArray(chainsResponse.data) ? chainsResponse.data : [])
        setBrands(Array.isArray(brandsResponse.data) ? brandsResponse.data : [])
        setSubzones(Array.isArray(subzonesResponse.data) ? subzonesResponse.data : [])
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load clients and related data.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadPageData()
    return () => controller.abort()
  }, [])

  const filteredClients = useMemo(() => {
    const query = search.trim().toLowerCase()
    return clients.filter((client) => {
      const matchesSearch = !query || [client.clientName, client.organizationName, client.email, client.phone, client.gstNumber].some((value) => (value || '').toLowerCase().includes(query))
      return matchesSearch && (filters.group === 'All Groups' || client.groupName === filters.group) && (filters.chain === 'All Chains' || client.chainName === filters.chain) && (filters.brand === 'All Brands' || client.brandName === filters.brand) && (filters.subzone === 'All Subzones' || client.subzoneName === filters.subzone) && (filters.status === 'All' || (client.active ? 'Active' : 'Inactive') === filters.status)
    })
  }, [clients, search, filters])

  const activeCount = clients.filter((client) => client.active === true).length
  const isEditing = formModal?.mode === 'edit'
  const availableGroups = groups.filter((group) => group.active || (isEditing && group.groupId === Number(form.groupId)))
  const availableChains = chains.filter((chain) => chain.groupId === Number(form.groupId) && (chain.active || (isEditing && chain.chainId === Number(form.chainId))))
  const availableBrands = brands.filter((brand) => brand.chainId === Number(form.chainId) && (brand.active || (isEditing && brand.brandId === Number(form.brandId))))
  const availableSubzones = subzones.filter((subzone) => subzone.active || (isEditing && subzone.subzoneId === Number(form.subzoneId)))
  const openAddModal = () => { setForm(EMPTY_FORM); setErrors({}); setFormModal({ mode: 'add' }) }
  const openEditModal = (client) => { setForm({ clientName: client.clientName, organizationName: client.organizationName || '', email: client.email || '', phone: client.phone || '', address: client.address || '', gstNumber: client.gstNumber || '', groupId: String(client.groupId), chainId: String(client.chainId), brandId: String(client.brandId), subzoneId: String(client.subzoneId), status: client.active ? 'Active' : 'Inactive' }); setErrors({}); setFormModal({ mode: 'edit', clientId: client.clientId }) }
  const closeFormModal = () => { if (saving) return; setFormModal(null); setErrors({}) }

  const updateForm = ({ target: { name, value } }) => {
    const nextValue = name === 'phone' ? value.replace(/[^\d+\-\s()]/g, '').slice(0, 18) : value
    setForm((current) => ({ ...current, [name]: nextValue }))
    if (errors[name] || errors.api) setErrors((current) => ({ ...current, [name]: '', api: '' }))
  }
  const changeGroup = (event) => { setForm((current) => ({ ...current, groupId: event.target.value, chainId: '', brandId: '' })); setErrors((current) => ({ ...current, groupId: '', chainId: '', brandId: '', api: '' })) }
  const changeChain = (event) => { setForm((current) => ({ ...current, chainId: event.target.value, brandId: '' })); setErrors((current) => ({ ...current, chainId: '', brandId: '', api: '' })) }

  const saveClient = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    const email = form.email.trim()
    const phoneDigits = form.phone.replace(/\D/g, '')
    if (!form.clientName.trim()) nextErrors.clientName = 'Client name is required.'
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = 'Enter a valid email address.'
    if (form.phone && (phoneDigits.length < 7 || phoneDigits.length > 15)) nextErrors.phone = 'Enter a valid phone number.'
    if (!form.groupId) nextErrors.groupId = 'Client group is required.'
    if (!form.chainId) nextErrors.chainId = 'Chain is required.'
    if (!form.brandId) nextErrors.brandId = 'Brand is required.'
    if (!form.subzoneId) nextErrors.subzoneId = 'Subzone is required.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return }

    setSaving(true)
    const body = { clientName: form.clientName.trim(), organizationName: form.organizationName.trim(), email, phone: form.phone.trim(), address: form.address.trim(), gstNumber: form.gstNumber.trim().toUpperCase(), groupId: Number(form.groupId), chainId: Number(form.chainId), brandId: Number(form.brandId), subzoneId: Number(form.subzoneId), active: form.status === 'Active' }
    try {
      if (formModal.mode === 'edit') await api.put(`/clients/${formModal.clientId}`, body)
      else await api.post('/clients', body)
      await loadClients()
      setFormModal(null)
      setForm(EMPTY_FORM)
    } catch (error) {
      setErrors((current) => ({ ...current, api: getClientErrorMessage(error) }))
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async () => {
    setStatusError('')
    setChangingStatus(true)
    try {
      await api.patch(`/clients/${confirmClient.clientId}/status`, { active: !confirmClient.active })
      await loadClients()
      setConfirmClient(null)
    } catch (error) {
      setStatusError(getClientErrorMessage(error))
    } finally {
      setChangingStatus(false)
    }
  }

  const setFilter = (name, value) => setFilters((current) => ({ ...current, [name]: value }))

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="Clients" subtitle="Manage client information and organizational mapping.">
          <button className="btn-codeb-primary groups-add-button" type="button" onClick={openAddModal}><DashboardIcon name="plus" size={17} /> Add Client</button>
        </DashboardNavbar>
        <main className="dashboard-content groups-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          <section className="groups-summary-grid" aria-label="Client summary"><StatCard title="Total Clients" value={String(clients.length)} icon="clients" /><StatCard title="Active Clients" value={String(activeCount)} icon="check" /><StatCard title="Inactive Clients" value={String(clients.length - activeCount)} icon="inactive" /></section>
          <section className="dashboard-panel groups-panel">
            <div className="groups-toolbar clients-toolbar">
              <label className="groups-search"><DashboardIcon name="search" size={17} /><span className="visually-hidden">Search clients</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search clients..." /></label>
              <div className="client-filter-grid">
                <FilterSelect label="Filter by group" value={filters.group} onChange={(value) => setFilter('group', value)} defaultOption="All Groups" items={toOptions(groups, 'groupId', 'groupName')} />
                <FilterSelect label="Filter by chain" value={filters.chain} onChange={(value) => setFilter('chain', value)} defaultOption="All Chains" items={toOptions(chains, 'chainId', 'chainName')} />
                <FilterSelect label="Filter by brand" value={filters.brand} onChange={(value) => setFilter('brand', value)} defaultOption="All Brands" items={toOptions(brands, 'brandId', 'brandName')} />
                <FilterSelect label="Filter by subzone" value={filters.subzone} onChange={(value) => setFilter('subzone', value)} defaultOption="All Subzones" items={toOptions(subzones, 'subzoneId', 'subzoneName')} />
                <FilterSelect label="Filter by status" value={filters.status} onChange={(value) => setFilter('status', value)} defaultOption="All" items={[{ id: 1, name: 'Active' }, { id: 2, name: 'Inactive' }]} />
              </div>
            </div>
            <div className="table-responsive">
              <table className="table dashboard-table clients-table align-middle mb-0">
                <thead><tr><th>Client ID</th><th>Client Name</th><th>Organization</th><th>Group</th><th>Chain</th><th>Brand</th><th>Subzone</th><th>GST No.</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
                <tbody>
                  {loading && <tr><td colSpan="10"><div className="groups-empty">Loading clients...</div></td></tr>}
                  {!loading && filteredClients.map((client) => <tr key={client.clientId}><td className="invoice-id">CLI-{String(client.clientId).padStart(3, '0')}</td><td className="group-name-cell">{client.clientName}</td><td>{client.organizationName || '—'}</td><td>{client.groupName}</td><td>{client.chainName}</td><td>{client.brandName}</td><td>{client.subzoneName}</td><td className="gst-cell">{client.gstNumber || '—'}</td><td><span className={`badge rounded-pill ${client.active ? 'group-status-active' : 'group-status-inactive'}`}>{client.active ? 'Active' : 'Inactive'}</span></td><td><div className="group-row-actions"><button type="button" title="View client" aria-label={`View ${client.clientName}`} onClick={() => setViewClient(client)}><DashboardIcon name="eye" size={16} /><span>View</span></button><button type="button" title="Edit client" aria-label={`Edit ${client.clientName}`} onClick={() => openEditModal(client)}><DashboardIcon name="edit" size={16} /><span>Edit</span></button><button type="button" className="status-action" onClick={() => { setStatusError(''); setConfirmClient(client) }}>{client.active ? 'Deactivate' : 'Activate'}</button></div></td></tr>)}
                  {!loading && !filteredClients.length && <tr><td colSpan="10"><div className="groups-empty">No clients found.</div></td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {formModal && <DashboardModal title={formModal.mode === 'add' ? 'Add Client' : 'Edit Client'} onClose={closeFormModal} wide>
        <form onSubmit={saveClient} className="group-form client-form" noValidate>
          {errors.api && <div className="alert alert-danger client-form-full" role="alert">{errors.api}</div>}
          <FormInput id="client-name" label="Client Name" name="clientName" value={form.clientName} error={errors.clientName} onChange={updateForm} placeholder="Enter client name" required autoFocus />
          <FormInput id="organization-name" label="Organization Name" name="organizationName" value={form.organizationName} onChange={updateForm} placeholder="Enter organization" />
          <FormInput id="client-email" label="Email" name="email" type="email" value={form.email} error={errors.email} onChange={updateForm} placeholder="client@example.com" />
          <FormInput id="client-phone" label="Phone" name="phone" type="tel" value={form.phone} error={errors.phone} onChange={updateForm} placeholder="Enter phone number" />
          <div className="client-form-full"><label htmlFor="client-address">Address</label><textarea id="client-address" name="address" value={form.address} onChange={updateForm} rows="2" placeholder="Enter client address" /></div>
          <FormInput id="gst-number" label="GST Number" name="gstNumber" value={form.gstNumber} onChange={updateForm} placeholder="Enter GST number" />
          <FormSelect id="client-group" label="Client Group" name="groupId" value={form.groupId} error={errors.groupId} onChange={changeGroup} placeholder="Select client group" items={toOptions(availableGroups, 'groupId', 'groupName')} required />
          <FormSelect id="client-chain" label="Chain" name="chainId" value={form.chainId} error={errors.chainId} onChange={changeChain} placeholder={form.groupId ? 'Select chain' : 'Select a group first'} items={toOptions(availableChains, 'chainId', 'chainName')} disabled={!form.groupId} required />
          <FormSelect id="client-brand" label="Brand" name="brandId" value={form.brandId} error={errors.brandId} onChange={updateForm} placeholder={form.chainId ? 'Select brand' : 'Select a chain first'} items={toOptions(availableBrands, 'brandId', 'brandName')} disabled={!form.chainId} required />
          <FormSelect id="client-subzone" label="Subzone" name="subzoneId" value={form.subzoneId} error={errors.subzoneId} onChange={updateForm} placeholder="Select subzone" items={toOptions(availableSubzones, 'subzoneId', 'subzoneName')} required />
          <FormSelect id="client-status" label="Status" name="status" value={form.status} onChange={updateForm} items={[{ id: 'Active', name: 'Active' }, { id: 'Inactive', name: 'Inactive' }]} />
          <div className="modal-actions client-form-full"><button className="modal-cancel" type="button" onClick={closeFormModal} disabled={saving}>Cancel</button><button className="btn-codeb-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Client'}</button></div>
        </form>
      </DashboardModal>}

      {viewClient && <DashboardModal title="Client Details" onClose={() => setViewClient(null)} wide><dl className="group-details client-details">{[
        ['Client ID', `CLI-${String(viewClient.clientId).padStart(3, '0')}`], ['Client Name', viewClient.clientName], ['Organization Name', viewClient.organizationName || '—'], ['Email', viewClient.email || '—'], ['Phone', viewClient.phone || '—'], ['Address', viewClient.address || '—'], ['GST Number', viewClient.gstNumber || '—'], ['Client Group', viewClient.groupName], ['Chain', viewClient.chainName], ['Brand', viewClient.brandName], ['Subzone', viewClient.subzoneName], ['Status', viewClient.active ? 'Active' : 'Inactive'], ['Created Date', formatDate(viewClient.createdAt)], ['Updated Date', formatDate(viewClient.updatedAt)],
      ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{label === 'Status' ? <span className={`badge rounded-pill ${value === 'Active' ? 'group-status-active' : 'group-status-inactive'}`}>{value}</span> : value}</dd></div>)}</dl><div className="modal-actions"><button className="btn-codeb-primary" type="button" onClick={() => setViewClient(null)}>Close</button></div></DashboardModal>}

      {confirmClient && <DashboardModal title={`${confirmClient.active ? 'Deactivate' : 'Activate'} Client`} onClose={() => { if (!changingStatus) setConfirmClient(null) }} compact>{statusError && <div className="alert alert-danger" role="alert">{statusError}</div>}<p className="confirm-message">Are you sure you want to {confirmClient.active ? 'deactivate' : 'activate'} <strong>{confirmClient.clientName}</strong>?</p><div className="modal-actions"><button className="modal-cancel" type="button" onClick={() => setConfirmClient(null)} disabled={changingStatus}>Cancel</button><button className={confirmClient.active ? 'modal-danger' : 'btn-codeb-primary'} type="button" onClick={changeStatus} disabled={changingStatus}>{changingStatus ? 'Updating...' : confirmClient.active ? 'Deactivate' : 'Activate'}</button></div></DashboardModal>}
    </div>
  )
}

function FilterSelect({ label, value, onChange, defaultOption, items }) {
  return <label className="groups-filter"><span className="visually-hidden">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}><option>{defaultOption}</option>{items.map((item) => <option key={item.id}>{item.name}</option>)}</select></label>
}

function FormInput({ id, label, name, value, error, onChange, placeholder, type = 'text', required = false, autoFocus = false }) {
  return <div><label htmlFor={id}>{label}{required && <> <span aria-hidden="true">*</span></>}</label><input id={id} name={name} type={type} value={value} onChange={onChange} placeholder={placeholder} autoFocus={autoFocus} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />{error && <span className="field-error" id={`${id}-error`}>{error}</span>}</div>
}

function FormSelect({ id, label, name, value, error, onChange, placeholder, items, disabled = false, required = false }) {
  return <div><label htmlFor={id}>{label}{required && <> <span aria-hidden="true">*</span></>}</label><select id={id} name={name} value={value} onChange={onChange} disabled={disabled} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}>{placeholder && <option value="">{placeholder}</option>}{items.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select>{error && <span className="field-error" id={`${id}-error`}>{error}</span>}</div>
}

export default Clients
