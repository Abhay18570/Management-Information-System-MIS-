import { useEffect, useMemo, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import DashboardIcon from '../components/DashboardIcon.jsx'
import DashboardModal from '../components/DashboardModal.jsx'
import StatCard from '../components/StatCard.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

const EMPTY_FORM = { name: '', chainId: '', description: '', status: 'Active' }

function formatDate(timestamp) {
  if (!timestamp) return '—'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

function getBrandErrorMessage(error) {
  const message = getApiErrorMessage(error)
  if (message !== 'Something went wrong. Please try again.') return message
  if (error.response?.status === 404) return 'The requested brand or chain was not found.'
  if (error.response?.status === 409) return 'A brand with these details already exists.'
  if (error.response?.status >= 500) return 'The server could not complete the request. Please try again.'
  return message
}

function Brands() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [brands, setBrands] = useState([])
  const [chains, setChains] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [chainFilter, setChainFilter] = useState('All Chains')
  const [statusFilter, setStatusFilter] = useState('All')
  const [formModal, setFormModal] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [viewBrand, setViewBrand] = useState(null)
  const [confirmBrand, setConfirmBrand] = useState(null)
  const [statusError, setStatusError] = useState('')
  const [changingStatus, setChangingStatus] = useState(false)

  const loadBrands = async (signal) => {
    const response = await api.get('/brands', { signal })
    setBrands(Array.isArray(response.data) ? response.data : [])
  }

  useEffect(() => {
    const controller = new AbortController()
    const loadPageData = async () => {
      setLoadError('')
      try {
        const [brandsResponse, chainsResponse] = await Promise.all([
          api.get('/brands', { signal: controller.signal }),
          api.get('/chains', { signal: controller.signal }),
        ])
        setBrands(Array.isArray(brandsResponse.data) ? brandsResponse.data : [])
        setChains(Array.isArray(chainsResponse.data) ? chainsResponse.data : [])
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load brands and chains.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadPageData()
    return () => controller.abort()
  }, [])

  const filteredBrands = useMemo(() => {
    const query = search.trim().toLowerCase()
    return brands.filter((brand) => {
      const matchesSearch = !query || brand.brandName.toLowerCase().includes(query) || (brand.chainName || '').toLowerCase().includes(query) || (brand.groupName || '').toLowerCase().includes(query) || (brand.description || '').toLowerCase().includes(query)
      const matchesChain = chainFilter === 'All Chains' || brand.chainName === chainFilter
      const matchesStatus = statusFilter === 'All' || (brand.active ? 'Active' : 'Inactive') === statusFilter
      return matchesSearch && matchesChain && matchesStatus
    })
  }, [brands, search, chainFilter, statusFilter])

  const activeCount = brands.filter((brand) => brand.active === true).length
  const selectedChain = chains.find((chain) => chain.chainId === Number(form.chainId))
  const formChains = chains.filter((chain) => chain.active || (formModal?.mode === 'edit' && chain.chainId === Number(form.chainId)))
  const openAddModal = () => { setForm(EMPTY_FORM); setErrors({}); setFormModal({ mode: 'add' }) }
  const openEditModal = (brand) => { setForm({ name: brand.brandName, chainId: String(brand.chainId), description: brand.description || '', status: brand.active ? 'Active' : 'Inactive' }); setErrors({}); setFormModal({ mode: 'edit', brandId: brand.brandId }) }
  const closeFormModal = () => { if (saving) return; setFormModal(null); setErrors({}) }

  const updateForm = ({ target: { name, value } }) => {
    setForm((current) => ({ ...current, [name]: value }))
    if (errors[name] || errors.api) setErrors((current) => ({ ...current, [name]: '', api: '' }))
  }

  const saveBrand = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Brand name is required.'
    if (!form.chainId) nextErrors.chainId = 'Chain is required.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return }

    setSaving(true)
    const body = { brandName: form.name.trim(), chainId: Number(form.chainId), description: form.description.trim(), active: form.status === 'Active' }
    try {
      if (formModal.mode === 'edit') await api.put(`/brands/${formModal.brandId}`, body)
      else await api.post('/brands', body)
      await loadBrands()
      setFormModal(null)
      setForm(EMPTY_FORM)
    } catch (error) {
      setErrors((current) => ({ ...current, api: getBrandErrorMessage(error) }))
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async () => {
    setStatusError('')
    setChangingStatus(true)
    try {
      await api.patch(`/brands/${confirmBrand.brandId}/status`, { active: !confirmBrand.active })
      await loadBrands()
      setConfirmBrand(null)
    } catch (error) {
      setStatusError(getBrandErrorMessage(error))
    } finally {
      setChangingStatus(false)
    }
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="Brands" subtitle="Manage brands linked to business chains.">
          <button className="btn-codeb-primary groups-add-button" type="button" onClick={openAddModal}><DashboardIcon name="plus" size={17} /> Add Brand</button>
        </DashboardNavbar>

        <main className="dashboard-content groups-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          <section className="groups-summary-grid" aria-label="Brand summary">
            <StatCard title="Total Brands" value={String(brands.length)} icon="brand" />
            <StatCard title="Active Brands" value={String(activeCount)} icon="check" />
            <StatCard title="Inactive Brands" value={String(brands.length - activeCount)} icon="inactive" />
          </section>

          <section className="dashboard-panel groups-panel">
            <div className="groups-toolbar chains-toolbar">
              <label className="groups-search"><DashboardIcon name="search" size={17} /><span className="visually-hidden">Search brands</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search brands..." /></label>
              <div className="chains-filter-group">
                <label className="groups-filter"><span className="visually-hidden">Filter by chain</span><select value={chainFilter} onChange={(event) => setChainFilter(event.target.value)}><option>All Chains</option>{chains.map((chain) => <option key={chain.chainId}>{chain.chainName}</option>)}</select></label>
                <label className="groups-filter"><span className="visually-hidden">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option><option>Active</option><option>Inactive</option></select></label>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table dashboard-table brands-table align-middle mb-0">
                <thead><tr><th>Brand ID</th><th>Brand Name</th><th>Chain</th><th>Client Group</th><th>Description</th><th>Status</th><th>Created Date</th><th className="text-end">Actions</th></tr></thead>
                <tbody>
                  {loading && <tr><td colSpan="8"><div className="groups-empty">Loading brands...</div></td></tr>}
                  {!loading && filteredBrands.map((brand) => (
                    <tr key={brand.brandId}>
                      <td className="invoice-id">BRD-{String(brand.brandId).padStart(3, '0')}</td><td className="group-name-cell">{brand.brandName}</td><td>{brand.chainName}</td><td>{brand.groupName}</td><td>{brand.description || '—'}</td>
                      <td><span className={`badge rounded-pill ${brand.active ? 'group-status-active' : 'group-status-inactive'}`}>{brand.active ? 'Active' : 'Inactive'}</span></td><td className="text-nowrap">{formatDate(brand.createdAt)}</td>
                      <td><div className="group-row-actions"><button type="button" title="View brand" aria-label={`View ${brand.brandName}`} onClick={() => setViewBrand(brand)}><DashboardIcon name="eye" size={16} /><span>View</span></button><button type="button" title="Edit brand" aria-label={`Edit ${brand.brandName}`} onClick={() => openEditModal(brand)}><DashboardIcon name="edit" size={16} /><span>Edit</span></button><button type="button" className="status-action" onClick={() => { setStatusError(''); setConfirmBrand(brand) }}>{brand.active ? 'Deactivate' : 'Activate'}</button></div></td>
                    </tr>
                  ))}
                  {!loading && !filteredBrands.length && <tr><td colSpan="8"><div className="groups-empty">No brands found.</div></td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {formModal && (
        <DashboardModal title={formModal.mode === 'add' ? 'Add Brand' : 'Edit Brand'} onClose={closeFormModal}>
          <form onSubmit={saveBrand} className="group-form" noValidate>
            {errors.api && <div className="alert alert-danger" role="alert">{errors.api}</div>}
            <div><label htmlFor="brand-name">Brand Name <span aria-hidden="true">*</span></label><input id="brand-name" name="name" value={form.name} onChange={updateForm} autoFocus aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'brand-name-error' : undefined} placeholder="Enter brand name" />{errors.name && <span className="field-error" id="brand-name-error">{errors.name}</span>}</div>
            <div><label htmlFor="brand-chain">Chain <span aria-hidden="true">*</span></label><select id="brand-chain" name="chainId" value={form.chainId} onChange={updateForm} aria-invalid={Boolean(errors.chainId)} aria-describedby={errors.chainId ? 'brand-chain-error' : undefined}><option value="">Select chain</option>{formChains.map((chain) => <option value={chain.chainId} key={chain.chainId}>{chain.chainName}</option>)}</select>{errors.chainId && <span className="field-error" id="brand-chain-error">{errors.chainId}</span>}</div>
            {selectedChain && <div className="related-group"><span>Related Client Group</span><strong>{selectedChain.groupName}</strong></div>}
            <div><label htmlFor="brand-description">Description</label><textarea id="brand-description" name="description" value={form.description} onChange={updateForm} rows="3" placeholder="Add a short description" /></div>
            <div><label htmlFor="brand-status">Status</label><select id="brand-status" name="status" value={form.status} onChange={updateForm}><option>Active</option><option>Inactive</option></select></div>
            <div className="modal-actions"><button className="modal-cancel" type="button" onClick={closeFormModal} disabled={saving}>Cancel</button><button className="btn-codeb-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Brand'}</button></div>
          </form>
        </DashboardModal>
      )}

      {viewBrand && (
        <DashboardModal title="Brand Details" onClose={() => setViewBrand(null)}>
          <dl className="group-details"><div><dt>Brand ID</dt><dd>BRD-{String(viewBrand.brandId).padStart(3, '0')}</dd></div><div><dt>Brand Name</dt><dd>{viewBrand.brandName}</dd></div><div><dt>Chain</dt><dd>{viewBrand.chainName}</dd></div><div><dt>Client Group</dt><dd>{viewBrand.groupName}</dd></div><div><dt>Description</dt><dd>{viewBrand.description || '—'}</dd></div><div><dt>Status</dt><dd><span className={`badge rounded-pill ${viewBrand.active ? 'group-status-active' : 'group-status-inactive'}`}>{viewBrand.active ? 'Active' : 'Inactive'}</span></dd></div><div><dt>Created Date</dt><dd>{formatDate(viewBrand.createdAt)}</dd></div><div><dt>Updated Date</dt><dd>{formatDate(viewBrand.updatedAt)}</dd></div></dl>
          <div className="modal-actions"><button className="btn-codeb-primary" type="button" onClick={() => setViewBrand(null)}>Close</button></div>
        </DashboardModal>
      )}

      {confirmBrand && (
        <DashboardModal title={`${confirmBrand.active ? 'Deactivate' : 'Activate'} Brand`} onClose={() => { if (!changingStatus) setConfirmBrand(null) }} compact>
          {statusError && <div className="alert alert-danger" role="alert">{statusError}</div>}
          <p className="confirm-message">Are you sure you want to {confirmBrand.active ? 'deactivate' : 'activate'} <strong>{confirmBrand.brandName}</strong>?</p>
          <div className="modal-actions"><button className="modal-cancel" type="button" onClick={() => setConfirmBrand(null)} disabled={changingStatus}>Cancel</button><button className={confirmBrand.active ? 'modal-danger' : 'btn-codeb-primary'} type="button" onClick={changeStatus} disabled={changingStatus}>{changingStatus ? 'Updating...' : confirmBrand.active ? 'Deactivate' : 'Activate'}</button></div>
        </DashboardModal>
      )}
    </div>
  )
}

export default Brands
