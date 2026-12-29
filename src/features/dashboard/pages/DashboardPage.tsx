import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import type { AuthUser } from '../../auth/types'
import { canAccessDashboardItem } from '../../auth/dashboardPermissions'
import memberService, {
  type MemberBranch,
  type MemberRegistrationAgent,
  type MemberSearchResult,
} from '../../members/services/memberService'
import type { UploadReporter } from '../../members/services/memberUploads'
import type { MemberRecord } from '../../members/types'
const TemplateEnginePage = lazy(() => import('../../hr/pages/TemplateEnginePage'))
const MemberDirectoryPage = lazy(() => import('../../members/pages/MemberDirectoryPage'))
const MemberRegistrationPage = lazy(() => import('../../members/pages/MemberRegistrationPage'))
const PersonalLoansPage = lazy(() => import('../../loans/personal/pages/PersonalLoansPage'))
const GroupLoansPage = lazy(() => import('../../loans/group/pages/GroupLoansPage'))
const TermDepositWorkspace = lazy(() => import('../../term-deposits/pages/TermDepositWorkspace'))
const LoanApplicationsModule = lazy(() => import('../../loans/applications/pages/LoanApplicationsModule'))
const EmployeeManagementPage = lazy(() => import('../../hr/pages/EmployeeManagementPage'))
const BranchManagementPage = lazy(() => import('../../branches/pages/BranchManagementPage'))
import { allReports, reportCategories } from '../../reports/constants/reportList'
import LoadingSkeleton from '../../reports/components/LoadingSkeleton'
import { companyManagementNavigation } from '../../company-management/data/companyManagementNavigation'
import { expenseNavigation } from '../../expenses/data/expenseNavigation'
import type {
  GroupLoanApplicationDraft,
  GroupLoanApplication,
  LoanApplication,
  LoanApplicationStatus,
  PersonalLoanApplicationDraft,
  PersonalLoanApplication,
} from '../../loans/applications/types'
import personalLoanApplicationService from '../../loans/applications/services/personalLoanApplicationService'
import BranchPerformance from '../components/BranchPerformance'
import DashboardDialog from '../components/DashboardDialog'
import DashboardFooter from '../components/DashboardFooter'
import DashboardUtilityPage from '../components/DashboardUtilityPage'
import Header from '../components/Header'
import LoanDistribution from '../components/LoanDistribution'
import QuickActions from '../components/QuickActions'
import RecentActivities from '../components/RecentActivities'
import Sidebar from '../components/Sidebar'
import StatisticsCards from '../components/StatisticsCards'
import WelcomeBanner from '../components/WelcomeBanner'
import { dashboardNavigation } from '../data/demoDashboardData'
import getDashboardSummary, { type DashboardSummary } from '../services/dashboardService'
import type { DashboardNotice, DashboardTheme } from '../types'
import '../styles/dashboard.css'
import '../styles/overview.css'
import '../styles/workspaces.css'

const FinancialOverview = lazy(() => import('../components/FinancialOverview'))
const ReportsRoutes = lazy(() => import('../../reports/routes'))
const CompanyManagementRoutes = lazy(() => import('../../company-management/routes'))
const ExpensesRoutes = lazy(() => import('../../expenses/routes'))
const MobilePaymentsPage = lazy(() => import('../../emi-collection/pages/MobilePaymentsPage'))
const EmiCollectionRoutes = lazy(() => import('../../emi-collection/routes'))

type DashboardPageProps = {
  currentUser: AuthUser
  lastLoginAt: Date | null
  onSignOut: () => void
}

