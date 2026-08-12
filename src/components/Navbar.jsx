import { useState } from 'react'
import { Link } from 'react-router-dom'

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Features', href: '#features' },
  { label: 'About', href: '#about' },
]

function Navbar() {
  const [expanded, setExpanded] = useState(false)
  const closeMenu = () => setExpanded(false)

  return (
    <nav className="codeb-navbar navbar navbar-expand-lg py-3">
      <div className="container-xl d-flex align-items-center justify-content-between">
        <a className="codeb-brand navbar-brand m-0" href="#home" onClick={closeMenu}>
          <span className="codeb-brand-mark">CB</span>
          <span>Code-B<span className="codeb-brand-sub">MIS &amp; Invoicing</span></span>
        </a>

        <button className="navbar-toggler border-0 shadow-none" type="button" aria-controls="codebNavContent" aria-expanded={expanded} aria-label="Toggle navigation" onClick={() => setExpanded((value) => !value)}>
          <span className="navbar-toggler-icon" />
        </button>

        <div className={`collapse navbar-collapse flex-grow-0 ${expanded ? 'show' : ''}`} id="codebNavContent">
          <ul className="navbar-nav align-items-lg-center gap-lg-1 mb-3 mb-lg-0 mt-3 mt-lg-0">
            {NAV_LINKS.map((link) => (
              <li className="nav-item" key={link.href}>
                <a className="codeb-nav-link nav-link" href={link.href} onClick={closeMenu}>{link.label}</a>
              </li>
            ))}
          </ul>
          <div className="nav-actions ms-lg-4">
            <Link to="/login" className="btn-codeb-outline" onClick={closeMenu}>Login</Link>
            <Link to="/register" className="btn-codeb-primary" onClick={closeMenu}>Register</Link>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
