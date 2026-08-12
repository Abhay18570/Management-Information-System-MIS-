import { useEffect, useMemo, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import DashboardIcon from '../components/DashboardIcon.jsx'
import DashboardModal from '../components/DashboardModal.jsx'
import StatCard from '../components/StatCard.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

const INVOICE_STATUSES = ['DRAFT', 'GENERATED', 'SENT', 'OVERDUE', 'CANCELLED']
const PAYMENT_STATUSES = ['UNPAID', 'PARTIALLY_PAID', 'PAID']
const INVOICE_STATUS_LABELS = { DRAFT: 'Draft', GENERATED: 'Generated', SENT: 'Sent', OVERDUE: 'Overdue', CANCELLED: 'Cancelled' }
const PAYMENT_STATUS_LABELS = { UNPAID: 'Unpaid', PARTIALLY_PAID: 'Partially Paid', PAID: 'Paid' }
const currencyFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
const formatCurrency = (value) => currencyFormatter.format(Number(value) || 0)
const formatInvoiceStatus = (status) => INVOICE_STATUS_LABELS[status] || status
const formatPaymentStatus = (status) => PAYMENT_STATUS_LABELS[status] || status
const statusClass = (status) => String(status || '').toLowerCase().replaceAll('_', '-')
const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value.includes('T') ? value : `${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function getInvoiceErrorMessage(error) {
  const message = getApiErrorMessage(error)
  if (message !== 'Something went wrong. Please try again.') return message
  if (error.response?.status === 404) return 'The requested invoice or estimate was not found.'
  if (error.response?.status === 409) return 'An invoice already exists for this estimate or the requested action is not allowed.'
  if (error.response?.status >= 500) return 'The server could not complete the request. Please try again.'
  return message
}

function defaultDates() {
  const invoiceDate = new Date()
  const dueDate = new Date(invoiceDate)
  dueDate.setDate(dueDate.getDate() + 14)
  const toInputDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  return { invoiceDate: toInputDate(invoiceDate), dueDate: toInputDate(dueDate) }
}

function Invoices() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [invoices, setInvoices] = useState([])
  const [estimates, setEstimates] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [clientFilter, setClientFilter] = useState('All Clients')
  const [formModal, setFormModal] = useState(null)
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [viewInvoice, setViewInvoice] = useState(null)
  const [workflow, setWorkflow] = useState(null)
  const [workflowError, setWorkflowError] = useState('')
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const loadInvoices = async (signal) => {
    const response = await api.get('/invoices', { signal })
    setInvoices(Array.isArray(response.data) ? response.data : [])
  }

  useEffect(() => {
    const controller = new AbortController()
    const loadPageData = async () => {
      setLoadError('')
      try {
        const [invoicesResponse, estimatesResponse] = await Promise.all([
          api.get('/invoices', { signal: controller.signal }),
          api.get('/estimates', { signal: controller.signal }),
        ])
        setInvoices(Array.isArray(invoicesResponse.data) ? invoicesResponse.data : [])
        setEstimates(Array.isArray(estimatesResponse.data) ? estimatesResponse.data : [])
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load invoices and estimates.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadPageData()
    return () => controller.abort()
  }, [])

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase()
    return invoices.filter((invoice) => {
      const matchesSearch = !query || [invoice.invoiceNumber, invoice.clientName, invoice.organizationName, invoice.estimateNumber].some((value) => (value || '').toLowerCase().includes(query))
      return matchesSearch && (paymentFilter === 'All' || invoice.paymentStatus === paymentFilter) && (statusFilter === 'All' || invoice.invoiceStatus === statusFilter) && (clientFilter === 'All Clients' || invoice.clientId === Number(clientFilter))
    })
  }, [invoices, search, paymentFilter, statusFilter, clientFilter])

  const paidCount = invoices.filter((invoice) => invoice.paymentStatus === 'PAID').length
  const pendingCount = invoices.filter((invoice) => invoice.paymentStatus !== 'PAID' && invoice.invoiceStatus !== 'CANCELLED').length
  const outstanding = invoices.filter((invoice) => invoice.invoiceStatus !== 'CANCELLED').reduce((sum, invoice) => sum + (Number(invoice.balanceAmount) || 0), 0)
  const invoicedEstimateIds = new Set(invoices.map((invoice) => invoice.estimateId))
  const availableEstimates = estimates.filter((estimate) => estimate.status === 'APPROVED' && !invoicedEstimateIds.has(estimate.estimateId))
  const selectedEstimate = form ? estimates.find((estimate) => estimate.estimateId === Number(form.estimateId)) : null
  const clients = Array.from(new Map(invoices.map((invoice) => [invoice.clientId, { clientId: invoice.clientId, label: `${invoice.clientName}${invoice.organizationName ? ` - ${invoice.organizationName}` : ''}` }])).values())

  const openCreateModal = () => {
    setForm({ invoiceNumber: '', estimateId: '', ...defaultDates(), invoiceStatus: 'DRAFT' })
    setErrors({}); setFormModal({ mode: 'add' })
  }
  const openEditModal = (invoice) => { setForm({ invoiceNumber: invoice.invoiceNumber, estimateId: String(invoice.estimateId), invoiceDate: invoice.invoiceDate, dueDate: invoice.dueDate, invoiceStatus: invoice.invoiceStatus }); setErrors({}); setFormModal({ mode: 'edit', invoiceId: invoice.invoiceId }) }
  const closeFormModal = () => { if (saving) return; setFormModal(null); setForm(null); setErrors({}) }
  const updateField = ({ target: { name, value } }) => { setForm((current) => ({ ...current, [name]: value })); if (errors[name] || errors.api) setErrors((current) => ({ ...current, [name]: '', api: '' })) }

  const saveInvoice = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!form.estimateId) nextErrors.estimateId = 'Approved estimate is required.'
    if (!form.invoiceDate) nextErrors.invoiceDate = 'Invoice date is required.'
    if (!form.dueDate) nextErrors.dueDate = 'Due date is required.'
    else if (form.invoiceDate && form.dueDate < form.invoiceDate) nextErrors.dueDate = 'Due date cannot be earlier than invoice date.'
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return }

    setSaving(true)
    const body = { estimateId: Number(form.estimateId), invoiceDate: form.invoiceDate, dueDate: form.dueDate, invoiceStatus: 'DRAFT' }
    try {
      if (formModal.mode === 'edit') await api.put(`/invoices/${formModal.invoiceId}`, body)
      else await api.post('/invoices', body)
      await loadInvoices()
      setFormModal(null)
      setForm(null)
    } catch (error) {
      setErrors((current) => ({ ...current, api: getInvoiceErrorMessage(error) }))
    } finally {
      setSaving(false)
    }
  }

  const requestWorkflow = (invoice, action, nextStatus) => { setWorkflowError(''); setWorkflow({ invoice, action, nextStatus }) }
  const confirmWorkflow = async () => {
    setWorkflowError('')
    setUpdatingStatus(true)
    try {
      await api.patch(`/invoices/${workflow.invoice.invoiceId}/status`, { status: workflow.nextStatus })
      await loadInvoices()
      setWorkflow(null)
    } catch (error) {
      setWorkflowError(getInvoiceErrorMessage(error))
    } finally {
      setUpdatingStatus(false)
    }
  }
  const workflowMessage = workflow ? workflow.action === 'Generate' ? `Generate invoice ${workflow.invoice.invoiceNumber}?` : workflow.action === 'Mark as Sent' ? `Mark invoice ${workflow.invoice.invoiceNumber} as sent?` : `Cancel invoice ${workflow.invoice.invoiceNumber}?` : ''

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="Invoices" subtitle="Create and manage client invoices."><button className="btn-codeb-primary groups-add-button" type="button" onClick={openCreateModal}><DashboardIcon name="plus" size={17} /> Create Invoice</button></DashboardNavbar>
        <main className="dashboard-content groups-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          <section className="estimate-summary-grid" aria-label="Invoice summary"><StatCard title="Total Invoices" value={String(invoices.length)} icon="invoice" /><StatCard title="Paid Invoices" value={String(paidCount)} icon="check" /><StatCard title="Pending Invoices" value={String(pendingCount)} icon="inactive" /><StatCard title="Outstanding Amount" value={formatCurrency(outstanding)} icon="payment" /></section>
          <section className="dashboard-panel groups-panel">
            <div className="groups-toolbar invoice-toolbar"><label className="groups-search"><DashboardIcon name="search" size={17} /><span className="visually-hidden">Search invoices</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search invoices..." /></label><div className="invoice-filter-grid"><FilterSelect label="Payment status" value={paymentFilter} onChange={setPaymentFilter} options={[{ value: 'All', label: 'All' }, ...PAYMENT_STATUSES.map((status) => ({ value: status, label: formatPaymentStatus(status) }))]} /><FilterSelect label="Invoice status" value={statusFilter} onChange={setStatusFilter} options={[{ value: 'All', label: 'All' }, ...INVOICE_STATUSES.map((status) => ({ value: status, label: formatInvoiceStatus(status) }))]} /><FilterSelect label="Client" value={clientFilter} onChange={setClientFilter} options={[{ value: 'All Clients', label: 'All Clients' }, ...clients.map((client) => ({ value: client.clientId, label: client.label }))]} /></div></div>
            <div className="table-responsive"><table className="table dashboard-table invoices-table align-middle mb-0"><thead><tr><th>Invoice No.</th><th>Client</th><th>Estimate No.</th><th>Invoice Date</th><th>Due Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Payment Status</th><th>Invoice Status</th><th className="text-end">Actions</th></tr></thead><tbody>
              {loading && <tr><td colSpan="11"><div className="groups-empty">Loading invoices...</div></td></tr>}
              {!loading && filteredInvoices.map((invoice) => <tr key={invoice.invoiceId}><td className="invoice-id">{invoice.invoiceNumber}</td><td className="group-name-cell">{invoice.clientName}</td><td className="reference-cell">{invoice.estimateNumber}</td><td className="text-nowrap">{formatDate(invoice.invoiceDate)}</td><td className="text-nowrap">{formatDate(invoice.dueDate)}</td><td className="money-cell total-money">{formatCurrency(invoice.totalAmount)}</td><td className="money-cell">{formatCurrency(invoice.paidAmount)}</td><td className="money-cell">{formatCurrency(invoice.balanceAmount)}</td><td><span className={`badge rounded-pill payment-status payment-status-${statusClass(invoice.paymentStatus)}`}>{formatPaymentStatus(invoice.paymentStatus)}</span></td><td><span className={`badge rounded-pill invoice-status invoice-status-${statusClass(invoice.invoiceStatus)}`}>{formatInvoiceStatus(invoice.invoiceStatus)}</span></td><td><div className="group-row-actions invoice-actions"><button type="button" onClick={() => setViewInvoice(invoice)}><DashboardIcon name="eye" size={16} /><span>View</span></button>{invoice.invoiceStatus === 'DRAFT' && <button type="button" onClick={() => openEditModal(invoice)}><DashboardIcon name="edit" size={16} /><span>Edit</span></button>}{invoice.invoiceStatus === 'DRAFT' && <button type="button" className="workflow-action" onClick={() => requestWorkflow(invoice, 'Generate', 'GENERATED')}>Generate</button>}{invoice.invoiceStatus === 'GENERATED' && <button type="button" className="workflow-action" onClick={() => requestWorkflow(invoice, 'Mark as Sent', 'SENT')}>Mark as Sent</button>}{invoice.paymentStatus !== 'PAID' && invoice.invoiceStatus !== 'CANCELLED' && <button type="button" className="workflow-reject" onClick={() => requestWorkflow(invoice, 'Cancel', 'CANCELLED')}>Cancel</button>}</div></td></tr>)}
              {!loading && !filteredInvoices.length && <tr><td colSpan="11"><div className="groups-empty">No invoices found.</div></td></tr>}
            </tbody></table></div>
          </section>
        </main>
      </div>

      {formModal && form && <DashboardModal title={formModal.mode === 'add' ? 'Create Invoice' : `Edit ${form.invoiceNumber}`} onClose={closeFormModal} large><form className="estimate-form invoice-form" onSubmit={saveInvoice} noValidate>{errors.api && <div className="alert alert-danger" role="alert">{errors.api}</div>}<section className="estimate-form-section"><h3>Invoice Information</h3><div className="estimate-info-grid"><FormField label="Invoice Number" id="invoice-number"><input id="invoice-number" value={form.invoiceNumber} placeholder="Generated on save" readOnly /></FormField><FormField label="Approved Estimate" id="approved-estimate" error={errors.estimateId} required><select id="approved-estimate" name="estimateId" value={form.estimateId} onChange={updateField} disabled={formModal.mode === 'edit'} aria-invalid={Boolean(errors.estimateId)}><option value="">Select approved estimate</option>{(formModal.mode === 'edit' && selectedEstimate ? [selectedEstimate] : availableEstimates).map((estimate) => <option value={estimate.estimateId} key={estimate.estimateId}>{estimate.estimateNumber} - {estimate.clientName} - {formatCurrency(estimate.totalAmount)}</option>)}</select></FormField><FormField label="Client" id="invoice-client"><input id="invoice-client" value={selectedEstimate?.clientName || ''} placeholder="Select an approved estimate" readOnly /></FormField><FormField label="Organization" id="invoice-organization"><input id="invoice-organization" value={selectedEstimate?.organizationName || ''} placeholder="Select an approved estimate" readOnly /></FormField><FormField label="Invoice Date" id="invoice-date" error={errors.invoiceDate} required><input id="invoice-date" name="invoiceDate" type="date" value={form.invoiceDate} onChange={updateField} aria-invalid={Boolean(errors.invoiceDate)} /></FormField><FormField label="Due Date" id="invoice-due-date" error={errors.dueDate} required><input id="invoice-due-date" name="dueDate" type="date" value={form.dueDate} onChange={updateField} aria-invalid={Boolean(errors.dueDate)} /></FormField><FormField label="Invoice Status" id="invoice-form-status"><select id="invoice-form-status" name="invoiceStatus" value={form.invoiceStatus} disabled><option value={form.invoiceStatus}>{formatInvoiceStatus(form.invoiceStatus)}</option></select></FormField></div></section>
        <section className="estimate-form-section"><div className="estimate-items-heading"><div><h3>Invoice Items</h3><p>Items are copied from the selected approved estimate.</p></div></div>{selectedEstimate ? <><div className="reference-cell mb-3">Estimate: {selectedEstimate.estimateNumber}</div><div className="table-responsive"><table className="table estimate-view-table invoice-form-items"><thead><tr><th>Description</th><th>Quantity</th><th>Rate</th><th>Amount</th></tr></thead><tbody>{selectedEstimate.items.map((item, index) => <tr key={item.itemId || index}><td>{item.description}</td><td>{item.quantity}</td><td>{formatCurrency(item.rate)}</td><td>{formatCurrency(item.amount)}</td></tr>)}</tbody></table></div><InvoiceTotals invoice={{ ...selectedEstimate, paidAmount: 0, balanceAmount: selectedEstimate.totalAmount }} compact /></> : <div className="invoice-form-empty">Select an approved estimate to preview its items and totals.</div>}</section><div className="modal-actions estimate-form-actions"><button className="modal-cancel" type="button" onClick={closeFormModal} disabled={saving}>Cancel</button><button className="btn-codeb-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : formModal.mode === 'add' ? 'Create Invoice' : 'Save Changes'}</button></div></form></DashboardModal>}

      {viewInvoice && <DashboardModal title="Invoice Details" onClose={() => setViewInvoice(null)} large><article className="invoice-document"><header className="invoice-document-header"><div><span className="invoice-company">CODE-B</span><h2>TAX INVOICE</h2></div><div className="invoice-document-number"><span>Invoice Number</span><strong>{viewInvoice.invoiceNumber}</strong></div></header><div className="invoice-document-status"><span className={`badge rounded-pill invoice-status invoice-status-${statusClass(viewInvoice.invoiceStatus)}`}>{formatInvoiceStatus(viewInvoice.invoiceStatus)}</span><span className={`badge rounded-pill payment-status payment-status-${statusClass(viewInvoice.paymentStatus)}`}>{formatPaymentStatus(viewInvoice.paymentStatus)}</span></div><div className="invoice-document-grid"><section><h3>Client Details</h3><strong>{viewInvoice.clientName}</strong><p>{viewInvoice.organizationName || '—'}</p><p>{viewInvoice.email || '—'}</p><p>{viewInvoice.phone || '—'}</p><p>{viewInvoice.address || '—'}</p><p>GST: {viewInvoice.gstNumber || '—'}</p></section><section><h3>Invoice Details</h3><dl><div><dt>Invoice Date</dt><dd>{formatDate(viewInvoice.invoiceDate)}</dd></div><div><dt>Due Date</dt><dd>{formatDate(viewInvoice.dueDate)}</dd></div><div><dt>Estimate Reference</dt><dd>{viewInvoice.estimateNumber}</dd></div><div><dt>Created Date</dt><dd>{formatDate(viewInvoice.createdAt)}</dd></div><div><dt>Updated Date</dt><dd>{formatDate(viewInvoice.updatedAt)}</dd></div></dl></section></div><div className="table-responsive"><table className="table estimate-view-table invoice-view-items"><thead><tr><th>Description</th><th>Quantity</th><th>Rate</th><th>Amount</th></tr></thead><tbody>{viewInvoice.items.map((item, index) => <tr key={item.itemId || index}><td>{item.description}</td><td>{item.quantity}</td><td>{formatCurrency(item.rate)}</td><td>{formatCurrency(item.amount)}</td></tr>)}</tbody></table></div><InvoiceTotals invoice={viewInvoice} /></article><div className="modal-actions invoice-view-actions"><button className="modal-cancel" type="button" onClick={() => window.print()}>Print Invoice</button><button className="btn-codeb-primary" type="button" onClick={() => setViewInvoice(null)}>Close</button></div></DashboardModal>}

      {workflow && <DashboardModal title={`${workflow.action} Invoice`} onClose={() => { if (!updatingStatus) setWorkflow(null) }} compact>{workflowError && <div className="alert alert-danger" role="alert">{workflowError}</div>}<p className="confirm-message">{workflowMessage}</p><div className="modal-actions"><button className="modal-cancel" type="button" onClick={() => setWorkflow(null)} disabled={updatingStatus}>Cancel</button><button className={workflow.action === 'Cancel' ? 'modal-danger' : 'btn-codeb-primary'} type="button" onClick={confirmWorkflow} disabled={updatingStatus}>{updatingStatus ? 'Updating...' : workflow.action}</button></div></DashboardModal>}
    </div>
  )
}

function FilterSelect({ label, value, onChange, options }) {
  return <label className="groups-filter"><span className="visually-hidden">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label>
}

function FormField({ label, id, error, required = false, children }) {
  return <div className="estimate-form-field"><label htmlFor={id}>{label}{required && <> <span aria-hidden="true">*</span></>}</label>{children}{error && <span className="field-error">{error}</span>}</div>
}

function InvoiceTotals({ invoice, compact = false }) {
  return <div className={`invoice-totals ${compact ? 'invoice-totals-compact' : ''}`}><div><span>Subtotal</span><strong>{formatCurrency(invoice.subtotal)}</strong></div><div><span>GST ({invoice.gstPercentage}%)</span><strong>{formatCurrency(invoice.gstAmount)}</strong></div><div className="invoice-grand-total"><span>Grand Total</span><strong>{formatCurrency(invoice.totalAmount)}</strong></div><div><span>Paid Amount</span><strong>{formatCurrency(invoice.paidAmount)}</strong></div><div className="invoice-balance"><span>Balance Amount</span><strong>{formatCurrency(invoice.balanceAmount)}</strong></div></div>
}

export default Invoices
