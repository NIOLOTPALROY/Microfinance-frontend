import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { AuthUser } from '../../auth/types'
import MemberDirectoryPage from '../../members/pages/MemberDirectoryPage'
import MemberRegistrationPage from '../../members/pages/MemberRegistrationPage'
import { demoMembers } from '../../members/data/demoMembers'
import type { MemberRecord } from '../../members/types'
import PersonalLoansPage from '../../loans/personal/pages/PersonalLoansPage'
import GroupLoansPage from '../../loans/group/pages/GroupLoansPage'
import LoanApplicationsModule from '../../loans/applications/pages/LoanApplicationsModule'
import EmployeeManagementPage from '../../hr/pages/EmployeeManagementPage'
import { allReports, reportCategories } from '../../reports/constants/reportList'
import LoadingSkeleton from '../../reports/components/LoadingSkeleton'
import { companyManagementNavigation } from '../../company-management/data/companyManagementNavigation'
import { expenseNavigation } from '../../expenses/data/expenseNavigation'
import type {
  GroupLoanApplicationDraft,
  LoanApplication,
  LoanApplicationStatus,
  PersonalLoanApplicationDraft,
} from '../../loans/applications/types'
import BranchPerformance from '../components/BranchPerformance'
import DashboardDialog from '../components/DashboardDialog'
import DashboardFooter from '../components/DashboardFooter'
import FinancialOverview from '../components/FinancialOverview'
import Header from '../components/Header'
import LoanDistribution from '../components/LoanDistribution'
import MissionCard from '../components/MissionCard'
import QuickActions from '../components/QuickActions'
import RecentActivities from '../components/RecentActivities'
import Sidebar from '../components/Sidebar'
import StatisticsCards from '../components/StatisticsCards'
import WelcomeBanner from '../components/WelcomeBanner'
import { dashboardActivities, dashboardBranches } from '../data/demoDashboardData'
import type { DashboardNotice, DashboardTheme } from '../types'
import '../styles/dashboard.css'

const ReportsRoutes = lazy(() => import('../../reports/routes'))
const CompanyManagementRoutes = lazy(() => import('../../company-management/routes'))
const ExpensesRoutes = lazy(() => import('../../expenses/routes'))
const EmiCollectionRoutes = lazy(() => import('../../emi-collection/routes'))

type DashboardPageProps = {
  currentUser: AuthUser
  lastLoginAt: Date | null
  onSignOut: () => void
}

function MemberModuleNav({ isRegistration, onNavigate }: { isRegistration: boolean; onNavigate: (label: string) => void }) {
  return (
    <nav className="member-module-nav" aria-label="Member module navigation">
      <button type="button" className={!isRegistration ? 'active' : ''} aria-current={!isRegistration ? 'page' : undefined} onClick={() => onNavigate('View Member')}>View Member</button>
      <button type="button" className={isRegistration ? 'active' : ''} aria-current={isRegistration ? 'page' : undefined} onClick={() => onNavigate('Register Member')}>Register Member</button>
    </nav>
  )
}

const personalLoanItems = new Set([
  'All Loan Accounts',
  'Loan Ledger',
  'New Loan Application',
  'Overdue Loans',
  'Loan Calculator',
])
const groupLoanItems = new Set([
  'Group Creation',
  'View Group',
  'Group Loan Application',
  'Overdue Group Loans',
  'Group Loan Calculator',
  'All Group Loans',
])
const loanApplicationItems = new Set([
  'Personal Loan Applications',
  'Group Loan Applications',
  'Pending Verification',
  'Pending Approval',
])
const employeeManagementItems = new Set([
  'HR Dashboard',
  'All Employees',
  'Add Employee',
  'Offer Letters',
  'Joining Letters',
  'Attendance',
  'Leave Management',
  'Salary Management',
  'Salary Slips',
  'HR Reports',
])
const companyManagementItems = new Set<string>(companyManagementNavigation.map(({ label }) => label))
const expenseNavigationItems = new Set<string>(expenseNavigation.map(({ label }) => label))
const emiCollectionItems = new Map<string, string>([
  ['EMI Collection', '/emi/dashboard'],
  ['Collection Dashboard', '/emi/dashboard'],
  ['Daily Collection', '/emi/daily'],
  ['Demand Sheet', '/emi/demand'],
  ['Agent Collection', '/emi/agents'],
  ['Member Collection History', '/emi/history'],
  ['Receipt Management', '/emi/receipts'],
  ['Collection Verification', '/emi/verification'],
  ['EMI Payment', '/emi/payment'],
  ['Overdue Management', '/emi/overdue'],
  ['Collection Reports', '/emi/reports'],
])

