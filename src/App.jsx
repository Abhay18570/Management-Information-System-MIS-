import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ClientGroups from './pages/ClientGroups.jsx'
import Chains from './pages/Chains.jsx'
import Brands from './pages/Brands.jsx'
import Subzones from './pages/Subzones.jsx'
import Clients from './pages/Clients.jsx'
import Estimates from './pages/Estimates.jsx'
import Invoices from './pages/Invoices.jsx'
import Payments from './pages/Payments.jsx'
import Reports from './pages/Reports.jsx'
import Profile from './pages/Profile.jsx'
import Settings from './pages/Settings.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/groups" element={<ClientGroups />} />
          <Route path="/chains" element={<Chains />} />
          <Route path="/brands" element={<Brands />} />
          <Route path="/subzones" element={<Subzones />} />
          <Route path="/clients" element={<Clients />} />
          <Route path="/estimates" element={<Estimates />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
