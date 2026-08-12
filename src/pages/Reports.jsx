import { useEffect, useMemo, useState } from 'react'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import StatCard from '../components/StatCard.jsx'
import api, { getApiErrorMessage } from '../services/api.js'

const REPORT_TYPES = ['Overview', 'Invoice Report', 'Payment Report', 'Estimate Report', 'Client Report']
const REPORT_ENDPOINTS = { 'Invoice Report': '/reports/invoices', 'Payment Report': '/reports/payments', 'Estimate Report': '/reports/estimates', 'Client Report': '/reports/clients' }
const INVOICE_LABELS = { DRAFT: 'Draft', GENERATED: 'Generated', SENT: 'Sent', OVERDUE: 'Overdue', CANCELLED: 'Cancelled' }
const PAYMENT_LABELS = { UNPAID: 'Unpaid', PARTIALLY_PAID: 'Partially Paid', PAID: 'Paid' }
const RECORD_LABELS = { SUCCESS: 'Success', PENDING: 'Pending', FAILED: 'Failed' }
const ESTIMATE_LABELS = { DRAFT: 'Draft', SENT: 'Sent', APPROVED: 'Approved', REJECTED: 'Rejected', EXPIRED: 'Expired' }
const METHOD_LABELS = { BANK_TRANSFER: 'Bank Transfer', UPI: 'UPI', CARD: 'Card', CHEQUE: 'Cheque', CASH: 'Cash' }
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const currencyFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
const formatCurrency = (value) => currencyFormatter.format(Number(value) || 0)
const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(String(value).includes('T') ? value : `${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
const withinDates = (date, fromDate, toDate) => !date || ((!fromDate || date >= fromDate) && (!toDate || date <= toDate))
const reportDate = (type, row) => type === 'Invoice Report' ? row.invoiceDate : type === 'Payment Report' ? row.paymentDate : type === 'Estimate Report' ? row.estimateDate : row.createdAt?.slice(0, 10)
const statusLabel = (type, value) => type === 'invoice' ? INVOICE_LABELS[value] || value : type === 'payment' ? PAYMENT_LABELS[value] || value : type === 'record' ? RECORD_LABELS[value] || value : ESTIMATE_LABELS[value] || value

function getReportErrorMessage(error) {
  const message = getApiErrorMessage(error)
  if (message !== 'Something went wrong. Please try again.') return message
  if (error.response?.status >= 500) return 'The server could not load this report. Please try again.'
  return message
}

function normalizeMonthly(data) {
  const rows = Array.isArray(data) ? data : Array.isArray(data?.months) ? data.months : Array.isArray(data?.monthlyData) ? data.monthlyData : []
  return rows.map((row, index) => {
    const rawMonth = row.monthName ?? row.month ?? row.monthNumber ?? index + 1
    const monthNumber = Number(rawMonth)
    const month = Number.isFinite(monthNumber) ? MONTH_NAMES[monthNumber - 1] || String(rawMonth) : String(rawMonth).slice(0, 3)
    return { month, invoiceAmount: Number(row.invoiceAmount ?? row.totalInvoiceAmount ?? row.invoices) || 0, paymentAmount: Number(row.paymentAmount ?? row.totalPaymentAmount ?? row.payments) || 0 }
  })
}

function Reports() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [reportType, setReportType] = useState('Overview')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [appliedDates, setAppliedDates] = useState({ from: '', to: '' })
  const [dateError, setDateError] = useState('')
  const [overview, setOverview] = useState(null)
  const [monthly, setMonthly] = useState([])
  const [datasets, setDatasets] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const year = new Date().getFullYear()

  useEffect(() => {
    const controller = new AbortController()
    const loadReport = async () => {
      setLoading(true)
      setLoadError('')
      try {
        if (reportType === 'Overview') {
          if (!overview) {
            const [overviewResponse, monthlyResponse] = await Promise.all([
              api.get('/reports/overview', { signal: controller.signal }),
              api.get('/reports/monthly', { params: { year }, signal: controller.signal }),
            ])
            setOverview(overviewResponse.data || {})
            setMonthly(normalizeMonthly(monthlyResponse.data))
          }
        } else if (!datasets[reportType]) {
          const response = await api.get(REPORT_ENDPOINTS[reportType], { signal: controller.signal })
          setDatasets((current) => ({ ...current, [reportType]: Array.isArray(response.data) ? response.data : [] }))
        }
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError(getReportErrorMessage(error))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadReport()
    return () => controller.abort()
  }, [reportType, year])

  const visibleRows = useMemo(() => {
    const rows = datasets[reportType] || []
    return rows.filter((row) => withinDates(reportDate(reportType, row), appliedDates.from, appliedDates.to))
  }, [datasets, reportType, appliedDates])

  const applyFilter = (event) => {
    event.preventDefault()
    if (fromDate && toDate && toDate < fromDate) { setDateError('To Date cannot be earlier than From Date.'); return }
    setDateError('')
    setAppliedDates({ from: fromDate, to: toDate })
  }
  const resetFilters = () => { setFromDate(''); setToDate(''); setAppliedDates({ from: '', to: '' }); setReportType('Overview'); setDateError('') }
  const report = buildReport(reportType, visibleRows, overview)

  const exportCsv = () => {
    if (!report.columns || !report.rows.length) return
    const escapeCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csv = [report.columns.map((column) => escapeCell(column.label)).join(','), ...report.rows.map((row) => report.columns.map((column) => escapeCell(column.csv ? column.csv(row) : column.display ? column.display(row) : column.render ? column.render(row) : row[column.key])).join(','))].join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${reportType.toLowerCase().replaceAll(' ', '-')}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} title="Reports" subtitle="View business, invoice, estimate, and payment summaries." />
        <main className="dashboard-content groups-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          <section className="dashboard-panel report-filter-panel">
            <form className="report-filter-form" onSubmit={applyFilter}>
              <div><label htmlFor="report-from">From Date</label><input id="report-from" type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); if (dateError) setDateError('') }} /></div>
              <div><label htmlFor="report-to">To Date</label><input id="report-to" type="date" value={toDate} onChange={(event) => { setToDate(event.target.value); if (dateError) setDateError('') }} aria-invalid={Boolean(dateError)} /></div>
              <div><label htmlFor="report-type">Report Type</label><select id="report-type" value={reportType} onChange={(event) => setReportType(event.target.value)}>{REPORT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></div>
              <div className="report-filter-actions"><button className="btn-codeb-primary" type="submit">Apply Filter</button><button className="modal-cancel" type="button" onClick={resetFilters}>Reset</button></div>
            </form>
            {dateError && <span className="field-error report-date-error">{dateError}</span>}
          </section>

          <div className="report-output-header"><div><h2>{reportType}</h2>{(appliedDates.from || appliedDates.to) && <p>{appliedDates.from ? formatDate(appliedDates.from) : 'Beginning'} — {appliedDates.to ? formatDate(appliedDates.to) : 'Present'}</p>}</div><div className="report-output-actions">{reportType !== 'Overview' && <button type="button" className="report-export-button" onClick={exportCsv} disabled={!report.rows.length}>Export CSV</button>}<button type="button" className="btn-codeb-outline" onClick={() => window.print()}>Print Report</button></div></div>

          <div className="report-print-area">
            <div className="report-print-title"><h1>Code-B MIS — {reportType}</h1><p>{appliedDates.from ? formatDate(appliedDates.from) : 'Beginning'} to {appliedDates.to ? formatDate(appliedDates.to) : 'Present'}</p></div>
            {loading ? <section className="dashboard-panel report-empty">Loading report data...</section> : report.isEmpty ? <section className="dashboard-panel report-empty">No report data found for the selected filters.</section> : <>
              <section className={`report-summary-grid report-summary-${report.summaries.length}`} aria-label={`${reportType} summary`}>{report.summaries.map((summary) => <StatCard key={summary.title} {...summary} />)}</section>
              {reportType === 'Overview' ? <FinancialChart data={monthly} year={year} /> : <ReportTable columns={report.columns} rows={report.rows} />}
            </>}
          </div>
        </main>
      </div>
    </div>
  )
}

function buildReport(type, rows, overview) {
  if (type === 'Invoice Report') {
    return { rows, isEmpty: !rows.length, summaries: [
      { title: 'Total Invoices', value: String(rows.length), icon: 'invoice' },
      { title: 'Paid', value: String(rows.filter((row) => row.paymentStatus === 'PAID').length), icon: 'check' },
      { title: 'Partially Paid', value: String(rows.filter((row) => row.paymentStatus === 'PARTIALLY_PAID').length), icon: 'payment' },
      { title: 'Unpaid', value: String(rows.filter((row) => row.paymentStatus === 'UNPAID').length), icon: 'inactive' },
      { title: 'Total Invoice Value', value: formatCurrency(rows.reduce((sum, row) => sum + (Number(row.totalAmount) || 0), 0)), icon: 'invoice' },
      { title: 'Outstanding Amount', value: formatCurrency(rows.reduce((sum, row) => sum + (Number(row.balanceAmount) || 0), 0)), icon: 'payment' },
    ], columns: [
      { key: 'invoiceNumber', label: 'Invoice No.' }, { key: 'clientName', label: 'Client' }, { key: 'invoiceDate', label: 'Invoice Date', render: (row) => formatDate(row.invoiceDate) }, { key: 'dueDate', label: 'Due Date', render: (row) => formatDate(row.dueDate) }, { key: 'totalAmount', label: 'Total Amount', render: (row) => formatCurrency(row.totalAmount), csv: (row) => row.totalAmount }, { key: 'paidAmount', label: 'Paid Amount', render: (row) => formatCurrency(row.paidAmount), csv: (row) => row.paidAmount }, { key: 'balanceAmount', label: 'Balance Amount', render: (row) => formatCurrency(row.balanceAmount), csv: (row) => row.balanceAmount }, { key: 'paymentStatus', label: 'Payment Status', badge: 'payment', display: (row) => statusLabel('payment', row.paymentStatus) }, { key: 'invoiceStatus', label: 'Invoice Status', badge: 'invoice', display: (row) => statusLabel('invoice', row.invoiceStatus) },
    ] }
  }
  if (type === 'Payment Report') {
    return { rows, isEmpty: !rows.length, summaries: [
      { title: 'Total Payments', value: String(rows.length), icon: 'payment' }, { title: 'Successful Payments', value: String(rows.filter((row) => row.paymentStatus === 'SUCCESS').length), icon: 'check' }, { title: 'Pending Payments', value: String(rows.filter((row) => row.paymentStatus === 'PENDING').length), icon: 'inactive' }, { title: 'Failed Payments', value: String(rows.filter((row) => row.paymentStatus === 'FAILED').length), icon: 'close' }, { title: 'Total Amount Received', value: formatCurrency(rows.filter((row) => row.paymentStatus === 'SUCCESS').reduce((sum, row) => sum + (Number(row.amount) || 0), 0)), icon: 'payment' },
    ], columns: [
      { key: 'paymentId', label: 'Payment ID', render: (row) => `PAY-${String(row.paymentId).padStart(4, '0')}` }, { key: 'invoiceNumber', label: 'Invoice No.' }, { key: 'clientName', label: 'Client' }, { key: 'paymentDate', label: 'Payment Date', render: (row) => formatDate(row.paymentDate) }, { key: 'amount', label: 'Amount', render: (row) => formatCurrency(row.amount), csv: (row) => row.amount }, { key: 'paymentMethod', label: 'Payment Method', display: (row) => METHOD_LABELS[row.paymentMethod] || row.paymentMethod }, { key: 'paymentStatus', label: 'Payment Status', badge: 'record', display: (row) => statusLabel('record', row.paymentStatus) },
    ] }
  }
  if (type === 'Estimate Report') {
    return { rows, isEmpty: !rows.length, summaries: [
      { title: 'Total Estimates', value: String(rows.length), icon: 'estimate' }, { title: 'Draft', value: String(rows.filter((row) => row.status === 'DRAFT').length), icon: 'edit' }, { title: 'Sent', value: String(rows.filter((row) => row.status === 'SENT').length), icon: 'send' }, { title: 'Approved', value: String(rows.filter((row) => row.status === 'APPROVED').length), icon: 'check' }, { title: 'Rejected', value: String(rows.filter((row) => row.status === 'REJECTED').length), icon: 'close' }, { title: 'Total Estimate Value', value: formatCurrency(rows.reduce((sum, row) => sum + (Number(row.totalAmount) || 0), 0)), icon: 'payment' },
    ], columns: [
      { key: 'estimateNumber', label: 'Estimate No.' }, { key: 'clientName', label: 'Client' }, { key: 'estimateDate', label: 'Estimate Date', render: (row) => formatDate(row.estimateDate) }, { key: 'validUntil', label: 'Valid Until', render: (row) => formatDate(row.validUntil) }, { key: 'totalAmount', label: 'Total Amount', render: (row) => formatCurrency(row.totalAmount), csv: (row) => row.totalAmount }, { key: 'status', label: 'Status', badge: 'estimate', display: (row) => statusLabel('estimate', row.status) },
    ] }
  }
  if (type === 'Client Report') {
    return { rows, isEmpty: !rows.length, summaries: [
      { title: 'Total Clients', value: String(rows.length), icon: 'clients' }, { title: 'Total Invoice Value', value: formatCurrency(rows.reduce((sum, row) => sum + (Number(row.totalInvoiceValue) || 0), 0)), icon: 'invoice' }, { title: 'Total Received', value: formatCurrency(rows.reduce((sum, row) => sum + (Number(row.totalReceived) || 0), 0)), icon: 'payment' }, { title: 'Outstanding Amount', value: formatCurrency(rows.reduce((sum, row) => sum + (Number(row.outstandingAmount) || 0), 0)), icon: 'inactive' },
    ], columns: [
      { key: 'clientId', label: 'Client ID', render: (row) => `CLI-${String(row.clientId).padStart(3, '0')}` }, { key: 'clientName', label: 'Client Name' }, { key: 'organizationName', label: 'Organization' }, { key: 'totalEstimates', label: 'Estimates' }, { key: 'totalInvoices', label: 'Invoices' }, { key: 'totalInvoiceValue', label: 'Invoice Value', render: (row) => formatCurrency(row.totalInvoiceValue), csv: (row) => row.totalInvoiceValue }, { key: 'totalReceived', label: 'Received', render: (row) => formatCurrency(row.totalReceived), csv: (row) => row.totalReceived }, { key: 'outstandingAmount', label: 'Outstanding', render: (row) => formatCurrency(row.outstandingAmount), csv: (row) => row.outstandingAmount },
    ] }
  }
  return { isEmpty: !overview, summaries: overview ? [
    { title: 'Total Clients', value: String(overview.totalClients ?? 0), icon: 'clients' }, { title: 'Total Invoice Value', value: formatCurrency(overview.totalInvoiceValue), icon: 'invoice' }, { title: 'Amount Received', value: formatCurrency(overview.totalAmountReceived), icon: 'payment' }, { title: 'Outstanding Amount', value: formatCurrency(overview.outstandingAmount), icon: 'inactive' },
  ] : [] }
}

function ReportTable({ columns, rows }) {
  return <section className="dashboard-panel report-table-panel"><div className="table-responsive"><table className="table dashboard-table report-table align-middle mb-0"><thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={row.invoiceNumber || row.estimateNumber || row.paymentId || row.clientId || index}>{columns.map((column) => { const displayValue = column.display ? column.display(row) : row[column.key]; return <td key={column.key} className={['totalAmount', 'paidAmount', 'balanceAmount', 'amount', 'totalInvoiceValue', 'totalReceived', 'outstandingAmount'].includes(column.key) ? 'money-cell' : ''}>{column.badge ? <ReportBadge type={column.badge} rawValue={row[column.key]} value={displayValue} /> : column.render ? column.render(row) : displayValue ?? '—'}</td> })}</tr>)}</tbody></table></div></section>
}

function ReportBadge({ type, rawValue, value }) {
  const token = String(rawValue || '').toLowerCase().replaceAll('_', '-')
  const classes = type === 'payment' ? `payment-status payment-status-${token}` : type === 'record' ? `payment-record-status payment-record-status-${token}` : type === 'estimate' ? `estimate-status estimate-status-${token}` : `invoice-status invoice-status-${token}`
  return <span className={`badge rounded-pill ${classes}`}>{value}</span>
}

function FinancialChart({ data, year }) {
  const max = Math.max(1, ...data.flatMap((item) => [item.invoiceAmount, item.paymentAmount]))
  return <section className="dashboard-panel report-chart-panel"><div className="dashboard-section-heading"><div><h2>Monthly Financial Overview</h2><p>Invoice amount compared with payments received in {year}</p></div><div className="report-chart-legend"><span><i className="invoice-legend" />Invoice Amount</span><span><i className="payment-legend" />Payments Received</span></div></div>{data.length ? <div className="report-chart" aria-label="Monthly invoice amount and payment received chart">{data.map((item, index) => <div className="report-chart-month" key={`${item.month}-${index}`}><div className="report-chart-bars"><span className="report-chart-bar invoice-bar" style={{ height: `${item.invoiceAmount / max * 100}%` }} title={`${item.month} invoices: ${formatCurrency(item.invoiceAmount)}`} /><span className="report-chart-bar payment-bar" style={{ height: `${item.paymentAmount / max * 100}%` }} title={`${item.month} payments: ${formatCurrency(item.paymentAmount)}`} /></div><span>{item.month}</span></div>)}</div> : <div className="report-empty">No monthly data found.</div>}</section>
}

export default Reports