function DashboardPage({ currentUser, lastLoginAt, onSignOut }: DashboardPageProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState('Dashboard')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState('Main Branch')
  const [theme, setTheme] = useState<DashboardTheme>('light')
  const [notice, setNotice] = useState<DashboardNotice | null>(null)
  const [members, setMembers] = useState(demoMembers)
  const [nextMemberSequence, setNextMemberSequence] = useState(() => demoMembers.reduce((highest, member) => {
    const sequence = Number(member.id.match(/-(\d+)$/)?.[1])
    return Number.isFinite(sequence) ? Math.max(highest, sequence) : highest
  }, 0) + 1)
  const [memberBeingEdited, setMemberBeingEdited] = useState<MemberRecord | null>(null)
  const [memberFeedback, setMemberFeedback] = useState<string | null>(null)
  const [loanApplications, setLoanApplications] = useState<LoanApplication[]>([])
  const nextLoanApplicationSequence = useRef(0)
  const activeReport = allReports.find(report => report.path === location.pathname)
  const activeReportCategory = reportCategories.find(category => location.pathname === `/reports/${category.id}`)
  const isReportsPath = location.pathname === '/reports' || location.pathname.startsWith('/reports/')
  const isCompanyPath = location.pathname.startsWith('/company')
  const isFinancePath = location.pathname.startsWith('/finance')
  const isEmiPath = location.pathname.startsWith('/emi')
  const isMemberRegistration = activeItem === 'Register Member' || Boolean(memberBeingEdited)
  const nextMemberId = `DTMF-${new Date().getFullYear()}-${String(nextMemberSequence).padStart(3, '0')}`
  const activeCompanyPage = companyManagementNavigation.find(({ path }) => path === location.pathname)
  const activeExpensePage = expenseNavigation.find(({ path }) => (
    location.pathname === path || location.pathname.startsWith(`${path}/`)
  ))
  const activeEmiLabel = Array.from(emiCollectionItems.entries())
    .find(([, path]) => location.pathname === path || location.pathname.startsWith(`${path}/`))?.[0]
  const sidebarActiveItem = activeCompanyPage?.label
    ?? activeExpensePage?.label
    ?? activeEmiLabel
    ?? activeReportCategory?.title
    ?? activeReport?.categoryTitle
    ?? ((companyManagementItems.has(activeItem) && !isCompanyPath) ||
      (expenseNavigationItems.has(activeItem) && !isFinancePath) ? 'Dashboard' : activeItem)

  const closeNotice = useCallback(() => setNotice(null), [])

  function navigateTo(label: string) {
    setActiveItem(label)

    const emiPath = emiCollectionItems.get(label)
    if (emiPath) {
      navigate(emiPath)
      setNotice(null)
      return
    }

    const companyPage = companyManagementNavigation.find(page => page.label === label)
    if (companyPage) {
      navigate(companyPage.path)
      setNotice(null)
      return
    }

    const expensePage = expenseNavigation.find(page => page.label === label)
    if (expensePage) {
      navigate(expensePage.path)
      setNotice(null)
      return
    }

    const reportCategory = reportCategories.find(category => category.title === label)
    if (reportCategory) {
      navigate(`/reports/${reportCategory.id}`)
      setNotice(null)
      return
    }

    const report = allReports.find(item => item.name === label)
    if (report) {
      navigate(report.path)
      setNotice(null)
      return
    }

    if (isReportsPath || isCompanyPath || isFinancePath || isEmiPath) navigate('/')

    if (label === 'Register Member' || label === 'View Member') {
      setMemberBeingEdited(null)
      setMemberFeedback(null)
      setNotice(null)
      return
    }

    if (personalLoanItems.has(label)) {
      setNotice(null)
      return
    }

    if (groupLoanItems.has(label)) {
      setNotice(null)
      return
    }

    if (loanApplicationItems.has(label)) {
      setNotice(null)
      return
    }

    if (employeeManagementItems.has(label)) {
      setNotice(null)
      return
    }

    const sectionIds: Record<string, string> = {
      Dashboard: 'dashboard',
      'Branch Management': 'branch-performance',
      'Branch performance': 'branch-performance',
    }
    const sectionId = sectionIds[label]

    if (sectionId) {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      setNotice(null)
      return
    }

    setNotice({
      title: label,
      description: `The ${label.toLowerCase()} screen is not part of this demo yet. No backend action was performed.`,
    })
  }

  function showActivities() {
    setNotice({
      title: 'Recent Activities',
      description: 'Recent demo activity shown on this dashboard:',
      items: dashboardActivities.map(({ title, detail }) => `${title} · ${detail}`),
    })
  }

  function showBranchDetails() {
    setNotice({
      title: 'Branch Performance',
      description: 'Sample disbursement totals by branch:',
      items: dashboardBranches.map(({ name, amount }) => `${name} — ₹${amount}L`),
    })
  }

  function showMission() {
    setNotice({
      title: 'Grow Together, Prosper Together',
      description: 'DoorToDoor MicroFoundation supports financial inclusion through accessible community lending. This is demo content; no application or donation is submitted.',
    })
  }

  function saveMember(member: MemberRecord) {
    const isEditing = members.some((existingMember) => existingMember.id === member.id)
    if (!isEditing) setNextMemberSequence((sequence) => sequence + 1)
    setMembers((current) => (
      isEditing
        ? current.map((existingMember) => existingMember.id === member.id ? member : existingMember)
        : [member, ...current]
    ))
    setMemberBeingEdited(null)
    setActiveItem('View Member')
    setMemberFeedback(isEditing
      ? 'Member profile updated in this demo session only.'
      : 'Member added to this demo session only.')
    setNotice(null)
  }

  function editMember(member: MemberRecord) {
    setMemberBeingEdited(member)
    setMemberFeedback(null)
    setActiveItem('View Member')
    setNotice(null)
  }

  function deleteMember(memberId: string) {
    setMembers((current) => current.filter((member) => member.id !== memberId))
    setMemberFeedback('Member removed from this demo session only.')
  }

  function createLoanApplication(
    draft: PersonalLoanApplicationDraft | GroupLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ): string {
    const now = new Date().toISOString()
    if (existingId) {
      setLoanApplications(current => current.map(application => (
        application.id === existingId
          ? {
              ...application,
              ...draft,
              status,
              submittedAt: status === 'Pending Verification' ? now : application.submittedAt,
              verificationStatus: status === 'Pending Verification' ? 'Pending' : application.verificationStatus,
              verificationResult: status === 'Pending Verification' ? 'Not reviewed' : application.verificationResult,
              activity: [...application.activity, {
                action: status === 'Draft' ? 'Draft updated' : 'Application submitted',
                actor: currentUser.displayName,
                date: now,
              }],
            }
          : application
      )))
      return existingId
    }
    nextLoanApplicationSequence.current += 1
    const application: LoanApplication = {
      ...draft,
      id: `LA-${new Date().getFullYear()}-${String(nextLoanApplicationSequence.current).padStart(6, '0')}`,
      status,
      submittedAt: now,
      verificationStatus: 'Pending',
      verificationOfficer: 'Unassigned',
      verificationResult: 'Not reviewed',
      currentApprovalLevel: 'Not started',
      assignedApprover: 'Unassigned',
      internalNotes: [],
      activity: [{
        action: status === 'Draft' ? 'Draft saved' : 'Application submitted',
        actor: currentUser.displayName,
        date: now,
      }],
    }
    setLoanApplications(current => [application, ...current])
    return application.id
  }

  function updateLoanApplication(updatedApplication: LoanApplication) {
    setLoanApplications(current => current.map(application => (
      application.id === updatedApplication.id ? updatedApplication : application
    )))
  }

  function handleSelectBranch(branch: string) {
    setSelectedBranch(branch)
  }

  function toggleTheme() {
    setTheme((current) => current === 'light' ? 'dark' : 'light')
  }

  return (
    <main className={`micro-dashboard${collapsed ? ' micro-dashboard--collapsed' : ' micro-dashboard--expanded'}`} data-theme={theme}>
      <Sidebar
        activeItem={sidebarActiveItem}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onNavigate={navigateTo}
        onToggleCollapsed={() => setCollapsed((value) => !value)}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <section className="micro-main">
        <Header
          user={currentUser}
          onAction={setNotice}
          onMenuClick={() => setMobileOpen(true)}
          onSelectBranch={handleSelectBranch}
          onSignOut={onSignOut}
          onToggleTheme={toggleTheme}
          selectedBranch={selectedBranch}
          theme={theme}
        />
        {isEmiPath ? (
          <div className="micro-content micro-content--emi" id="emi-collection">
            <Suspense fallback={<div className="emi-loading" role="status">Loading EMI collection…</div>}>
              <EmiCollectionRoutes applications={loanApplications} />
            </Suspense>
          </div>
        ) : isReportsPath ? (
          <div className="micro-content micro-content--reports" id="reports">
            <Suspense fallback={<div className="reports-page"><LoadingSkeleton /></div>}>
              <ReportsRoutes />
            </Suspense>
          </div>
        ) : isCompanyPath ? (
          <div className="micro-content micro-content--company-management" id="company-management">
            <Suspense fallback={<div className="company-loading" role="status">Loading company management…</div>}>
              <CompanyManagementRoutes />
            </Suspense>
          </div>
        ) : isFinancePath ? (
          <div className="micro-content micro-content--expenses" id="finance-management">
            <Suspense fallback={<div className="company-loading" role="status">Loading finance management…</div>}>
              <ExpensesRoutes />
            </Suspense>
          </div>
        ) : employeeManagementItems.has(activeItem) ? (
          <div className="micro-content micro-content--hr" id="employee-management">
            <EmployeeManagementPage activePage={activeItem} onNavigate={navigateTo} />
          </div>
        ) : loanApplicationItems.has(activeItem) ? (
          <div className="micro-content micro-content--loan-applications" id="loan-applications">
            <LoanApplicationsModule
              activeView={activeItem}
              applications={loanApplications}
              onUpdate={updateLoanApplication}
              onViewChange={setActiveItem}
            />
          </div>
        ) : groupLoanItems.has(activeItem) ? (
          <div className="micro-content micro-content--group-loans" id="group-loans">
            <GroupLoansPage activePage={activeItem} onCreateApplication={(draft, status) => createLoanApplication(draft, status)} />
          </div>
        ) : personalLoanItems.has(activeItem) ? (
          <div className="micro-content micro-content--loans" id="personal-loans">
            <PersonalLoansPage
              activePage={activeItem}
              onNavigate={navigateTo}
              applications={loanApplications}
              onCreateApplication={(draft, status) => createLoanApplication(draft, status)}
            />
          </div>
        ) : activeItem === 'Register Member' || activeItem === 'View Member' ? (
          <div
            className={`micro-content ${isMemberRegistration ? 'micro-content--registration' : 'micro-content--members'}`}
            id={isMemberRegistration ? 'member-registration' : 'member-directory'}
          >
            <MemberModuleNav isRegistration={isMemberRegistration} onNavigate={navigateTo} />
            {activeItem === 'View Member' && !memberBeingEdited ? (
              <MemberDirectoryPage
                members={members}
                feedback={memberFeedback}
                onClearFeedback={() => setMemberFeedback(null)}
                onEdit={editMember}
                onDelete={deleteMember}
                onRegister={() => navigateTo('Register Member')}
              />
            ) : (
              <MemberRegistrationPage
                key={memberBeingEdited?.id ?? 'new-member'}
                initialMember={memberBeingEdited}
                memberId={memberBeingEdited?.id ?? nextMemberId}
                onBack={() => navigateTo('View Member')}
                onSave={saveMember}
              />
            )}
          </div>
        ) : (
          <div className="micro-content" id="dashboard">
            <WelcomeBanner administratorName={currentUser.displayName} />
            <StatisticsCards />
            <section className="overview-grid" aria-label="Financial overview">
              <FinancialOverview />
              <LoanDistribution />
              <QuickActions onAction={setNotice} />
            </section>
            <section className="bottom-grid" aria-label="Recent activity and branch performance">
              <RecentActivities onViewAll={showActivities} />
              <BranchPerformance onViewDetails={showBranchDetails} />
              <MissionCard onOpenMission={showMission} />
            </section>
          </div>
        )}
        <DashboardFooter lastLoginAt={lastLoginAt} />
      </section>
      {notice && <DashboardDialog notice={notice} onClose={closeNotice} />}
    </main>
  )
}

export default DashboardPage
