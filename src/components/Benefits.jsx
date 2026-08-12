const BENEFITS = [
  {
    icon: '🗂️',
    title: 'Centralized Client Data',
    desc: 'All client, group, chain and brand details live in one searchable place.',
  },
  {
    icon: '⏱️',
    title: 'Faster Estimate Creation',
    desc: 'Build and send estimates in minutes instead of switching between files.',
  },
  {
    icon: '🧾',
    title: 'Easy Invoice Management',
    desc: 'Turn approved estimates into structured invoices without re-entering data.',
  },
  {
    icon: '💰',
    title: 'Payment Tracking',
    desc: 'Always know what is pending, partially paid, or fully settled.',
  },
  {
    icon: '📈',
    title: 'Better Sales Management',
    desc: 'A clear view of the sales pipeline from estimate to closed invoice.',
  },
  {
    icon: '⚙️',
    title: 'Automated Billing Process',
    desc: 'Cut repetitive manual work with rule-based, automated invoice generation.',
  },
]

function Benefits() {
  return (
    <section className="section section-tint">
      <div className="container-xl">
        <div className="row g-5 align-items-center">
          <div className="col-lg-6">
            <span className="eyebrow">Why Code-B MIS</span>
            <h2 className="mt-3 mb-4" style={{ fontSize: 'clamp(1.7rem, 3vw, 2.35rem)', lineHeight: 1.2 }}>
              Built to remove the busywork from sales and billing
            </h2>

            {BENEFITS.map((benefit) => (
              <div className="benefit-row" key={benefit.title}>
                <span className="benefit-check">{benefit.icon}</span>
                <div>
                  <h4>{benefit.title}</h4>
                  <p>{benefit.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="col-lg-6">
            <div className="benefits-visual">
              <div className="mini-invoice">
                <div className="top">
                  <span>ESTIMATE · EST-0231</span>
                  <span>Approved</span>
                </div>
                <div className="bar"><span style={{ width: '100%' }}></span></div>
              </div>
              <div className="mini-invoice">
                <div className="top">
                  <span>INVOICE · INV-0198</span>
                  <span>Pending</span>
                </div>
                <div className="bar"><span style={{ width: '55%' }}></span></div>
              </div>
              <div className="mini-invoice">
                <div className="top">
                  <span>PAYMENT · PAY-0176</span>
                  <span>Settled</span>
                </div>
                <div className="bar"><span style={{ width: '100%' }}></span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Benefits
