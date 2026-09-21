import ThemeToggle from './ThemeToggle.jsx'
import { Link } from 'react-router-dom'
import InvoicePreview from './InvoicePreview.jsx'
import '../public-pages.css'

function AuthShell({ eyebrow, title, subtitle, children }) {
  return (
    <main className="auth-page public-auth">
      <aside className="auth-brand-panel" aria-label="Code-B MIS and Invoicing">
        <Link className="codeb-brand" to="/"><span className="codeb-brand-mark">CB</span><span>Code-B<span className="codeb-brand-sub">MIS &amp; Invoicing</span></span></Link>
        <div className="auth-brand-content">
          <span className="auth-panel-eyebrow">Your everyday business workspace</span>
          <h2>Manage your business,<br />all in one place.</h2>
          <p>Track clients, estimates, invoices and payments through one streamlined workspace.</p>
          <ul className="auth-benefits"><li>Organized client management</li><li>Faster invoice workflow</li><li>Clear payment tracking</li></ul>
          <div className="auth-preview"><InvoicePreview /></div>
        </div>
        <p className="auth-panel-footer">Clarity at every step. From estimate to payment.</p>
      </aside>
      <div className="auth-form-panel">
        <div className="auth-header-actions"><ThemeToggle /><Link className="auth-home-link" to="/"><span aria-hidden="true">←</span> Back to Home</Link></div>
        <div className="auth-content">
          <section className="auth-card" aria-labelledby="auth-title">
            <span className="auth-eyebrow">{eyebrow}</span><h1 id="auth-title">{title}</h1><p className="auth-subtitle">{subtitle}</p>
            {children}
          </section>
        </div>
        <p className="auth-form-footer">Code-B · MIS &amp; Invoicing</p>
      </div>
    </main>
  )
}
export default AuthShell
