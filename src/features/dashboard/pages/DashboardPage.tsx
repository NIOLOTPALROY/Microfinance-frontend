import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { AuthUser } from '../../auth/types'
import MemberDirectoryPage from '../../members/pages/MemberDirectoryPage'
import MemberRegistrationPage from '../../members/pages/MemberRegistrationPage'
import memberService, {
  type MemberBranch,
  type MemberRegistrationAgent,
  type MemberSearchResult,
} from '../../members/services/memberService'
import type { MemberRecord } from '../../members/types'
import PersonalLoansPage from '../../loans/personal/pages/PersonalLoansPage'
import GroupLoansPage from '../../loans/group/pages/GroupLoansPage'
import TermDepositWorkspace from '../../term-deposits/pages/TermDepositWorkspace'
import LoanApplicationsModule from '../../loans/applications/pages/LoanApplicationsModule'
import EmployeeManagementPage from '../../hr/pages/EmployeeManagementPage'
const TemplateEnginePage = lazy(() => import('../../hr/pages/TemplateEnginePage'))
import BranchManagementPage from '../../branches/pages/BranchManagementPage'
import { allReports, reportCategories } from '../../reports/constants/reportList'
import LoadingSkeleton from '../../reports/components/LoadingSkeleton'
import { companyManagementNavigation } from '../../company-management/data/companyManagementNavigation'
import { expenseNavigation } from '../../expenses/data/expenseNavigation'
import type {
  GroupLoanApplication,
  GroupLoanApplicationDraft,
  LoanApplication,
  LoanApplicationListItem,
  LoanApplicationStatus,
  PersonalLoanApplication,
  PersonalLoanApplicationDraft,
  PersonalLoanApplicationSummary,
} from '../../loans/applications/types'
import personalLoanApplicationService from '../../loans/applications/services/personalLoanApplicationService'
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
import { dashboardNavigation } from '../data/demoDashboardData'
import getDashboardSummary, { type DashboardSummary } from '../services/dashboardService'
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

function toPersonalLoanApplicationSummary(
  application: PersonalLoanApplication,
): PersonalLoanApplicationSummary {
  return {
    id: application.id,
    status: application.status,
    submittedAt: application.submittedAt,
    verificationStatus: application.verificationStatus,
    verificationOfficer: application.verificationOfficer,
    verificationResult: application.verificationResult,
    currentApprovalLevel: application.currentApprovalLevel,
    assignedApprover: application.assignedApprover,
    applicationDecisionByName: application.applicationDecisionByName,
    applicationDecisionAt: application.applicationDecisionAt,
    disbursementProofStatus: application.disbursementProofStatus,
    loanType: 'Personal',
    applicantName: application.applicantName,
    memberId: application.memberId,
    mobileNumber: application.mobileNumber,
    branch: application.branch,
    requestedAmount: application.requestedAmount,
    purpose: application.purpose,
    applicationDate: application.applicationDate,
    assignedEmployee: application.assignedEmployee,
  }
}

const personalLoanItems = new Set([
  'All Loan Accounts',
  'Loan Ledger',
  'New Loan Application',
  'Overdue Loans',
  'Loan Calculator',
])
const groupLoanItems = new Set([
  'Group Loan Dashboard',
  'Group Creation',
  'View Group',
  'Group Loan Application',
  'Overdue Group Loans',
  'Group Loan Calculator',
  'All Group Loans',
])
const termDepositItems = new Set([
  'RD Dashboard',
  'Open RD Account',
  'RD Accounts',
  'RD Collection',
  'Overdue RD',
  'Maturity and Closure',
  'RD Calculator',
])
const loanApplicationItems = new Set([
  'Personal Loan Applications',
  'Group Loan Applications',
  'Pending Verification',
  'Pending Approval',
  'Loan Disbursement',
])
const employeeManagementItems = new Set([
  'HR Dashboard',
  'All Employees',
  'Add Employee',
  'Attendance',
  'Salary Management',
  'Salary Slips',
])
const templateEngineItems = new Set(['Template Engine'])
const branchManagementItems = new Set(['All branches'])
const companyManagementItems = new Set<string>(companyManagementNavigation.map(({ label }) => label))
const expenseNavigationItems = new Set<string>(expenseNavigation.map(({ label }) => label))
const emiCollectionItems = new Map<string, string>([
  ['EMI Collection', '/emi/dashboard'],
  ['EMI Payment Entry', '/emi/payment-entry'],
  ['Collection Dashboard', '/emi/dashboard'],
  ['Collect / Demand', '/emi/collection'],
  ['Member Collection History', '/emi/history'],
])

