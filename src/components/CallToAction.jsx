import { Link } from 'react-router-dom'

function CallToAction() {
  return (
    <section className="section pt-0">
      <div className="container-xl">
        <div className="cta-section">
          <h2>Ready to simplify your invoicing?</h2>
          <div className="cta-actions"><Link to="/register" className="btn-codeb-primary">Get Started</Link></div>
        </div>
      </div>
    </section>
  )
}

export default CallToAction
