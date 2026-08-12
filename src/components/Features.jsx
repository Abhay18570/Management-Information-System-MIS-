const FEATURES = [
  { icon: 'clients', title: 'Client Management', desc: 'Keep every client record organized and easy to access.' },
  { icon: 'estimate', title: 'Estimate Management', desc: 'Create and manage professional estimates in minutes.' },
  { icon: 'invoice', title: 'Invoice Management', desc: 'Generate clear, accurate invoices from one workspace.' },
  { icon: 'payment', title: 'Payment Tracking', desc: 'Stay updated on pending and completed payments.' },
]

function FeatureIcon({ type }) {
  const paths = {
    clients: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    estimate: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h6" /></>,
    invoice: <><path d="M6 2h12a2 2 0 0 1 2 2v18l-4-2-4 2-4-2-4 2V4a2 2 0 0 1 2-2z" /><path d="M8 7h8M8 11h8M8 15h4" /></>,
    payment: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M7 15h2" /></>,
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[type]}</svg>
}

function Features() {
  return (
    <section className="section section-tint" id="features">
      <div className="container-xl">
        <div className="section-head text-center mx-auto">
          <span className="eyebrow">Core Features</span>
          <h2>Everything you need to stay organized</h2>
        </div>
        <div className="row g-4">
          {FEATURES.map((feature) => (
            <div className="col-sm-6 col-lg-3" key={feature.title}>
              <article className="feature-card">
                <div className="feature-icon"><FeatureIcon type={feature.icon} /></div>
                <h3>{feature.title}</h3>
                <p>{feature.desc}</p>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Features
