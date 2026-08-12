import DashboardIcon from './DashboardIcon.jsx'

function StatCard({ title, value, icon }) {
  return (
    <article className="stat-card">
      <span className="stat-card-icon"><DashboardIcon name={icon} size={21} /></span>
      <div><p>{title}</p><strong>{value}</strong></div>
    </article>
  )
}

export default StatCard
