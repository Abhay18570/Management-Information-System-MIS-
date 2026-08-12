import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import DashboardIcon from './DashboardIcon.jsx'
import { clearStoredAuth } from '../utils/authStorage.js'

const GROUPS = [
  { label: '', items: [{ label: 'Dashboard', to: '/dashboard', icon: 'dashboard' }] },
  { label: 'Client Management', items: [
    { label: 'Client Groups', to: '/groups', icon: 'groups' },
    { label: 'Chains', to: '/chains', icon: 'chain' },
    { label: 'Brands', to: '/brands', icon: 'brand' },
    { label: 'Subzones', to: '/subzones', icon: 'location' },
    { label: 'Clients', to: '/clients', icon: 'clients' },
  ] },
  { label: 'Sales', items: [
    { label: 'Estimates', to: '/estimates', icon: 'estimate' },
    { label: 'Invoices', to: '/invoices', icon: 'invoice' },
  ] },
  { label: 'Finance', items: [{ label: 'Payments', to: '/payments', icon: 'payment' }] },
  { label: 'Reports', items: [{ label: 'Reports', to: '/reports', icon: 'report' }] },
  { label: 'Account', items: [
    { label: 'Profile', to: '/profile', icon: 'profile' },
    { label: 'Settings', to: '/settings', icon: 'settings' },
    { label: 'Logout', to: '/login', icon: 'logout' },
  ] },
]

function DashboardSidebar({ open, onClose }) {
  const [collapsed, setCollapsed] = useState(() => document.documentElement.classList.contains('dashboard-nav-collapsed'))

  useEffect(() => {
    const syncCollapsedState = (event) => setCollapsed(event.detail.collapsed)
    window.addEventListener('codeb-sidebar-toggle', syncCollapsedState)
    return () => window.removeEventListener('codeb-sidebar-toggle', syncCollapsedState)
  }, [])

  const toggleDesktopSidebar = () => {
    const nextCollapsed = document.documentElement.classList.toggle('dashboard-nav-collapsed')
    setCollapsed(nextCollapsed)
    window.dispatchEvent(new CustomEvent('codeb-sidebar-toggle', { detail: { collapsed: nextCollapsed } }))
  }

  const handleItemClick = (item) => {
    if (item.icon === 'logout') clearStoredAuth()
    onClose()
  }

  return (
    <>
      <aside className={`dashboard-sidebar ${open ? 'is-open' : ''}`} aria-label="Dashboard navigation">
        <div className="sidebar-brand-row">
          <NavLink className="sidebar-brand" to="/dashboard" onClick={onClose}>
            <span className="codeb-brand-mark">CB</span>
            <span>Code-B MIS<small>Invoicing System</small></span>
          </NavLink>
          <button className="sidebar-collapse-button" type="button" onClick={toggleDesktopSidebar} aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} title={collapsed ? 'Expand navigation' : 'Collapse navigation'}><DashboardIcon name={collapsed ? 'expand' : 'collapse'} size={18} /></button>
          <button className="sidebar-close" type="button" onClick={onClose} aria-label="Close sidebar"><DashboardIcon name="close" /></button>
        </div>
        <nav className="sidebar-nav">
          {GROUPS.map((group, index) => (
            <div className="sidebar-group" key={group.label || index}>
              {group.label && <div className="sidebar-label">{group.label}</div>}
              {group.items.map((item) => (
                <NavLink key={item.to} to={item.to} onClick={() => handleItemClick(item)} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <DashboardIcon name={item.icon} size={18} /><span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      {open && <button className="sidebar-backdrop" type="button" onClick={onClose} aria-label="Close navigation" />}
    </>
  )
}

export default DashboardSidebar
