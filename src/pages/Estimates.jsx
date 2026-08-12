import { useEffect, useMemo, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import DashboardIcon from '../components/DashboardIcon.jsx'
import DashboardModal from '../components/DashboardModal.jsx'
import StatCard from '../components/StatCard.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

const STATUSES = ['DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'EXPIRED']
const STATUS_LABELS = { DRAFT: 'Draft', SENT: 'Sent', APPROVED: 'Approved', REJECTED: 'Rejected', EXPIRED: 'Expired' }
const currencyFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
const formatCurrency = (value) => currencyFormatter.format(Number(value) || 0)
const formatStatus = (status) => STATUS_LABELS[status] || status
const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value.includes('T') ? value : `${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function getEstimateErrorMessage(error) {
  const message = getApiErrorMessage(error)
  if (message !== 'Something went wrong. Please try again.') return message
  if (error.response?.status === 404) return 'The requested estimate or client was not found.'
  if (error.response?.status === 409) return 'The estimate could not be changed in its current state.'
  if (error.response?.status >= 500) return 'The server could not complete the request. Please try again.'
  return message
}

function defaultDates() {
  const estimateDate = new Date()
  const validUntil = new Date(estimateDate)
  validUntil.setDate(validUntil.getDate() + 14)
  const toInputDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  return { estimateDate: toInputDate(estimateDate), validUntil: toInputDate(validUntil) }
}

function calculateTotals(items, gstPercentage) {
  const subtotal = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.rate) || 0), 0)
  const gstAmount = subtotal * (Number(gstPercentage) || 0) / 100
  return { subtotal, gstAmount, totalAmount: subtotal + gstAmount }
}

function Estimates() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [estimates, setEstimates] = useState([])
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [clientFilter, setClientFilter] = useState('All Clients')
  const [formModal, setFormModal] = useState(null)
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [viewEstimate, setViewEstimate] = useState(null)
  const [workflow, setWorkflow] = useState(null)
  const [workflowError, setWorkflowError] = useState('')
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const loadEstimates = async (signal) => {
    const response = await api.get('/estimates', { signal })
    setEstimates(Array.isArray(response.data) ? response.data : [])
  }

  useEffect(() => {
    const controller = new AbortController()
    const loadPageData = async () => {
      setLoadError('')
      try {
        const [estimatesResponse, clientsResponse] = await Promise.all([
          api.get('/estimates', { signal: controller.signal }),
          api.get('/clients', { signal: controller.signal }),
        ])
        setEstimates(Array.isArray(estimatesResponse.data) ? estimatesResponse.data : [])
        setClients(Array.isArray(clientsResponse.data) ? clientsResponse.data : [])
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load estimates and clients.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadPageData()
    return () => controller.abort()
  }, [])

  const filteredEstimates = useMemo(() => {
    const query = search.trim().toLowerCase()
    return estimates.filter((estimate) => (!query || estimate.estimateNumber.toLowerCase().includes(query) || estimate.clientName.toLowerCase().includes(query) || (estimate.organizationName || '').toLowerCase().includes(query)) && (statusFilter === 'All Status' || estimate.status === statusFilter) && (clientFilter === 'All Clients' || estimate.clientId === Number(clientFilter)))
  }, [estimates, search, statusFilter, clientFilter])

  const approvedCount = estimates.filter((estimate) => estimate.status === 'APPROVED').length
  const draftCount = estimates.filter((estimate) => estimate.status === 'DRAFT').length
  const totalEstimateValue = estimates.reduce((sum, estimate) => sum + (Number(estimate.totalAmount) || 0), 0)
  const formTotals = form ? calculateTotals(form.items, form.gstPercentage) : { subtotal: 0, gstAmount: 0, totalAmount: 0 }
  const formClients = clients.filter((client) => client.active || (formModal?.mode === 'edit' && client.clientId === Number(form?.clientId)))

  const openCreateModal = () => {
    setForm({ estimateNumber: '', clientId: '', ...defaultDates(), status: 'DRAFT', gstPercentage: 18, items: [{ key: 1, description: '', quantity: 1, rate: 0 }] })
    setErrors({}); setFormModal({ mode: 'add' })
  }

  const openEditModal = (estimate) => {
    setForm({ estimateNumber: estimate.estimateNumber, clientId: String(estimate.clientId), estimateDate: estimate.estimateDate, validUntil: estimate.validUntil, status: estimate.status, gstPercentage: estimate.gstPercentage, items: estimate.items.map((item, index) => ({ key: index + 1, description: item.description, quantity: item.quantity, rate: item.rate })) })
    setErrors({}); setFormModal({ mode: 'edit', estimateId: estimate.estimateId })
  }

  const closeFormModal = () => { if (saving) return; setFormModal(null); setForm(null); setErrors({}) }
  const updateField = ({ target: { name, value } }) => { setForm((current) => ({ ...current, [name]: value })); if (errors[name] || errors.api) setErrors((current) => ({ ...current, [name]: '', api: '' })) }
  const updateItem = (key, field, value) => {
    setForm((current) => ({ ...current, items: current.items.map((item) => item.key === key ? { ...item, [field]: value } : item) }))
    if (errors.items?.[key]?.[field] || errors.api) setErrors((current) => ({ ...current, api: '', items: { ...current.items, [key]: { ...current.items?.[key], [field]: '' } } }))
  }
  const addItem = () => { const nextKey = form.items.length ? Math.max(...form.items.map((item) => item.key)) + 1 : 1; setForm((current) => ({ ...current, items: [...current.items, { key: nextKey, description: '', quantity: 1, rate: 0 }] })); setErrors((current) => ({ ...current, itemsGeneral: '', api: '' })) }
  const removeItem = (key) => setForm((current) => ({ ...current, items: current.items.filter((item) => item.key !== key) }))

  const saveEstimate = async (event) => {
    event.preventDefault()
    const nextErrors = { items: {} }
    if (!form.clientId) nextErrors.clientId = 'Client is required.'
    if (!form.estimateDate) nextErrors.estimateDate = 'Estimate date is required.'
    if (!form.validUntil) nextErrors.validUntil = 'Valid until date is required.'
    else if (form.estimateDate && form.validUntil < form.estimateDate) nextErrors.validUntil = 'Valid until cannot be earlier than estimate date.'
    if (!form.items.length) nextErrors.itemsGeneral = 'Add at least one estimate item.'
    form.items.forEach((item) => {
      const itemErrors = {}
      if (!item.description.trim()) itemErrors.description = 'Description is required.'
      if (!(Number(item.quantity) > 0)) itemErrors.quantity = 'Must be greater than 0.'
      if (item.rate === '' || Number(item.rate) < 0) itemErrors.rate = 'Must be 0 or more.'
      if (Object.keys(itemErrors).length) nextErrors.items[item.key] = itemErrors
    })
    if (nextErrors.clientId || nextErrors.estimateDate || nextErrors.validUntil || nextErrors.itemsGeneral || Object.keys(nextErrors.items).length) { setErrors(nextErrors); return }

    setSaving(true)
    const body = { clientId: Number(form.clientId), estimateDate: form.estimateDate, validUntil: form.validUntil, gstPercentage: Number(form.gstPercentage) || 0, status: formModal.mode === 'add' ? 'DRAFT' : form.status, items: form.items.map((item) => ({ description: item.description.trim(), quantity: Number(item.quantity), rate: Number(item.rate) })) }
    try {
      if (formModal.mode === 'edit') await api.put(`/estimates/${formModal.estimateId}`, body)
      else await api.post('/estimates', body)
      await loadEstimates()
      setFormModal(null)
      setForm(null)
    } catch (error) {
      setErrors((current) => ({ ...current, api: getEstimateErrorMessage(error) }))
    } finally {
      setSaving(false)
    }
  }

  const confirmWorkflow = async () => {
    setWorkflowError('')
    setUpdatingStatus(true)
    try {
      await api.patch(`/estimates/${workflow.estimate.estimateId}/status`, { status: workflow.nextStatus })
      await loadEstimates()
      setWorkflow(null)
    } catch (error) {
      setWorkflowError(getEstimateErrorMessage(error))
    } finally {
      setUpdatingStatus(false)
    }
  }
  const requestWorkflow = (estimate, nextStatus) => { setWorkflowError(''); setWorkflow({ estimate, nextStatus, verb: nextStatus === 'SENT' ? 'Mark as Sent' : nextStatus === 'APPROVED' ? 'Approve' : 'Reject' }) }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="Estimates" subtitle="Create and manage client estimates and quotations."><button className="btn-codeb-primary groups-add-button" type="button" onClick={openCreateModal}><DashboardIcon name="plus" size={17} /> Create Estimate</button></DashboardNavbar>
        <main className="dashboard-content groups-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          <section className="estimate-summary-grid" aria-label="Estimate summary"><StatCard title="Total Estimates" value={String(estimates.length)} icon="estimate" /><StatCard title="Draft" value={String(draftCount)} icon="edit" /><StatCard title="Approved" value={String(approvedCount)} icon="check" /><StatCard title="Total Estimate Value" value={formatCurrency(totalEstimateValue)} icon="payment" /></section>
          <section className="dashboard-panel groups-panel">
            <div className="groups-toolbar chains-toolbar"><label className="groups-search"><DashboardIcon name="search" size={17} /><span className="visually-hidden">Search estimates</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search estimates..." /></label><div className="chains-filter-group"><label className="groups-filter"><span className="visually-hidden">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All Status</option>{STATUSES.map((status) => <option value={status} key={status}>{formatStatus(status)}</option>)}</select></label><label className="groups-filter"><span className="visually-hidden">Filter by client</span><select value={clientFilter} onChange={(event) => setClientFilter(event.target.value)}><option>All Clients</option>{clients.map((client) => <option value={client.clientId} key={client.clientId}>{client.clientName}{client.organizationName ? ` - ${client.organizationName}` : ''}</option>)}</select></label></div></div>
            <div className="table-responsive"><table className="table dashboard-table estimates-table align-middle mb-0"><thead><tr><th>Estimate No.</th><th>Client</th><th>Estimate Date</th><th>Valid Until</th><th>Amount</th><th>GST</th><th>Total Amount</th><th>Status</th><th className="text-end">Actions</th></tr></thead><tbody>
              {loading && <tr><td colSpan="9"><div className="groups-empty">Loading estimates...</div></td></tr>}
              {!loading && filteredEstimates.map((estimate) => <tr key={estimate.estimateId}><td className="invoice-id">{estimate.estimateNumber}</td><td className="group-name-cell">{estimate.clientName}</td><td className="text-nowrap">{formatDate(estimate.estimateDate)}</td><td className="text-nowrap">{formatDate(estimate.validUntil)}</td><td className="money-cell">{formatCurrency(estimate.subtotal)}</td><td className="money-cell">{formatCurrency(estimate.gstAmount)}</td><td className="money-cell total-money">{formatCurrency(estimate.totalAmount)}</td><td><span className={`badge rounded-pill estimate-status estimate-status-${estimate.status.toLowerCase()}`}>{formatStatus(estimate.status)}</span></td><td><div className="group-row-actions estimate-actions"><button type="button" onClick={() => setViewEstimate(estimate)}><DashboardIcon name="eye" size={16} /><span>View</span></button>{['DRAFT', 'SENT'].includes(estimate.status) && <button type="button" onClick={() => openEditModal(estimate)}><DashboardIcon name="edit" size={16} /><span>Edit</span></button>}{estimate.status === 'DRAFT' && <button type="button" className="workflow-action" onClick={() => requestWorkflow(estimate, 'SENT')}>Mark as Sent</button>}{estimate.status === 'SENT' && <><button type="button" className="workflow-action" onClick={() => requestWorkflow(estimate, 'APPROVED')}>Approve</button><button type="button" className="workflow-reject" onClick={() => requestWorkflow(estimate, 'REJECTED')}>Reject</button></>}</div></td></tr>)}
              {!loading && !filteredEstimates.length && <tr><td colSpan="9"><div className="groups-empty">No estimates found.</div></td></tr>}
            </tbody></table></div>
          </section>
        </main>
      </div>

      {formModal && form && <DashboardModal title={formModal.mode === 'add' ? 'Create Estimate' : `Edit ${form.estimateNumber}`} onClose={closeFormModal} large><form className="estimate-form" onSubmit={saveEstimate} noValidate>
        {errors.api && <div className="alert alert-danger" role="alert">{errors.api}</div>}
        <section className="estimate-form-section"><h3>Estimate Information</h3><div className="estimate-info-grid"><FormField label="Estimate Number" id="estimate-number"><input id="estimate-number" value={form.estimateNumber} placeholder="Generated on save" readOnly /></FormField><FormField label="Client" id="estimate-client" error={errors.clientId} required><select id="estimate-client" name="clientId" value={form.clientId} onChange={updateField} aria-invalid={Boolean(errors.clientId)}><option value="">Select client</option>{formClients.map((client) => <option value={client.clientId} key={client.clientId}>{client.clientName}{client.organizationName ? ` - ${client.organizationName}` : ''}</option>)}</select></FormField><FormField label="Estimate Date" id="estimate-date" error={errors.estimateDate} required><input id="estimate-date" name="estimateDate" type="date" value={form.estimateDate} onChange={updateField} aria-invalid={Boolean(errors.estimateDate)} /></FormField><FormField label="Valid Until" id="valid-until" error={errors.validUntil} required><input id="valid-until" name="validUntil" type="date" value={form.validUntil} onChange={updateField} aria-invalid={Boolean(errors.validUntil)} /></FormField><FormField label="Status" id="estimate-status"><select id="estimate-status" name="status" value={form.status} disabled><option value={form.status}>{formatStatus(form.status)}</option></select></FormField></div></section>
        <section className="estimate-form-section"><div className="estimate-items-heading"><div><h3>Estimate Items</h3><p>Add products or services included in this quotation.</p></div><button type="button" className="estimate-add-item" onClick={addItem}><DashboardIcon name="plus" size={15} /> Add Item</button></div>{errors.itemsGeneral && <div className="estimate-general-error">{errors.itemsGeneral}</div>}<div className="table-responsive"><table className="table estimate-items-table mb-0"><thead><tr><th>Description</th><th>Quantity</th><th>Rate</th><th>Amount</th><th><span className="visually-hidden">Remove</span></th></tr></thead><tbody>{form.items.map((item) => { const itemErrors = errors.items?.[item.key] || {}; return <tr key={item.key}><td><input value={item.description} onChange={(event) => updateItem(item.key, 'description', event.target.value)} placeholder="Item description" aria-invalid={Boolean(itemErrors.description)} />{itemErrors.description && <span className="field-error">{itemErrors.description}</span>}</td><td><input type="number" min="0" step="1" value={item.quantity} onChange={(event) => updateItem(item.key, 'quantity', event.target.value)} aria-invalid={Boolean(itemErrors.quantity)} />{itemErrors.quantity && <span className="field-error">{itemErrors.quantity}</span>}</td><td><input type="number" min="0" step="0.01" value={item.rate} onChange={(event) => updateItem(item.key, 'rate', event.target.value)} aria-invalid={Boolean(itemErrors.rate)} />{itemErrors.rate && <span className="field-error">{itemErrors.rate}</span>}</td><td className="item-calculated-amount">{formatCurrency((Number(item.quantity) || 0) * (Number(item.rate) || 0))}</td><td><button type="button" className="remove-item-button" onClick={() => removeItem(item.key)} aria-label={`Remove ${item.description || 'item'}`}><DashboardIcon name="close" size={16} /></button></td></tr> })}</tbody></table></div></section>
        <section className="estimate-totals"><div className="gst-input"><label htmlFor="gst-percentage">GST %</label><input id="gst-percentage" name="gstPercentage" type="number" min="0" step="0.01" value={form.gstPercentage} onChange={updateField} /></div><dl><div><dt>Subtotal</dt><dd>{formatCurrency(formTotals.subtotal)}</dd></div><div><dt>GST ({Number(form.gstPercentage) || 0}%)</dt><dd>{formatCurrency(formTotals.gstAmount)}</dd></div><div className="grand-total"><dt>Grand Total</dt><dd>{formatCurrency(formTotals.totalAmount)}</dd></div></dl></section>
        <div className="modal-actions estimate-form-actions"><button className="modal-cancel" type="button" onClick={closeFormModal} disabled={saving}>Cancel</button><button className="btn-codeb-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Estimate'}</button></div>
      </form></DashboardModal>}

      {viewEstimate && <DashboardModal title="Estimate Details" onClose={() => setViewEstimate(null)} large><div className="estimate-document"><div className="estimate-document-head"><div><span>Estimate Number</span><strong>{viewEstimate.estimateNumber}</strong></div><span className={`badge rounded-pill estimate-status estimate-status-${viewEstimate.status.toLowerCase()}`}>{formatStatus(viewEstimate.status)}</span></div><dl className="estimate-document-meta"><div><dt>Client</dt><dd>{viewEstimate.clientName}</dd></div><div><dt>Organization</dt><dd>{viewEstimate.organizationName || '—'}</dd></div><div><dt>Estimate Date</dt><dd>{formatDate(viewEstimate.estimateDate)}</dd></div><div><dt>Valid Until</dt><dd>{formatDate(viewEstimate.validUntil)}</dd></div><div><dt>Status</dt><dd>{formatStatus(viewEstimate.status)}</dd></div><div><dt>Created By</dt><dd>{viewEstimate.createdByName || '—'}</dd></div><div><dt>Created Date</dt><dd>{formatDate(viewEstimate.createdAt)}</dd></div><div><dt>Updated Date</dt><dd>{formatDate(viewEstimate.updatedAt)}</dd></div></dl><div className="table-responsive"><table className="table estimate-view-table"><thead><tr><th>Description</th><th>Quantity</th><th>Rate</th><th>Amount</th></tr></thead><tbody>{viewEstimate.items.map((item, index) => <tr key={item.itemId || index}><td>{item.description}</td><td>{item.quantity}</td><td>{formatCurrency(item.rate)}</td><td>{formatCurrency(item.amount)}</td></tr>)}</tbody></table></div><div className="estimate-view-totals"><div><span>Subtotal</span><strong>{formatCurrency(viewEstimate.subtotal)}</strong></div><div><span>GST ({viewEstimate.gstPercentage}%)</span><strong>{formatCurrency(viewEstimate.gstAmount)}</strong></div><div><span>Grand Total</span><strong>{formatCurrency(viewEstimate.totalAmount)}</strong></div></div></div><div className="modal-actions"><button className="btn-codeb-primary" type="button" onClick={() => setViewEstimate(null)}>Close</button></div></DashboardModal>}

      {workflow && <DashboardModal title={`${workflow.verb} Estimate`} onClose={() => { if (!updatingStatus) setWorkflow(null) }} compact>{workflowError && <div className="alert alert-danger" role="alert">{workflowError}</div>}<p className="confirm-message">{workflow.nextStatus === 'SENT' ? 'Mark estimate' : `${workflow.verb} estimate`} <strong>{workflow.estimate.estimateNumber}</strong>{workflow.nextStatus === 'SENT' ? ' as sent' : ''}?</p><div className="modal-actions"><button className="modal-cancel" type="button" onClick={() => setWorkflow(null)} disabled={updatingStatus}>Cancel</button><button className={workflow.nextStatus === 'REJECTED' ? 'modal-danger' : 'btn-codeb-primary'} type="button" onClick={confirmWorkflow} disabled={updatingStatus}>{updatingStatus ? 'Updating...' : workflow.verb}</button></div></DashboardModal>}
    </div>
  )
}

function FormField({ label, id, error, required = false, children }) {
  return <div className="estimate-form-field"><label htmlFor={id}>{label}{required && <> <span aria-hidden="true">*</span></>}</label>{children}{error && <span className="field-error">{error}</span>}</div>
}

export default Estimates
