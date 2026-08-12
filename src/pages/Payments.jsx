import { useEffect, useMemo, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import DashboardIcon from '../components/DashboardIcon.jsx'
import DashboardModal from '../components/DashboardModal.jsx'
import StatCard from '../components/StatCard.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

const PAYMENT_METHODS = ['UPI', 'BANK_TRANSFER', 'CARD', 'CHEQUE', 'CASH']
const PAYMENT_STATUSES = ['SUCCESS', 'PENDING', 'FAILED']
const METHOD_LABELS = { UPI: 'UPI', BANK_TRANSFER: 'Bank Transfer', CARD: 'Card', CHEQUE: 'Cheque', CASH: 'Cash' }
const STATUS_LABELS = { SUCCESS: 'Success', PENDING: 'Pending', FAILED: 'Failed' }
const INVOICE_PAYMENT_LABELS = { UNPAID: 'Unpaid', PARTIALLY_PAID: 'Partially Paid', PAID: 'Paid' }
const INVOICE_STATUS_LABELS = { DRAFT: 'Draft', GENERATED: 'Generated', SENT: 'Sent', OVERDUE: 'Overdue', CANCELLED: 'Cancelled' }
const currencyFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
const formatCurrency = (value) => currencyFormatter.format(Number(value) || 0)
const formatMethod = (method) => METHOD_LABELS[method] || method
const formatStatus = (status) => STATUS_LABELS[status] || status
const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value.includes('T') ? value : `${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
const today = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const emptyForm = () => ({ invoiceId: '', amount: '', paymentDate: today(), paymentMethod: '', transactionReference: '', paymentStatus: 'SUCCESS', remarks: '' })

function getPaymentErrorMessage(error) {
  const message = getApiErrorMessage(error)
  if (message !== 'Something went wrong. Please try again.') return message
  if (error.response?.status === 404) return 'The requested payment or invoice was not found.'
  if (error.response?.status === 409) return 'The invoice cannot accept this payment or the payment can no longer be edited.'
  if (error.response?.status >= 500) return 'The server could not complete the request. Please try again.'
  return message
}

function Payments() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [invoices, setInvoices] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [methodFilter, setMethodFilter] = useState('All Methods')
  const [statusFilter, setStatusFilter] = useState('All')
  const [clientFilter, setClientFilter] = useState('All Clients')
  const [formModal, setFormModal] = useState(null)
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [viewPayment, setViewPayment] = useState(null)

  const loadPageData = async (signal) => {
    const [paymentsResponse, invoicesResponse] = await Promise.all([
      api.get('/payments', { signal }),
      api.get('/invoices', { signal }),
    ])
    setPayments(Array.isArray(paymentsResponse.data) ? paymentsResponse.data : [])
    setInvoices(Array.isArray(invoicesResponse.data) ? invoicesResponse.data : [])
  }

  useEffect(() => {
    const controller = new AbortController()
    const loadInitialData = async () => {
      setLoadError('')
      try {
        await loadPageData(controller.signal)
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load payments and invoices.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadInitialData()
    return () => controller.abort()
  }, [])

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase()
    return payments.filter((payment) => {
      const matchesSearch = !query || [String(payment.paymentId), `PAY-${String(payment.paymentId).padStart(4, '0')}`, payment.invoiceNumber, payment.clientName, payment.organizationName, payment.transactionReference].some((value) => (value || '').toLowerCase().includes(query))
      return matchesSearch && (methodFilter === 'All Methods' || payment.paymentMethod === methodFilter) && (statusFilter === 'All' || payment.paymentStatus === statusFilter) && (clientFilter === 'All Clients' || payment.clientId === Number(clientFilter))
    })
  }, [payments, search, methodFilter, statusFilter, clientFilter])

  const availableInvoices = invoices.filter((invoice) => invoice.invoiceStatus !== 'CANCELLED' && Number(invoice.balanceAmount) > 0 && invoice.paymentStatus !== 'PAID')
  const selectedInvoice = form ? invoices.find((invoice) => invoice.invoiceId === Number(form.invoiceId)) : null
  const amountReceived = payments.filter((payment) => payment.paymentStatus === 'SUCCESS').reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0)
  const pendingAmount = invoices.filter((invoice) => invoice.invoiceStatus !== 'CANCELLED').reduce((sum, invoice) => sum + (Number(invoice.balanceAmount) || 0), 0)
  const fullyPaidCount = invoices.filter((invoice) => invoice.paymentStatus === 'PAID').length
  const clientOptions = Array.from(new Map(payments.map((payment) => [payment.clientId, { value: payment.clientId, label: `${payment.clientName}${payment.organizationName ? ` - ${payment.organizationName}` : ''}` }])).values())

  const openRecordModal = () => { setForm(emptyForm()); setErrors({}); setFormModal({ mode: 'add' }) }
  const openEditModal = (payment) => { setForm({ invoiceId: String(payment.invoiceId), amount: String(payment.amount), paymentDate: payment.paymentDate, paymentMethod: payment.paymentMethod, transactionReference: payment.transactionReference || '', paymentStatus: payment.paymentStatus, remarks: payment.remarks || '' }); setErrors({}); setFormModal({ mode: 'edit', paymentId: payment.paymentId }) }
  const closeFormModal = () => { if (saving) return; setFormModal(null); setForm(null); setErrors({}) }
  const updateField = ({ target: { name, value } }) => { setForm((current) => ({ ...current, [name]: value })); if (errors[name] || errors.api) setErrors((current) => ({ ...current, [name]: '', api: '' })) }

  const validateForm = () => {
    const nextErrors = {}
    const amount = Number(form.amount)
    if (!form.invoiceId) nextErrors.invoiceId = 'Invoice is required.'
    if (!form.amount || !(amount > 0)) nextErrors.amount = 'Payment amount must be greater than 0.'
    else if (selectedInvoice && amount > selectedInvoice.balanceAmount) nextErrors.amount = 'Payment amount cannot exceed the outstanding balance.'
    if (!form.paymentDate) nextErrors.paymentDate = 'Payment date is required.'
    if (!form.paymentMethod) nextErrors.paymentMethod = 'Payment method is required.'
    if (form.paymentMethod && form.paymentMethod !== 'CASH' && !form.transactionReference.trim()) nextErrors.transactionReference = 'Transaction reference is required for this payment method.'
    return nextErrors
  }

  const savePayment = async (event) => {
    event.preventDefault()
    const nextErrors = validateForm()
    if (Object.keys(nextErrors).length) { setErrors(nextErrors); return }
    setSaving(true)
    const body = { invoiceId: Number(form.invoiceId), paymentDate: form.paymentDate, amount: Number(form.amount), paymentMethod: form.paymentMethod, transactionReference: form.transactionReference.trim(), paymentStatus: form.paymentStatus, remarks: form.remarks.trim() }
    try {
      if (formModal.mode === 'edit') await api.put(`/payments/${formModal.paymentId}`, body)
      else await api.post('/payments', body)
      await loadPageData()
      setFormModal(null)
      setForm(null)
    } catch (error) {
      setErrors((current) => ({ ...current, api: getPaymentErrorMessage(error) }))
    } finally {
      setSaving(false)
    }
  }

  const invoiceChoices = formModal?.mode === 'edit' && selectedInvoice ? [selectedInvoice] : availableInvoices

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="Payments" subtitle="Record and track payments received against invoices."><button className="btn-codeb-primary groups-add-button" type="button" onClick={openRecordModal}><DashboardIcon name="plus" size={17} /> Record Payment</button></DashboardNavbar>
        <main className="dashboard-content groups-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          <section className="estimate-summary-grid" aria-label="Payment summary"><StatCard title="Total Payments" value={String(payments.length)} icon="payment" /><StatCard title="Amount Received" value={formatCurrency(amountReceived)} icon="check" /><StatCard title="Pending Amount" value={formatCurrency(pendingAmount)} icon="inactive" /><StatCard title="Fully Paid Invoices" value={String(fullyPaidCount)} icon="invoice" /></section>
          <section className="dashboard-panel groups-panel">
            <div className="groups-toolbar invoice-toolbar"><label className="groups-search"><DashboardIcon name="search" size={17} /><span className="visually-hidden">Search payments</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search payments..." /></label><div className="invoice-filter-grid"><FilterSelect label="Payment method" value={methodFilter} onChange={setMethodFilter} options={[{ value: 'All Methods', label: 'All Methods' }, ...PAYMENT_METHODS.map((method) => ({ value: method, label: formatMethod(method) }))]} /><FilterSelect label="Payment status" value={statusFilter} onChange={setStatusFilter} options={[{ value: 'All', label: 'All' }, ...PAYMENT_STATUSES.map((status) => ({ value: status, label: formatStatus(status) }))]} /><FilterSelect label="Client" value={clientFilter} onChange={setClientFilter} options={[{ value: 'All Clients', label: 'All Clients' }, ...clientOptions]} /></div></div>
            <div className="table-responsive"><table className="table dashboard-table payments-table align-middle mb-0"><thead><tr><th>Payment ID</th><th>Invoice No.</th><th>Client</th><th>Payment Date</th><th>Amount</th><th>Payment Method</th><th>Transaction Reference</th><th>Status</th><th className="text-end">Actions</th></tr></thead><tbody>
              {loading && <tr><td colSpan="9"><div className="groups-empty">Loading payments...</div></td></tr>}
              {!loading && filteredPayments.map((payment) => <tr key={payment.paymentId}><td className="invoice-id">PAY-{String(payment.paymentId).padStart(4, '0')}</td><td className="reference-cell">{payment.invoiceNumber}</td><td className="group-name-cell">{payment.clientName}</td><td className="text-nowrap">{formatDate(payment.paymentDate)}</td><td className="money-cell total-money">{formatCurrency(payment.amount)}</td><td>{formatMethod(payment.paymentMethod)}</td><td className="transaction-cell">{payment.transactionReference || '—'}</td><td><span className={`badge rounded-pill payment-record-status payment-record-status-${payment.paymentStatus.toLowerCase()}`}>{formatStatus(payment.paymentStatus)}</span></td><td><div className="group-row-actions"><button type="button" onClick={() => setViewPayment(payment)}><DashboardIcon name="eye" size={16} /><span>View</span></button>{payment.paymentStatus === 'PENDING' && <button type="button" onClick={() => openEditModal(payment)}><DashboardIcon name="edit" size={16} /><span>Edit</span></button>}</div></td></tr>)}
              {!loading && !filteredPayments.length && <tr><td colSpan="9"><div className="groups-empty">No payments found.</div></td></tr>}
            </tbody></table></div>
          </section>
        </main>
      </div>

      {formModal && form && <DashboardModal title={formModal.mode === 'add' ? 'Record Payment' : `Edit PAY-${String(formModal.paymentId).padStart(4, '0')}`} onClose={closeFormModal} wide><form className="group-form payment-form" onSubmit={savePayment} noValidate>{errors.api && <div className="alert alert-danger payment-form-full" role="alert">{errors.api}</div>}<div className="payment-form-full"><label htmlFor="payment-invoice">Invoice <span aria-hidden="true">*</span></label><select id="payment-invoice" name="invoiceId" value={form.invoiceId} onChange={updateField} disabled={formModal.mode === 'edit'} aria-invalid={Boolean(errors.invoiceId)}><option value="">Select invoice</option>{invoiceChoices.map((invoice) => <option value={invoice.invoiceId} key={invoice.invoiceId}>{invoice.invoiceNumber} - {invoice.clientName} - Balance {formatCurrency(invoice.balanceAmount)}</option>)}</select>{errors.invoiceId && <span className="field-error">{errors.invoiceId}</span>}</div>
        <ReadOnlyField label="Client" value={selectedInvoice?.clientName || 'Select an invoice'} /><ReadOnlyField label="Organization" value={selectedInvoice?.organizationName || '—'} /><ReadOnlyField label="Invoice Total" value={selectedInvoice ? formatCurrency(selectedInvoice.totalAmount) : '—'} /><ReadOnlyField label="Already Paid" value={selectedInvoice ? formatCurrency(selectedInvoice.paidAmount) : '—'} /><ReadOnlyField label="Current Balance" value={selectedInvoice ? formatCurrency(selectedInvoice.balanceAmount) : '—'} highlight /><ReadOnlyField label="Invoice Payment Status" value={selectedInvoice ? INVOICE_PAYMENT_LABELS[selectedInvoice.paymentStatus] || selectedInvoice.paymentStatus : '—'} />
        <FormInput id="payment-amount" label="Payment Amount" name="amount" type="number" min="0" step="0.01" value={form.amount} onChange={updateField} error={errors.amount} placeholder="Enter amount" required /><FormInput id="payment-date" label="Payment Date" name="paymentDate" type="date" value={form.paymentDate} onChange={updateField} error={errors.paymentDate} required />
        <FormSelect id="payment-method" label="Payment Method" name="paymentMethod" value={form.paymentMethod} onChange={updateField} error={errors.paymentMethod} placeholder="Select payment method" options={PAYMENT_METHODS.map((method) => ({ value: method, label: formatMethod(method) }))} required /><FormInput id="transaction-reference" label="Transaction Reference" name="transactionReference" value={form.transactionReference} onChange={updateField} error={errors.transactionReference} placeholder={form.paymentMethod === 'CASH' ? 'Optional for cash' : 'Enter reference'} required={form.paymentMethod !== 'CASH'} />
        <FormSelect id="payment-status" label="Payment Status" name="paymentStatus" value={form.paymentStatus} onChange={updateField} options={PAYMENT_STATUSES.map((status) => ({ value: status, label: formatStatus(status) }))} /><div className="payment-form-full"><label htmlFor="payment-remarks">Remarks</label><textarea id="payment-remarks" name="remarks" value={form.remarks} onChange={updateField} rows="3" placeholder="Add payment notes" /></div><div className="modal-actions payment-form-full"><button className="modal-cancel" type="button" onClick={closeFormModal} disabled={saving}>Cancel</button><button className="btn-codeb-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : formModal.mode === 'add' ? 'Record Payment' : 'Save Payment'}</button></div></form></DashboardModal>}

      {viewPayment && <DashboardModal title="Payment Details" onClose={() => setViewPayment(null)} wide><div className="payment-detail-head"><span className="payment-detail-number">PAY-{String(viewPayment.paymentId).padStart(4, '0')}</span><span className={`badge rounded-pill payment-record-status payment-record-status-${viewPayment.paymentStatus.toLowerCase()}`}>{formatStatus(viewPayment.paymentStatus)}</span></div><dl className="group-details client-details payment-details">{[['Payment ID', viewPayment.paymentId], ['Invoice Number', viewPayment.invoiceNumber], ['Client', viewPayment.clientName], ['Organization', viewPayment.organizationName || '—'], ['Payment Date', formatDate(viewPayment.paymentDate)], ['Payment Amount', formatCurrency(viewPayment.amount)], ['Payment Method', formatMethod(viewPayment.paymentMethod)], ['Transaction Reference', viewPayment.transactionReference || '—'], ['Payment Status', formatStatus(viewPayment.paymentStatus)], ['Remarks', viewPayment.remarks || '—'], ['Invoice Total', formatCurrency(viewPayment.invoiceTotalAmount)], ['Total Paid', formatCurrency(viewPayment.invoicePaidAmount)], ['Remaining Balance', formatCurrency(viewPayment.invoiceBalanceAmount)], ['Invoice Payment Status', INVOICE_PAYMENT_LABELS[viewPayment.invoicePaymentStatus] || viewPayment.invoicePaymentStatus], ['Invoice Status', INVOICE_STATUS_LABELS[viewPayment.invoiceStatus] || viewPayment.invoiceStatus], ['Created Date', formatDate(viewPayment.createdAt)], ['Updated Date', formatDate(viewPayment.updatedAt)]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="modal-actions"><button className="btn-codeb-primary" type="button" onClick={() => setViewPayment(null)}>Close</button></div></DashboardModal>}
    </div>
  )
}

function FilterSelect({ label, value, onChange, options }) {
  return <label className="groups-filter"><span className="visually-hidden">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label>
}

function ReadOnlyField({ label, value, highlight = false }) {
  return <div className={`payment-readonly ${highlight ? 'payment-readonly-highlight' : ''}`}><span>{label}</span><strong>{value}</strong></div>
}

function FormInput({ id, label, name, value, onChange, error, required = false, ...inputProps }) {
  return <div><label htmlFor={id}>{label}{required && <> <span aria-hidden="true">*</span></>}</label><input id={id} name={name} value={value} onChange={onChange} aria-invalid={Boolean(error)} {...inputProps} />{error && <span className="field-error">{error}</span>}</div>
}

function FormSelect({ id, label, name, value, onChange, error, options, placeholder, required = false }) {
  return <div><label htmlFor={id}>{label}{required && <> <span aria-hidden="true">*</span></>}</label><select id={id} name={name} value={value} onChange={onChange} aria-invalid={Boolean(error)}>{placeholder && <option value="">{placeholder}</option>}{options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select>{error && <span className="field-error">{error}</span>}</div>
}

export default Payments
