import '../public-pages.css'
import Navbar from '../components/Navbar.jsx'
import Hero from '../components/Hero.jsx'
import Features from '../components/Features.jsx'
import About from '../components/About.jsx'
import CallToAction from '../components/CallToAction.jsx'
import Footer from '../components/Footer.jsx'

function LandingPage() {
  return <div className="public-landing"><Navbar /><main><Hero /><Features /><About /><CallToAction /></main><Footer /></div>
}

export default LandingPage