function MemberModuleNav({ isRegistration, canRegister, onNavigate }: { isRegistration: boolean; canRegister: boolean; onNavigate: (label: string) => void }) {
  return (
    <nav className="member-module-nav" aria-label="Member module navigation">
      <button type="button" className={!isRegistration ? 'active' : ''} aria-current={!isRegistration ? 'page' : undefined} onClick={() => onNavigate('View Member')}>View Member</button>
      {canRegister && <button type="button" className={isRegistration ? 'active' : ''} aria-current={isRegistration ? 'page' : undefined} onClick={() => onNavigate('Register Member')}>Register Member</button>}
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
const templateEngineItems = new Set(['Template Engine'])
const branchManagementItems = new Set(['All branches', 'Branch performance'])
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
  ...loanApplicationItems,
  ...companyManagementNavigation.map(({ label }) => label),
  ...expenseNavigation.map(({ label }) => label),
  ...allReports.map(({ name }) => name),
  ...reportCategories.map(({ title }) => title),
])
const activeDashboardItemStorageKey = 'doortodoor.active-dashboard-item'
const dashboardThemeStorageKey = 'doortodoor.dashboard-theme'

function getInitialDashboardItem() {
  const savedItem = window.sessionStorage.getItem(activeDashboardItemStorageKey)
  return savedItem && persistedDashboardItems.has(savedItem) ? savedItem : 'Dashboard'
}

function getInitialDashboardTheme(): DashboardTheme {
  return window.localStorage.getItem(dashboardThemeStorageKey) === 'dark' ? 'dark' : 'light'
}

