import { Link } from 'react-router-dom'

function AuthShell({ eyebrow, title, subtitle, children }) {
  return (
    <main className="auth-page">
      <div className="auth-topbar container-xl">
        <Link className="codeb-brand" to="/">
          <span className="codeb-brand-mark">CB</span>
          <span>Code-B<span className="codeb-brand-sub">MIS &amp; Invoicing</span></span>
        </Link>
        <Link className="auth-home-link" to="/"><span aria-hidden="true">←</span> Home</Link>
      </div>
      <div className="auth-content container-xl">
        <section className="auth-card" aria-labelledby="auth-title">
          <span className="auth-eyebrow">{eyebrow}</span>
          <h1 id="auth-title">{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
        </section>
      </div>
    </main>
  )
}

export default AuthShell
