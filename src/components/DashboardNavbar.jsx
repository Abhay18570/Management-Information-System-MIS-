import ThemeToggle from './ThemeToggle.jsx'
import { useEffect, useState } from 'react'
import DashboardIcon from './DashboardIcon.jsx'
import { getStoredUser } from '../utils/authStorage.js'

function DashboardNavbar({ onMenuClick, title = 'Dashboard', subtitle = 'Overview of your business activity', children }) {
  const user = getStoredUser()
  const userName = user?.fullName || 'Sales User'
  const [navCollapsed, setNavCollapsed] = useState(() => document.documentElement.classList.contains('dashboard-nav-collapsed'))

  useEffect(() => {
    const syncCollapsedState = (event) => setNavCollapsed(event.detail.collapsed)
    window.addEventListener('codeb-sidebar-toggle', syncCollapsedState)
    return () => window.removeEventListener('codeb-sidebar-toggle', syncCollapsedState)
  }, [])

  const handleNavigationToggle = () => {
    if (window.matchMedia('(max-width: 991.98px)').matches) {
      onMenuClick()
      return
    }

    const collapsed = document.documentElement.classList.toggle('dashboard-nav-collapsed')
    setNavCollapsed(collapsed)
    window.dispatchEvent(new CustomEvent('codeb-sidebar-toggle', { detail: { collapsed } }))
  }
  return (
    <header className="dashboard-navbar">
      <div className="dashboard-title-group">
        <button className="dashboard-menu-button" type="button" onClick={handleNavigationToggle} aria-label={navCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!navCollapsed}><DashboardIcon name="menu" /></button>
        <div><h1>{title}</h1><p>{subtitle}</p></div>
      </div>
      <div className="dashboard-navbar-actions">
        {children}
        <ThemeToggle />
        <label className="dashboard-search"><DashboardIcon name="search" size={17} /><span className="visually-hidden">Search dashboard</span><input type="search" placeholder="Search" /></label>
        <button className="dashboard-action-button" type="button" aria-label="Notifications"><DashboardIcon name="bell" size={19} /><span className="notification-dot" /></button>
        <div className="dashboard-user"><span className="user-avatar"><DashboardIcon name="profile" size={18} /></span><span className="user-name">{userName}</span></div>
      </div>
    </header>
  )
}

export default DashboardNavbar
