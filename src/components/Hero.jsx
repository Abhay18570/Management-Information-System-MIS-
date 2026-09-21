import { Link } from 'react-router-dom'
import BusinessFlow from './BusinessFlow.jsx'

function Hero() {
  return (
    <header className="hero" id="home">
      <div className="container-xl hero-layout">
        <div className="hero-copy">
          <span className="eyebrow">Smart business management</span>
          <h1>MIS &amp; <span>Invoicing</span><br />System</h1>
          <p className="hero-subtitle">Manage Clients, Estimates, Invoices &amp; Payments — All in One Place.</p>
          <p className="hero-desc">Streamline your business workflow with a centralized system designed for faster billing, organized client management, and clear payment visibility.</p>
          <div className="hero-actions"><Link to="/register" className="btn-codeb-primary">Get Started <span aria-hidden="true">→</span></Link><Link to="/login" className="btn-codeb-outline">Login</Link></div>
          <ul className="hero-benefits"><li>Centralized Management</li><li>Faster Invoicing</li><li>Payment Tracking</li></ul>
        </div>
        <div className="hero-art hero-flow-art"><BusinessFlow /></div>
      </div>
    </header>
  )
}
export default Hero
