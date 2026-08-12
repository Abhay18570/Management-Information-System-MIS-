import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardSidebar from '../components/DashboardSidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
import DashboardIcon from '../components/DashboardIcon.jsx'
import StatCard from '../components/StatCard.jsx'
import api from '../services/api.js'

const QUICK_ACTIONS = [
  { label: 'Add Client', to: '/clients', icon: 'clients' },
  { label: 'Create Estimate', to: '/estimates', icon: 'estimate' },
  { label: 'Create Invoice', to: '/invoices', icon: 'invoice' },
  { label: 'Record Payment', to: '/payments', icon: 'payment' },
]

const INVOICE_LABELS = { DRAFT: 'Draft', GENERATED: 'Generated', SENT: 'Sent', OVERDUE: 'Overdue', CANCELLED: 'Cancelled' }
const PAYMENT_LABELS = { UNPAID: 'Unpaid', PARTIALLY_PAID: 'Partially Paid', PAID: 'Paid' }
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const currencyFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
const formatCurrency = (value) => currencyFormatter.format(Number(value) || 0)
const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(String(value).includes('T') ? value : `${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
const statusClass = (status) => String(status || '').toLowerCase().replaceAll('_', '-')

function normalizeMonthly(data) {
  const rows = Array.isArray(data) ? data : Array.isArray(data?.months) ? data.months : Array.isArray(data?.monthlyData) ? data.monthlyData : []
  return rows.map((row, index) => {
    const rawMonth = row.monthName ?? row.month ?? row.monthNumber ?? index + 1
    const monthNumber = Number(rawMonth)
    return {
      month: Number.isFinite(monthNumber) ? MONTH_NAMES[monthNumber - 1] || String(rawMonth) : String(rawMonth).slice(0, 3),
      invoiceAmount: Number(row.invoiceAmount ?? row.totalInvoiceAmount ?? row.invoices) || 0,
      paymentAmount: Number(row.paymentAmount ?? row.totalPaymentAmount ?? row.payments) || 0,
    }
  })
}

function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [overview, setOverview] = useState(null)
  const [monthlyData, setMonthlyData] = useState([])
  const [recentInvoices, setRecentInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const year = new Date().getFullYear()

  useEffect(() => {
    const controller = new AbortController()
    const loadDashboard = async () => {
      setLoadError('')
      try {
        const [overviewResponse, monthlyResponse, invoicesResponse] = await Promise.all([
          api.get('/reports/overview', { signal: controller.signal }),
          api.get('/reports/monthly', { params: { year }, signal: controller.signal }),
          api.get('/invoices', { signal: controller.signal }),
        ])
        const invoices = Array.isArray(invoicesResponse.data) ? invoicesResponse.data : []
        const sortedInvoices = [...invoices].sort((a, b) => {
          const createdDifference = new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
          return createdDifference || (Number(b.invoiceId) || 0) - (Number(a.invoiceId) || 0)
        })
        setOverview(overviewResponse.data || {})
        setMonthlyData(normalizeMonthly(monthlyResponse.data))
        setRecentInvoices(sortedInvoices.slice(0, 5))
      } catch (error) {
        if (error.code !== 'ERR_CANCELED') setLoadError('Unable to load dashboard data.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadDashboard()
    return () => controller.abort()
  }, [year])

  const stats = overview ? [
    { title: 'Total Clients', value: String(overview.totalClients ?? 0), icon: 'clients' },
    { title: 'Total Invoice Value', value: formatCurrency(overview.totalInvoiceValue), icon: 'invoice' },
    { title: 'Amount Received', value: formatCurrency(overview.totalAmountReceived), icon: 'payment' },
    { title: 'Outstanding Amount', value: formatCurrency(overview.outstandingAmount), icon: 'inactive' },
  ] : []
  const chartMax = Math.max(1, ...monthlyData.flatMap((item) => [item.invoiceAmount, item.paymentAmount]))

  return (
    <div className="dashboard-layout">
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="dashboard-content">
          {loadError && <div className="alert alert-danger" role="alert">{loadError}</div>}
          {loading ? <section className="dashboard-panel groups-empty">Loading dashboard data...</section> : <section className="dashboard-stat-grid" aria-label="Dashboard summary">{stats.map((stat) => <StatCard key={stat.title} {...stat} />)}</section>}

          <section className="dashboard-panel quick-actions-panel">
            <div className="dashboard-section-heading"><div><h2>Quick Actions</h2><p>Start a common task</p></div></div>
            <div className="quick-actions-grid">
              {QUICK_ACTIONS.map((action) => (
                <Link className="quick-action" to={action.to} key={action.to}>
                  <DashboardIcon name={action.icon} size={18} /><span>{action.label}</span><span aria-hidden="true" className="quick-arrow">→</span>
                </Link>
              ))}
            </div>
          </section>

          <div className="dashboard-detail-grid">
            <section className="dashboard-panel invoice-panel">
              <div className="dashboard-section-heading"><div><h2>Recent Invoices</h2><p>Latest billing activity</p></div></div>
              <div className="table-responsive">
                <table className="table dashboard-table align-middle mb-0">
                  <thead><tr><th>Invoice ID</th><th>Client</th><th>Date</th><th>Amount</th><th>Payment Status</th><th>Invoice Status</th></tr></thead>
                  <tbody>
                    {loading && <tr><td colSpan="6"><div className="groups-empty">Loading invoices...</div></td></tr>}
                    {!loading && recentInvoices.map((invoice) => (
                      <tr key={invoice.invoiceId}>
                        <td className="invoice-id">{invoice.invoiceNumber}</td><td>{invoice.clientName}</td><td>{formatDate(invoice.invoiceDate)}</td><td className="invoice-amount">{formatCurrency(invoice.totalAmount)}</td>
                        <td><span className={`badge rounded-pill payment-status payment-status-${statusClass(invoice.paymentStatus)}`}>{PAYMENT_LABELS[invoice.paymentStatus] || invoice.paymentStatus}</span></td>
                        <td><span className={`badge rounded-pill invoice-status invoice-status-${statusClass(invoice.invoiceStatus)}`}>{INVOICE_LABELS[invoice.invoiceStatus] || invoice.invoiceStatus}</span></td>
                      </tr>
                    ))}
                    {!loading && !recentInvoices.length && <tr><td colSpan="6"><div className="groups-empty">No recent invoices found.</div></td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="dashboard-panel chart-panel">
              <div className="dashboard-section-heading"><div><h2>Monthly Financial Overview</h2><p>Invoices and payments in {year}</p></div><div className="report-chart-legend"><span><i className="invoice-legend" />Invoices</span><span><i className="payment-legend" />Payments</span></div></div>
              {loading ? <div className="groups-empty">Loading chart...</div> : monthlyData.length ? <div className="report-chart" aria-label="Monthly invoice and payment overview bar chart">
                {monthlyData.map((item, index) => (
                  <div className="report-chart-month" key={`${item.month}-${index}`}>
                    <div className="report-chart-bars"><span className="report-chart-bar invoice-bar" style={{ height: `${item.invoiceAmount / chartMax * 100}%` }} title={`${item.month} invoices: ${formatCurrency(item.invoiceAmount)}`} /><span className="report-chart-bar payment-bar" style={{ height: `${item.paymentAmount / chartMax * 100}%` }} title={`${item.month} payments: ${formatCurrency(item.paymentAmount)}`} /></div>
                    <span>{item.month}</span>
                  </div>
                ))}
              </div> : <div className="groups-empty">No monthly data found.</div>}
            </section>
          </div>
        </main>
      </div>
    </div>
  )
}

export default Dashboard