const persistedDashboardItems = new Set([
  ...dashboardNavigation.flatMap(({ label, children = [] }) => [label, ...children]),
  ...companyManagementNavigation.map(({ label }) => label),
  ...expenseNavigation.map(({ label }) => label),
  ...allReports.map(({ name }) => name),
  ...reportCategories.map(({ title }) => title),
])
const activeDashboardItemStorageKey = 'doortodoor.active-dashboard-item'

function getInitialDashboardItem() {
  const savedItem = window.sessionStorage.getItem(activeDashboardItemStorageKey)
  return savedItem && persistedDashboardItems.has(savedItem) ? savedItem : 'Dashboard'
}

function DashboardPage({ currentUser, lastLoginAt, onSignOut }: DashboardPageProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState(getInitialDashboardItem)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState('')
  const [dashboardSummary, setDashboardSummary] = useState<DashboardSummary | null>(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState<string | null>(null)
  const [dashboardReloadKey, setDashboardReloadKey] = useState(0)
  const [theme, setTheme] = useState<DashboardTheme>('light')
  const [notice, setNotice] = useState<DashboardNotice | null>(null)
  const [members, setMembers] = useState<MemberSearchResult[]>([])
  const [membersLoaded, setMembersLoaded] = useState(false)
  const [memberPage, setMemberPage] = useState(1)
  const [memberTotal, setMemberTotal] = useState(0)
  const [memberTotalPages, setMemberTotalPages] = useState(0)
  const [membersLoading, setMembersLoading] = useState(false)
  const [membersError, setMembersError] = useState<string | null>(null)
  const [memberBranches, setMemberBranches] = useState<MemberBranch[]>([])
  const [memberBranchError, setMemberBranchError] = useState<string | null>(null)
  const [registrationAgents, setRegistrationAgents] = useState<MemberRegistrationAgent[]>([])
  const [registrationAgentsLoading, setRegistrationAgentsLoading] = useState(
    () => currentUser.roles.includes('admin') || currentUser.permissions.includes('members.create'),
  )
  const [registrationAgentsError, setRegistrationAgentsError] = useState<string | null>(null)
  const [memberBeingEdited, setMemberBeingEdited] = useState<MemberRecord | null>(null)
  const [memberFeedback, setMemberFeedback] = useState<string | null>(null)
  const [loanApplications, setLoanApplications] = useState<LoanApplicationListItem[]>([])
  const [loanApplicationsLoaded, setLoanApplicationsLoaded] = useState(false)
  const [loanApplicationsLoading, setLoanApplicationsLoading] = useState(false)
  const [loanApplicationsError, setLoanApplicationsError] = useState<string | null>(null)
  const [applicationBeingCorrected, setApplicationBeingCorrected] = useState<PersonalLoanApplication | null>(null)
  const nextLoanApplicationSequence = useRef(0)
  const canListBranches = currentUser.roles.includes('admin')
  const isMemberModuleActive = activeItem === 'View Member'
    || activeItem === 'Register Member'
    || Boolean(memberBeingEdited)
  const isMembersLoading = membersLoading || (isMemberModuleActive && !membersLoaded)
  const isLoanApplicationsLoading = loanApplicationsLoading
    || (loanApplicationItems.has(activeItem) && !loanApplicationsLoaded)
  const loadMembers = useCallback(async (page: number, signal?: AbortSignal) => {
    setMembersLoading(true)
    setMembersError(null)
    try {
      const result = await memberService.listMembers(page, 20, signal)
      setMembers(result.members)
      setMemberTotal(result.total)
      setMemberTotalPages(result.totalPages)
      setMembersLoaded(true)
    } catch (error) {
      if (!signal?.aborted) {
        setMembersError(error instanceof Error ? error.message : 'Could not load members.')
        setMembersLoaded(true)
      }
    } finally {
      if (!signal?.aborted) setMembersLoading(false)
    }
  }, [])
  const loadPersonalLoanApplications = useCallback(async (signal?: AbortSignal) => {
    setLoanApplicationsLoading(true)
    setLoanApplicationsError(null)
    try {
      const personalApplications = await personalLoanApplicationService.list(signal)
      if (!signal?.aborted) {
        setLoanApplications(current => [
          ...current.filter(application => application.loanType !== 'Personal'),
          ...personalApplications,
        ])
        setLoanApplicationsLoaded(true)
      }
    } catch (error) {
      if (!signal?.aborted) {
        setLoanApplicationsError(error instanceof Error ? error.message : 'Could not load personal loan applications.')
        setLoanApplicationsLoaded(true)
      }
    } finally {
      if (!signal?.aborted) setLoanApplicationsLoading(false)
    }
  }, [])
  const selectDashboardItem = useCallback((item: string) => {
    setActiveItem(item)
    window.sessionStorage.setItem(activeDashboardItemStorageKey, item)
  }, [])
  const activeReport = allReports.find(report => report.path === location.pathname)
  const activeReportCategory = reportCategories.find(category => location.pathname === `/reports/${category.id}`)
  const isReportsPath = location.pathname === '/reports' || location.pathname.startsWith('/reports/')
  const isCompanyPath = location.pathname.startsWith('/company')
  const isFinancePath = location.pathname.startsWith('/finance')
  const isEmiPath = location.pathname.startsWith('/emi')
  const isMemberRegistration = activeItem === 'Register Member' || Boolean(memberBeingEdited)
  const canSelectRegistrationAgent = currentUser.roles.includes('admin')
    || currentUser.permissions.includes('members.create')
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

  useEffect(() => {
    if (!isMemberModuleActive) return
    const controller = new AbortController()
    void memberService.listMembers(memberPage, 20, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setMembers(result.members)
        setMemberTotal(result.total)
        setMemberTotalPages(result.totalPages)
        setMembersLoaded(true)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setMembersError(error instanceof Error ? error.message : 'Could not load members.')
          setMembersLoaded(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setMembersLoading(false)
      })
    return () => controller.abort()
  }, [isMemberModuleActive, memberPage])

  useEffect(() => {
    if (!loanApplicationItems.has(activeItem)) return
    const controller = new AbortController()
    queueMicrotask(() => {
      if (!controller.signal.aborted) void loadPersonalLoanApplications(controller.signal)
    })
    return () => controller.abort()
  }, [activeItem, loadPersonalLoanApplications])

  useEffect(() => {
    if (!canListBranches) return

    const controller = new AbortController()
    memberService.listBranches(controller.signal)
      .then((branches) => {
        if (controller.signal.aborted) return
        setMemberBranches(branches)
        const activeBranches = branches.filter((branch) => branch.is_active)
        setSelectedBranch((current) => (
          activeBranches.find((branch) => branch.name === current)?.name
          ?? activeBranches.find((branch) => branch.is_default)?.name
          ?? activeBranches[0]?.name
          ?? ''
        ))
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setMemberBranchError(error instanceof Error ? error.message : 'Could not load branches.')
        }
      })
    return () => controller.abort()
  }, [canListBranches])

  useEffect(() => {
    if (!isMemberRegistration || !canSelectRegistrationAgent) return
    const controller = new AbortController()
    memberService.listRegistrationAgents(controller.signal)
      .then((agents) => {
        if (!controller.signal.aborted) {
          setRegistrationAgents(agents)
          setRegistrationAgentsError(null)
          setRegistrationAgentsLoading(false)
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setRegistrationAgentsError(error instanceof Error ? error.message : 'Could not load employees.')
          setRegistrationAgentsLoading(false)
        }
      })
    return () => controller.abort()
  }, [canSelectRegistrationAgent, isMemberRegistration])

  useEffect(() => {
    const controller = new AbortController()
    void getDashboardSummary(controller.signal)
      .then((summary) => {
        if (!controller.signal.aborted) setDashboardSummary(summary)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setDashboardError(error instanceof Error ? error.message : 'Could not load dashboard summary.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDashboardLoading(false)
      })
    return () => controller.abort()
  }, [dashboardReloadKey])

  const closeNotice = useCallback(() => setNotice(null), [])

  function navigateTo(label: string) {
    if (label !== 'New Loan Application') setApplicationBeingCorrected(null)
    if (employeeManagementItems.has(label) && !currentUser.roles.includes('admin')) {
      setNotice({
        title: 'Access restricted',
        description: 'Employee management is available to administrators only.',
      })
      return
    }

    selectDashboardItem(label)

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

    if (
      personalLoanItems.has(label) ||
      groupLoanItems.has(label) ||
      termDepositItems.has(label) ||
      loanApplicationItems.has(label) ||
      employeeManagementItems.has(label) ||
      templateEngineItems.has(label) ||
      branchManagementItems.has(label)
    ) {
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
      description: `The ${label.toLowerCase()} screen is not available in the current workspace.`,
    })
  }

  function showActivities() {
    setNotice({
      title: 'Recent Activities',
      description: 'Latest persisted loan and repayment activity:',
      items: dashboardSummary?.recentActivities.map(({ title, detail }) => `${title} · ${detail}`) ?? ['No recent activity available.'],
    })
  }

  function showBranchDetails() {
    setNotice({
      title: 'Branch Performance',
      description: 'Persisted personal-loan disbursement totals by branch:',
      items: dashboardSummary?.branchPerformance.map(({ name, amount }) => `${name} — ₹${amount.toLocaleString('en-IN')}`) ?? ['No disbursed loans yet.'],
    })
  }

  function showMission() {
    setNotice({
      title: 'Grow Together, Prosper Together',
      description: 'AM Door To Door Micro Foundation supports responsible financial inclusion through transparent member registration, personal lending, repayment tracking, and branch-level service.',
    })
  }

  async function saveMember(formData: FormData) {
    const existingMember = memberBeingEdited
    const savedMember = existingMember
      ? await memberService.updateMember(existingMember.id, formData, existingMember)
      : await memberService.createMember(formData)
    const isEditing = Boolean(existingMember)
    setMemberBeingEdited(isEditing ? savedMember : null)
    selectDashboardItem(isEditing ? 'View Member' : 'Register Member')
    setMemberFeedback(isEditing ? 'Member profile updated.' : 'Member registered successfully.')
    setMembersError(null)
    setNotice(null)
    const pageToRefresh = isEditing ? memberPage : 1
    if (!isEditing && memberPage !== 1) {
      setMemberPage(1)
    }
    await loadMembers(pageToRefresh)
  }

  async function editMember(memberId: string) {
    setMembersError(null)
    try {
      const fullMember = await memberService.getMember(memberId)
      setMemberBeingEdited(fullMember)
      setMemberFeedback(null)
      selectDashboardItem('View Member')
      setNotice(null)
    } catch (error) {
      setMembersError(error instanceof Error ? error.message : 'Could not load member details for editing.')
    }
  }

  async function deleteMember(memberId: string) {
    await memberService.deleteMember(memberId)
    const pageToRefresh = memberPage > 1 && members.length === 1
      ? memberPage - 1
      : memberPage
    if (pageToRefresh !== memberPage) setMemberPage(pageToRefresh)
    await loadMembers(pageToRefresh)
    setMemberFeedback('Member and unshared uploaded files permanently deleted.')
    setMembersError(null)
  }

  function createLoanApplication(
    draft: GroupLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ): string {
    const now = new Date().toISOString()
    if (existingId) {
      setLoanApplications(current => current.map(application => {
        if (application.id !== existingId || application.loanType !== 'Group') return application
        return {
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
      }))
      return existingId
    }
    nextLoanApplicationSequence.current += 1
    const application: GroupLoanApplication = {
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
    setLoanApplications((current) => [application, ...current])
    return application.id
  }

  async function savePersonalLoanApplication(
    draft: PersonalLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ): Promise<string> {
    const application = await personalLoanApplicationService.save(draft, status, existingId)
    setLoanApplications(current => [
      toPersonalLoanApplicationSummary(application),
      ...current.filter(existing => existing.id !== application.id),
    ])
    return application.id
  }

  function updateLoanApplication(updatedApplication: LoanApplication) {
    const listItem = updatedApplication.loanType === 'Personal'
      ? toPersonalLoanApplicationSummary(updatedApplication)
      : updatedApplication
    setLoanApplications((current) => current.map((application) => (
      application.id === updatedApplication.id ? listItem : application
    )))
  }

  function editPersonalLoanApplication(application: PersonalLoanApplication) {
    setApplicationBeingCorrected(application)
    selectDashboardItem('New Loan Application')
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
          branchOptions={memberBranches.filter((branch) => branch.is_active).map((branch) => branch.name)}
          onMenuClick={() => setMobileOpen(true)}
          onSelectBranch={handleSelectBranch}
          onSignOut={onSignOut}
          onToggleTheme={toggleTheme}
          selectedBranch={selectedBranch}
          theme={theme}
          activities={dashboardSummary?.recentActivities}
        />
        {isEmiPath ? (
          <div className="micro-content micro-content--emi" id="emi-collection">
            <Suspense fallback={<div className="emi-loading" role="status">Loading EMI collection…</div>}>
              <EmiCollectionRoutes />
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
          <div className="micro-content micro-content--expenses" id="expenses-management">
            <Suspense fallback={<div className="company-loading" role="status">Loading expenses management…</div>}>
              <ExpensesRoutes />
            </Suspense>
          </div>
        ) : employeeManagementItems.has(activeItem) ? (
          <div className="micro-content micro-content--hr micro-content--employee-management" id="employee-management">
            {currentUser.roles.includes('admin')
              ? <EmployeeManagementPage activePage={activeItem} onNavigate={navigateTo} />
              : <main className="hr-page"><div className="hr-form-error" role="alert">Employee management is available to administrators only.</div></main>}
          </div>
        ) : templateEngineItems.has(activeItem) ? (
          <div className="micro-content micro-content--hr" id="hr-template-engine">
            {currentUser.roles.includes('admin')
              ? <Suspense fallback={<div role="status">Loading template editor…</div>}><TemplateEnginePage /></Suspense>
              : <main className="hr-page"><div className="hr-form-error" role="alert">Template Engine is available to administrators only.</div></main>}
          </div>
        ) : branchManagementItems.has(activeItem) ? (
          <div className="micro-content micro-content--branches" id="branch-management">
            {currentUser.roles.includes('admin')
              ? <BranchManagementPage />
              : <section className="branch-page"><div className="branch-alert branch-alert--error" role="alert">Branch management is available to administrators only.</div></section>}
          </div>
        ) : loanApplicationItems.has(activeItem) ? (
          <div className="micro-content micro-content--loan-applications" id="loan-applications">
            <LoanApplicationsModule
              activeView={activeItem}
              applications={loanApplications}
              isLoading={isLoanApplicationsLoading}
              loadError={loanApplicationsError}
              onRetry={() => void loadPersonalLoanApplications()}
              onUpdate={updateLoanApplication}
              onEditApplication={editPersonalLoanApplication}
              onViewChange={(view) => {
                selectDashboardItem(view)
              }}
            />
          </div>
        ) : groupLoanItems.has(activeItem) ? (
          <div className="micro-content micro-content--group-loans" id="group-loans">
            <GroupLoansPage
              activePage={activeItem}
              onNavigate={navigateTo}
              onCreateApplication={(draft, status) => createLoanApplication(draft, status)}
            />
          </div>
        ) : termDepositItems.has(activeItem) ? (
          <div className="micro-content micro-content--term-deposits" id="term-deposits">
            <TermDepositWorkspace activeView={activeItem} onViewChange={selectDashboardItem} />
          </div>
        ) : personalLoanItems.has(activeItem) ? (
          <div className="micro-content micro-content--loans" id="personal-loans">
            <PersonalLoansPage
              activePage={activeItem}
              onNavigate={navigateTo}
              correctionApplication={applicationBeingCorrected ?? undefined}
              onCreateApplication={(draft, status, existingId) => savePersonalLoanApplication(draft, status, existingId)}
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
                totalMembers={memberTotal}
                currentPage={memberPage}
                totalPages={memberTotalPages}
                feedback={memberFeedback}
                error={membersError}
                isLoading={isMembersLoading}
                canDelete={currentUser.roles.includes('admin')}
                onClearFeedback={() => setMemberFeedback(null)}
                onEdit={editMember}
                onDelete={deleteMember}
                onPageChange={(nextPage) => {
                  setMembersLoading(true)
                  setMemberPage(nextPage)
                }}
                onRegister={() => navigateTo('Register Member')}
              />
            ) : (
              <MemberRegistrationPage
                key={memberBeingEdited?.id ?? 'new-member'}
                initialMember={memberBeingEdited}
                branches={memberBranches}
                branchError={memberBranchError}
                registrationAgents={registrationAgents}
                registrationAgentsLoading={registrationAgentsLoading}
                registrationAgentsError={registrationAgentsError}
                currentUserId={currentUser.id}
                currentUserIsEmployee={currentUser.roles.includes('employee')}
                onBack={() => navigateTo('View Member')}
                onSave={saveMember}
              />
            )}
          </div>
        ) : (
          <div className="micro-content" id="dashboard">
            <WelcomeBanner administratorName={currentUser.displayName} />
            {dashboardError && <div className="emi-workspace__error" role="alert">{dashboardError}<button type="button" onClick={() => { setDashboardLoading(true); setDashboardError(null); setDashboardReloadKey(value => value + 1) }}>Retry</button></div>}
            <StatisticsCards
              summary={dashboardSummary ?? undefined}
              loading={dashboardLoading}
            />
            <section className="overview-grid" aria-label="Financial overview">
              <FinancialOverview data={dashboardSummary?.financialSeries} loading={dashboardLoading} />
              <LoanDistribution data={dashboardSummary?.loanDistribution} />
              <QuickActions onNavigate={navigateTo} />
            </section>
            <section className="bottom-grid" aria-label="Recent activity and branch performance">
              <RecentActivities onViewAll={showActivities} activities={dashboardSummary?.recentActivities} loading={dashboardLoading} />
              <BranchPerformance onViewDetails={showBranchDetails} branches={dashboardSummary?.branchPerformance} loading={dashboardLoading} />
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