function DashboardPage({ currentUser, lastLoginAt, onSignOut }: DashboardPageProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeItem, setActiveItem] = useState(getInitialDashboardItem)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [selectedBranch, setSelectedBranch] = useState('')
  const [dashboardSummary, setDashboardSummary] = useState<DashboardSummary | null>(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState<string | null>(null)
  const [dashboardReloadKey, setDashboardReloadKey] = useState(0)
  const [theme, setTheme] = useState<DashboardTheme>(getInitialDashboardTheme)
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
  const [applicationBeingCorrected, setApplicationBeingCorrected] = useState<PersonalLoanApplication | null>(null)
  const [groupApplicationBeingEdited, setGroupApplicationBeingEdited] = useState<GroupLoanApplication | null>(null)
  const canListBranches = currentUser.roles.includes('admin')
    || currentUser.permissions.includes('branches.read')
  const isMemberModuleActive = activeItem === 'View Member'
    || activeItem === 'Register Member'
    || Boolean(memberBeingEdited)
  const isMembersLoading = membersLoading || (isMemberModuleActive && !membersLoaded)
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
  const selectDashboardItem = useCallback((item: string) => {
    setActiveItem(item)
    if (item !== 'Group Loan Application') setGroupApplicationBeingEdited(null)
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
  const currentView = isReportsPath
    ? 'Reports'
    : isCompanyPath
      ? activeCompanyPage?.label ?? 'Company Management'
      : isFinancePath
        ? activeExpensePage?.label ?? 'Expenses Management'
        : isEmiPath
          ? activeEmiLabel ?? 'EMI Collection'
          : activeItem
  const isAdmin = currentUser.roles.includes('admin')
  const canAccessCurrentView = canAccessDashboardItem(
    currentView,
    currentUser.permissions,
    isAdmin,
  )

  useEffect(() => {
    window.localStorage.setItem(dashboardThemeStorageKey, theme)
  }, [theme])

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
    if (!canAccessDashboardItem(label, currentUser.permissions, isAdmin)) {
      setNotice({
        title: 'Access restricted',
        description: 'Your account does not have permission to access this section.',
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
      branchManagementItems.has(label) ||
      label === 'Mobile Payments' ||
      label === 'Preferences' ||
      label === 'Account settings' ||
      label === 'Help & Support'
    ) {
      setNotice(null)
      return
    }

    const sectionIds: Record<string, string> = {
      Dashboard: 'dashboard',
      'Branch Management': 'branch-performance',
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
      description: 'Latest loan and repayment activity',
      items: dashboardSummary?.recentActivities.map(({ title, detail }) => `${title} · ${detail}`) ?? ['No recent activity available.'],
    })
  }

  function showBranchDetails() {
    setNotice({
      title: 'Branch Performance',
      description: 'Personal and group loan disbursements by branch',
      items: dashboardSummary?.branchPerformance.map(({ name, amount }) => `${name} — ₹${amount.toLocaleString('en-IN')}`) ?? ['No disbursed loans yet.'],
    })
  }

  function showMission() {
    setNotice({
      title: 'Grow Together, Prosper Together',
      description: 'AM Door To Door Micro Foundation supports responsible financial inclusion through transparent member registration, personal lending, repayment tracking, and branch-level service.',
    })
  }

  async function saveMember(formData: FormData, report: UploadReporter) {
    const existingMember = memberBeingEdited
    const savedMember = existingMember
      ? await memberService.updateMember(existingMember.id, formData, existingMember, report)
      : await memberService.createMember(formData, report)
    const isEditing = Boolean(existingMember)
    setMemberBeingEdited(isEditing ? savedMember : null)
    selectDashboardItem(isEditing ? 'View Member' : 'Register Member')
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
    setMembersError(null)
  }

  async function createLoanApplication(
    draft: GroupLoanApplicationDraft | PersonalLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ): Promise<string> {
    const application = await personalLoanApplicationService.save(draft, status, existingId)
    await queryClient.invalidateQueries({ queryKey: ['loan-applications'] })
    return application.id
  }

  function editPersonalLoanApplication(application: PersonalLoanApplication) {
    setApplicationBeingCorrected(application)
    selectDashboardItem('New Loan Application')
  }

  function editLoanApplication(application: LoanApplication) {
    if (application.loanType === 'Personal') {
      editPersonalLoanApplication(application)
      return
    }
    setGroupApplicationBeingEdited(application)
    selectDashboardItem('Group Loan Application')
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
        permissions={currentUser.permissions}
        isAdmin={isAdmin}
        onNavigate={navigateTo}
        onToggleCollapsed={() => setCollapsed((value) => !value)}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenMission={() => { setMobileOpen(false); showMission() }}
      />
      <section className="micro-main">
        <Header
          user={currentUser}
          onAction={setNotice}
          onNavigate={navigateTo}
          branchOptions={memberBranches.filter((branch) => branch.is_active).map((branch) => branch.name)}
          onMenuClick={() => setMobileOpen(true)}
          onSelectBranch={handleSelectBranch}
          onSignOut={onSignOut}
          onToggleTheme={toggleTheme}
          selectedBranch={selectedBranch}
          theme={theme}
          activities={dashboardSummary?.recentActivities}
          activitiesLoading={dashboardLoading}
          onViewAllNotifications={showActivities}
        />
        {!canAccessCurrentView ? (
          <div className="micro-content" role="alert">
            <div className="auth-access-denied">Your account does not have permission to access this section.</div>
          </div>
        ) : isEmiPath ? (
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
        ) : activeItem === 'Mobile Payments' ? (
          <div className="micro-content micro-content--emi">
            <Suspense fallback={<div role="status">Loading mobile payments…</div>}>
              <MobilePaymentsPage userId={currentUser.id} />
            </Suspense>
          </div>
        ) : employeeManagementItems.has(activeItem) ? (
          <div className="micro-content micro-content--hr micro-content--employee-management" id="employee-management">
            <Suspense fallback={<div role="status">Loading employee management…</div>}><EmployeeManagementPage
              activePage={activeItem}
              onNavigate={navigateTo}
              permissions={currentUser.permissions}
              isAdmin={isAdmin}
            /></Suspense>
          </div>
        ) : templateEngineItems.has(activeItem) ? (
          <div className="micro-content micro-content--hr" id="hr-template-engine">
            <Suspense fallback={<div role="status">Loading template editor…</div>}><TemplateEnginePage /></Suspense>
          </div>
        ) : branchManagementItems.has(activeItem) ? (
          <div className="micro-content micro-content--branches" id="branch-management">
            <Suspense fallback={<div role="status">Loading branch management…</div>}><BranchManagementPage activePage={activeItem} onNavigate={navigateTo} /></Suspense>
          </div>
        ) : loanApplicationItems.has(activeItem) ? (
          <div className="micro-content micro-content--loan-applications" id="loan-applications">
            <Suspense fallback={<div className="emi-loading" role="status">Loading loan applications…</div>}>
              <LoanApplicationsModule
                activeView={activeItem}
                onEditApplication={editLoanApplication}
                onViewChange={(view) => {
                  selectDashboardItem(view)
                }}
              />
            </Suspense>
          </div>
        ) : activeItem === 'Preferences' || activeItem === 'Account settings' || activeItem === 'Help & Support' ? (
          <div className="micro-content" id="dashboard-utility">
            <DashboardUtilityPage
              view={activeItem}
              user={currentUser}
              theme={theme}
              onThemeChange={setTheme}
            />
          </div>
        ) : groupLoanItems.has(activeItem) ? (
          <div className="micro-content micro-content--group-loans" id="group-loans">
            <Suspense fallback={<div role="status">Loading group loans…</div>}>
              <GroupLoansPage
                activePage={activeItem}
                onNavigate={(label) => {
                  if (label !== 'Group Loan Application') setGroupApplicationBeingEdited(null)
                  navigateTo(label)
                }}
                applicationBeingEdited={groupApplicationBeingEdited ?? undefined}
                onCreateApplication={(draft, status, existingId) => createLoanApplication(draft, status, existingId)}
              />
            </Suspense>
          </div>
        ) : termDepositItems.has(activeItem) ? (
          <div className="micro-content micro-content--term-deposits" id="term-deposits">
            <Suspense fallback={<div role="status">Loading recurring deposits…</div>}>
              <TermDepositWorkspace activeView={activeItem} onViewChange={selectDashboardItem} />
            </Suspense>
          </div>
        ) : personalLoanItems.has(activeItem) ? (
          <div className="micro-content micro-content--loans" id="personal-loans">
            <Suspense fallback={<div role="status">Loading personal loans…</div>}>
              <PersonalLoansPage
                activePage={activeItem}
                onNavigate={navigateTo}
                correctionApplication={applicationBeingCorrected ?? undefined}
                onCreateApplication={createLoanApplication}
              />
            </Suspense>
          </div>
        ) : activeItem === 'Register Member' || activeItem === 'View Member' ? (
          <div
            className={`micro-content ${isMemberRegistration ? 'micro-content--registration' : 'micro-content--members'}`}
            id={isMemberRegistration ? 'member-registration' : 'member-directory'}
          >
            <MemberModuleNav
              isRegistration={isMemberRegistration}
              canRegister={canAccessDashboardItem('Register Member', currentUser.permissions, isAdmin)}
              onNavigate={navigateTo}
            />
            <Suspense fallback={<div role="status">Loading member management…</div>}>
              {activeItem === 'View Member' && !memberBeingEdited ? (
                <MemberDirectoryPage
                  members={members}
                  totalMembers={memberTotal}
                  currentPage={memberPage}
                  totalPages={memberTotalPages}
                  error={membersError}
                  isLoading={isMembersLoading}
                  canEdit={isAdmin || currentUser.permissions.includes('members.update')}
                  canRegister={canAccessDashboardItem('Register Member', currentUser.permissions, isAdmin)}
                  canDelete={isAdmin || currentUser.permissions.includes('members.deactivate')}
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
            </Suspense>
          </div>
        ) : (
          <div className="micro-content" id="dashboard">
            <WelcomeBanner administratorName={currentUser.displayName} />
            {dashboardError && <div className="dashboard-error" role="alert">{dashboardError}<button type="button" onClick={() => { setDashboardLoading(true); setDashboardError(null); setDashboardReloadKey(value => value + 1) }}>Retry</button></div>}
            <StatisticsCards
              summary={dashboardSummary ?? undefined}
              loading={dashboardLoading}
            />
            <QuickActions onNavigate={navigateTo} />
            <section className="overview-grid" aria-label="Financial overview">
              <Suspense fallback={<div className="overview-card chart-empty" role="status">Loading chart…</div>}>
                <FinancialOverview data={dashboardSummary?.financialSeries} loading={dashboardLoading} />
              </Suspense>
              <LoanDistribution data={dashboardSummary?.loanDistribution} loading={dashboardLoading} />
            </section>
            <section className="bottom-grid" aria-label="Recent activity and branch performance">
              <RecentActivities onViewAll={showActivities} activities={dashboardSummary?.recentActivities} loading={dashboardLoading} />
              <BranchPerformance onViewDetails={showBranchDetails} branches={dashboardSummary?.branchPerformance} loading={dashboardLoading} />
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
