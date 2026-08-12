import { Link } from 'react-router-dom'

function Hero() {
  return (
    <header className="hero" id="home">
      <div className="container-xl">
        <div className="row align-items-center gy-5">
          <div className="col-lg-6">
            <div className="hero-copy">
              <h1>MIS &amp; <span>Invoicing</span> System</h1>
              <p className="hero-subtitle">Manage Clients, Estimates, Invoices &amp; Payments — All in One Place.</p>
              <p className="hero-desc">Keep your business workflow organized with one simple system built for faster billing and clearer payment visibility.</p>
              <div className="hero-actions">
                <Link to="/register" className="btn-codeb-primary">Get Started</Link>
                <Link to="/login" className="btn-codeb-outline">Login</Link>
              </div>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="hero-art" aria-label="Invoice dashboard preview">
              <div className="ledger-card">
                <div className="dashboard-strip">
                  <span className="dashboard-dot" /><span className="dashboard-dot" /><span className="dashboard-dot" />
                  <span className="dashboard-label">Invoice overview</span>
                </div>
                <div className="ledger-card-head">
                  <div><h6>Invoice #CB-2026-0148</h6><p>Code-B Business Solutions</p></div>
                  <span className="ledger-status">Paid</span>
                </div>
                <div className="ledger-row"><span className="label"><span className="ledger-bar-track"><span className="ledger-bar-fill" style={{ width: '86%' }} /></span>Estimate Approved</span><span className="amount">₹1,84,000</span></div>
                <div className="ledger-row"><span className="label"><span className="ledger-bar-track"><span className="ledger-bar-fill" style={{ width: '64%' }} /></span>GST @ 18%</span><span className="amount">₹33,120</span></div>
                <div className="ledger-row"><span className="label"><span className="ledger-bar-track"><span className="ledger-bar-fill" style={{ width: '100%' }} /></span>Payment Received</span><span className="amount">₹2,17,120</span></div>
                <div className="ledger-total"><span className="label">Total Settled</span><span className="value">₹2,17,120</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Hero
