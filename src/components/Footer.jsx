import { Link } from 'react-router-dom'

function Footer() {
  return (
    <footer className="codeb-footer company-footer">
      <div className="container-xl">
        <div className="company-footer-main">
          <div className="company-footer-intro">
            <Link to="/" className="company-footer-logo" aria-label="Code-B home">
              <span className="codeb-brand-mark" aria-hidden="true">CB</span>
              <span>Code-B<small>MIS &amp; INVOICING</small></span>
            </Link>
            <p>A connected workspace for your clients, billing, and payments. Bring clarity to the way you manage business.</p>
            <span className="company-footer-tagline">Organized operations. Confident decisions.</span>
          </div>
          <nav className="company-footer-links" aria-labelledby="footer-explore">
            <h2 id="footer-explore">Explore</h2>
            <ul><li><a href="#home">Home</a></li><li><a href="#features">Features</a></li><li><a href="#about">About Code-B</a></li></ul>
          </nav>
          <div className="company-footer-links">
            <h2>Our platform</h2>
            <ul><li>Client management</li><li>Estimates &amp; invoices</li><li>Payment tracking</li><li>Business reporting</li></ul>
          </div>
          <nav className="company-footer-account" aria-labelledby="footer-start">
            <h2 id="footer-start">Your next step</h2>
            <p>Bring your daily business workflow into one place.</p>
            <Link to="/register" className="company-footer-cta">Get started <span aria-hidden="true">↗</span></Link>
            <Link to="/login" className="company-footer-login">Already a member? <span>Login →</span></Link>
          </nav>
        </div>
        <div className="company-footer-bottom">
          <p>© {new Date().getFullYear()} Code-B. All rights reserved.</p>
          <span>MIS &amp; Invoicing System</span>
          <a href="#home">Back to top <span aria-hidden="true">↑</span></a>
        </div>
      </div>
    </footer>
  )
}

export default Footer
