import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import LoadingSkeleton from './components/LoadingSkeleton'
import { reportCategories } from './constants/reportList'
import './styles/reports.css'

const ReportsCategoryPage = lazy(() => import('./pages/ReportsCategoryPage'))
const LoanDisbursementReport = lazy(() => import('./pages/LoanDisbursementReport'))
const ActiveClosedLoansReport = lazy(() => import('./pages/ActiveClosedLoansReport'))
const LoanApplicationStatusReport = lazy(() => import('./pages/LoanApplicationStatusReport'))
const PersonalGroupSummaryReport = lazy(() => import('./pages/PersonalGroupSummaryReport'))
const OutstandingPrincipalInterestReport = lazy(() => import('./pages/OutstandingPrincipalInterestReport'))
const DailyCollectionReport = lazy(() => import('./pages/DailyCollectionReport'))
const DueUpcomingEmiReport = lazy(() => import('./pages/DueUpcomingEmiReport'))
const OverdueDefaultersReport = lazy(() => import('./pages/OverdueDefaultersReport'))
const CollectionEfficiencyReport = lazy(() => import('./pages/CollectionEfficiencyReport'))
const BranchPerformanceReport = lazy(() => import('./pages/BranchPerformanceReport'))
const EmployeePerformanceReport = lazy(() => import('./pages/EmployeePerformanceReport'))
const IncomeReport = lazy(() => import('./pages/IncomeReport'))
const CashBookReport = lazy(() => import('./pages/CashBookReport'))
const ProfitLossReport = lazy(() => import('./pages/ProfitLossReport'))

export default function ReportsRoutes() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div className="reports-workspace">
      <nav className="reports-module-nav" aria-label="Reports categories">
        {reportCategories.map(({ id, title, icon: Icon }) => {
          const path = `/reports/${id}`
          const isActive = location.pathname === path || location.pathname.startsWith(`${path}/`)
          return (
            <button
              type="button"
              key={id}
              className={isActive ? 'is-active' : ''}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => navigate(path)}
            >
              <Icon size={18} aria-hidden="true" />
              {title}
            </button>
          )
        })}
      </nav>
      <Suspense fallback={<div className="reports-page"><LoadingSkeleton /></div>}>
        <Routes>
          <Route path="/reports" element={<Navigate to="/" replace />} />
          <Route path="/reports/:categoryId" element={<ReportsCategoryPage />} />
          <Route path="/reports/loan-reports/loan-disbursement" element={<LoanDisbursementReport />} />
          <Route path="/reports/loan-reports/active-closed-loans" element={<ActiveClosedLoansReport />} />
          <Route path="/reports/loan-reports/loan-application-status" element={<LoanApplicationStatusReport />} />
          <Route path="/reports/loan-reports/personal-group-summary" element={<PersonalGroupSummaryReport />} />
          <Route path="/reports/loan-reports/outstanding-principal-interest" element={<OutstandingPrincipalInterestReport />} />
          <Route path="/reports/collection-reports/daily-collection" element={<DailyCollectionReport />} />
          <Route path="/reports/collection-reports/due-upcoming-emi" element={<DueUpcomingEmiReport />} />
          <Route path="/reports/collection-reports/overdue-defaulters" element={<OverdueDefaultersReport />} />
          <Route path="/reports/collection-reports/collection-efficiency" element={<CollectionEfficiencyReport />} />
          <Route path="/reports/branch-employee-reports/branch-performance" element={<BranchPerformanceReport />} />
          <Route path="/reports/branch-employee-reports/employee-performance" element={<EmployeePerformanceReport />} />
          <Route path="/reports/financial-reports/income-report" element={<IncomeReport />} />
          <Route path="/reports/financial-reports/cash-book" element={<CashBookReport />} />
          <Route path="/reports/financial-reports/profit-loss" element={<ProfitLossReport />} />
          <Route path="/reports/*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </div>
  )
}
