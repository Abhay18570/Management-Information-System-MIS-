import DashboardIcon from './DashboardIcon.jsx'

function DashboardModal({ title, onClose, children, compact = false, wide = false, large = false }) {
  return (
    <div className="codeb-modal-layer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className={`codeb-modal ${compact ? 'codeb-modal-compact' : ''} ${wide ? 'codeb-modal-wide' : ''} ${large ? 'codeb-modal-large' : ''}`} role="dialog" aria-modal="true" aria-labelledby="dashboard-modal-title">
        <header>
          <h2 id="dashboard-modal-title">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close modal"><DashboardIcon name="close" size={19} /></button>
        </header>
        <div className="codeb-modal-body">{children}</div>
      </section>
    </div>
  )
}

export default DashboardModal
