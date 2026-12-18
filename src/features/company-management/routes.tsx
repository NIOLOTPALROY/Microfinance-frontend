import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import CapitalContributionsPage from './pages/CapitalContributionsPage'
import CompanyDashboardPage from './pages/ConnectedCompanyDashboardPage'
import { companyManagementNavigation } from './data/companyManagementNavigation'
import './styles/company-management.css'

export default function CompanyManagementRoutes() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div className="company-management-workspace">
      <nav className="company-management-nav" aria-label="Company Management">
        {companyManagementNavigation.map(({ label, path }) => {
          const isActive = location.pathname === path || location.pathname.startsWith(`${path}/`)
          return (
            <button
              type="button"
              key={path}
              className={isActive ? 'is-active' : ''}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => navigate(path)}
            >
              {label}
            </button>
          )
        })}
      </nav>
      <Routes>
        <Route path="/company/dashboard" element={<CompanyDashboardPage />} />
        <Route path="/company/contributions" element={<CapitalContributionsPage />} />
        <Route path="*" element={<Navigate to="/company/dashboard" replace />} />
      </Routes>
    </div>
  )
}
