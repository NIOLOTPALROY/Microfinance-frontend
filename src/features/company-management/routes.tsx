import { Navigate, Route, Routes } from 'react-router-dom'
import ApprovalHistoryPage from './pages/ApprovalHistoryPage'
import CapitalContributionsPage from './pages/CapitalContributionsPage'
import CompanyReportsPage from './pages/CompanyReportsPage'
import DirectorManagementPage from './pages/DirectorManagementPage'
import DividendManagementPage from './pages/DividendManagementPage'
import ProfitLossDashboardPage from './pages/ProfitLossDashboardPage'
import ShareholderEquityPage from './pages/ShareholderEquityPage'
import './styles/company-management.css'

export default function CompanyManagementRoutes() {
  return (
    <Routes>
      <Route path="/company/directors" element={<DirectorManagementPage />} />
      <Route path="/company/shareholders" element={<ShareholderEquityPage />} />
      <Route path="/company/contributions" element={<CapitalContributionsPage />} />
      <Route path="/company/profit-loss" element={<ProfitLossDashboardPage />} />
      <Route path="/company/dividends" element={<DividendManagementPage />} />
      <Route path="/company/approvals" element={<ApprovalHistoryPage />} />
      <Route path="/company/reports" element={<CompanyReportsPage />} />
      <Route path="*" element={<Navigate to="/company/directors" replace />} />
    </Routes>
  )
}
