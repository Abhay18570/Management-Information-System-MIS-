import DashboardIcon from './DashboardIcon.jsx'

const STEPS = [
  { icon: 'clients', title: 'Clients', detail: 'Every relationship, organized', label: '01', className: 'flow-clients' },
  { icon: 'estimate', title: 'Estimates', detail: 'Turn opportunities into approvals', label: '02', className: 'flow-estimates' },
  { icon: 'invoice', title: 'Invoices', detail: 'Keep every bill on track', label: '03', className: 'flow-invoices' },
  { icon: 'payment', title: 'Payments', detail: 'Know where every payment stands', label: '04', className: 'flow-payments' },
]

export default function BusinessFlow() {
  return (
    <figure className="business-flow" aria-labelledby="business-flow-caption">
      <div className="business-flow-heading"><span className="flow-kicker">CONNECTED WORKSPACE</span><span className="flow-heading-mark" aria-hidden="true"><DashboardIcon name="dashboard" size={18} /></span></div>
      <div className="flow-map">
        <div className="flow-connections" aria-hidden="true" />
        <div className="flow-center"><span className="flow-logo">CB</span><strong>Code-B</strong><span>One workspace.</span></div>
        <ol className="flow-modules">
          {STEPS.map((step) => <li className={`flow-module ${step.className}`} key={step.title}><div className="flow-module-top"><span className="flow-module-icon"><DashboardIcon name={step.icon} size={23} /></span><span className="flow-step">{step.label}</span></div><h2>{step.title}</h2><p>{step.detail}</p></li>)}
        </ol>
      </div>
      <figcaption id="business-flow-caption"><span className="flow-caption-icon" aria-hidden="true">✓</span><div><strong>From first contact to final payment.</strong><span>A clearer view of your entire business.</span></div></figcaption>
    </figure>
  )
}
