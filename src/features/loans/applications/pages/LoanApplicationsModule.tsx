import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { ClipboardCheck, Eye, FileText, Search, ShieldCheck, X } from 'lucide-react'
import { LoanPageHeader, LoanStatusBadge } from '../../personal/components/LoanPageHeader'
import { formatLoanCurrency } from '../../personal/utils/loanFormatting'
import type {
  GroupLoanApplication,
  LoanApplication,
  LoanApplicationActivity,
  LoanApplicationStatus,
  PersonalLoanApplication,
} from '../types'
import './loan-applications.css'

type ViewKey = 'personal' | 'group' | 'verification' | 'approval'

const views: Array<{ key: ViewKey; label: string }> = [
  { key: 'personal', label: 'Personal Loan Applications' },
  { key: 'group', label: 'Group Loan Applications' },
  { key: 'verification', label: 'Pending Verification' },
  { key: 'approval', label: 'Pending Approval' },
]

type Props = {
  activeView: string
  applications: LoanApplication[]
  isLoading: boolean
  loadError: string | null
  onRetry: () => void
  onUpdate: (application: LoanApplication) => void
  onViewChange: (view: string) => void
}

function applicationName(application: LoanApplication) {
  return application.applicantName
}

function matchesView(application: LoanApplication, view: ViewKey) {
  if (view === 'personal') return application.loanType === 'Personal'
  if (view === 'group') return application.loanType === 'Group'
  if (view === 'verification') return application.status === 'Pending Verification'
  return application.status === 'Pending Approval'
}

function createActivity(action: string, note?: string): LoanApplicationActivity {
  return { action, actor: 'Current user (demo)', date: new Date().toISOString(), note }
}

function getPenaltyPeriodLabel(frequency: PersonalLoanApplication['repayment']['frequency'], customIntervalDays?: number) {
  if (frequency === 'Custom') return `${customIntervalDays ?? 1}-day period`
  return { Daily: 'day', Weekly: 'week', Fortnightly: 'fortnight', Monthly: 'month' }[frequency]
}

export default function LoanApplicationsModule({
  activeView,
  applications,
  isLoading,
  loadError,
  onRetry,
  onUpdate,
  onViewChange,
}: Props) {
  const selectedView = views.find(view => view.label === activeView)?.key ?? 'personal'
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('')
  const [status, setStatus] = useState('')
  const [employee, setEmployee] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<LoanApplication | null>(null)
  const pageSize = 8

  const filtered = useMemo(() => applications.filter(application => {
    if (!matchesView(application, selectedView)) return false
    const text = `${application.id} ${application.applicantName} ${application.memberId}`.toLowerCase()
    if (query && !text.includes(query.toLowerCase())) return false
    if (branch && application.branch !== branch) return false
    if (status && application.status !== status) return false
    if (employee && application.assignedEmployee !== employee) return false
    if (dateFrom && application.applicationDate < dateFrom) return false
    if (dateTo && application.applicationDate > dateTo) return false
    return true
  }), [applications, branch, dateFrom, dateTo, employee, query, selectedView, status])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize)
  const branchOptions = [...new Set(applications.map(application => application.branch))]
  const employeeOptions = [...new Set(applications.map(application => application.assignedEmployee))]

  function changeStatus(application: LoanApplication, nextStatus: LoanApplicationStatus, action: string, note?: string) {
    const now = new Date().toISOString()
    const updated: LoanApplication = {
      ...application,
      status: nextStatus,
      verificationStatus: nextStatus === 'Pending Approval' ? 'Verified' : application.verificationStatus,
      verificationResult: nextStatus === 'Pending Approval' ? 'Passed' : application.verificationResult,
      currentApprovalLevel: nextStatus === 'Pending Approval' ? 'Awaiting assignment' : application.currentApprovalLevel,
      activity: [...application.activity, { ...createActivity(action, note), date: now }],
    }
    onUpdate(updated)
    setSelected(updated)
  }

  const isWorkflowView = selectedView === 'verification' || selectedView === 'approval'

  return (
    <div className="loan-applications-module">
      <LoanPageHeader
        eyebrow="CENTRAL APPLICATION WORKFLOW"
        title="Loan Applications"
        description="Review submissions from the existing Personal Loan and Group Loan application forms."
      />
      <div className="loan-applications-notice">
        <ShieldCheck size={16} />
        <span>Personal loan applications are saved on the server. Group loan applications and workflow status changes marked “demo” remain session-only.</span>
      </div>
      {loadError && <div className="loan-application-load-error" role="alert">
        <span>Could not load personal loan applications: {loadError}</span>
        <button type="button" onClick={onRetry}>Retry</button>
      </div>}
      {isLoading && selectedView === 'personal' && <p className="loan-application-loading" role="status">Loading personal loan applications…</p>}
      <nav className="loan-application-tabs" aria-label="Loan application sections">
        {views.map(view => {
          const count = applications.filter(application => matchesView(application, view.key)).length
          return (
            <button type="button" className={selectedView === view.key ? 'active' : ''} key={view.key} onClick={() => { setPage(1); setSelected(null); onViewChange(view.label) }}>
              {view.label}<span>{count}</span>
            </button>
          )
        })}
      </nav>
      <section className="loan-application-stats" aria-label="Application counts">
        <article><span>Applications in view</span><strong>{filtered.length}</strong></article>
        <article><span>Pending verification</span><strong>{applications.filter(application => application.status === 'Pending Verification').length}</strong></article>
        <article><span>Pending approval</span><strong>{applications.filter(application => application.status === 'Pending Approval').length}</strong></article>
        <article><span>Approved</span><strong>{applications.filter(application => application.status === 'Approved').length}</strong></article>
      </section>

      <section className="loan-application-list">
        <header className="loan-application-list__heading">
          <div><h2>{views.find(view => view.key === selectedView)?.label}</h2><p>{isWorkflowView ? 'Applications progress between views when their workflow status changes.' : 'Saved records from the existing loan application forms.'}</p></div>
        </header>
        <div className="loan-application-filters">
          <label className="loan-application-search"><Search size={16} /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1) }} placeholder="Search application ID, applicant, member or group" /></label>
          <label><span>Branch</span><select value={branch} onChange={event => { setBranch(event.target.value); setPage(1) }}><option value="">All branches</option>{branchOptions.map(option => <option key={option}>{option}</option>)}</select></label>
          <label><span>Status</span><select value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="">All statuses</option>{['Draft', 'Pending Verification', 'Pending Approval', 'Approved', 'Rejected', 'Returned for Correction'].map(option => <option key={option}>{option}</option>)}</select></label>
          <label><span>Employee</span><select value={employee} onChange={event => { setEmployee(event.target.value); setPage(1) }}><option value="">All employees</option>{employeeOptions.map(option => <option key={option}>{option}</option>)}</select></label>
          <label><span>From</span><input type="date" value={dateFrom} onChange={event => { setDateFrom(event.target.value); setPage(1) }} /></label>
          <label><span>To</span><input type="date" value={dateTo} onChange={event => { setDateTo(event.target.value); setPage(1) }} /></label>
        </div>
        <div className="loan-application-table-wrap">
          <table className="loan-application-table">
            {selectedView === 'personal' ? <PersonalTableHead /> : selectedView === 'group' ? <GroupTableHead /> : selectedView === 'verification' ? <VerificationTableHead /> : <ApprovalTableHead />}
            <tbody>
              {pageRows.map(application => (
                <ApplicationRow
                  application={application}
                  key={application.id}
                  view={selectedView}
                  onView={() => setSelected(application)}
                />
              ))}
            </tbody>
          </table>
          {!pageRows.length && !isLoading && !loadError && (
            <div className="loan-application-empty">
              <ClipboardCheck size={28} />
              <strong>{applications.length ? 'No matching applications' : 'No applications submitted yet'}</strong>
              <span>{applications.length ? 'Try adjusting your search or filters.' : 'Submit a personal loan application from New Loan Application to see it here.'}</span>
            </div>
          )}
        </div>
        <footer className="loan-application-pagination">
          <span>Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}</span>
          <div><button type="button" disabled={page <= 1} onClick={() => setPage(current => current - 1)}>Previous</button><b>{page} / {totalPages}</b><button type="button" disabled={page >= totalPages} onClick={() => setPage(current => current + 1)}>Next</button></div>
        </footer>
      </section>
      {selected && <ApplicationDetails application={selected} onClose={() => setSelected(null)} onStatusChange={changeStatus} />}
    </div>
  )

  function PersonalTableHead() {
    return <thead><tr><th>Application ID</th><th>Applicant / Member</th><th>Member ID</th><th>Mobile</th><th>Branch</th><th>Requested amount</th><th>Purpose</th><th>Application date</th><th>Assigned employee</th><th>Status</th><th /></tr></thead>
  }

  function GroupTableHead() {
    return <thead><tr><th>Application ID</th><th>Group name</th><th>Group ID</th><th>Group leader</th><th>Members</th><th>Branch</th><th>Requested amount</th><th>Application date</th><th>Assigned employee</th><th>Status</th><th /></tr></thead>
  }

  function VerificationTableHead() {
    return <thead><tr><th>Application ID</th><th>Applicant / Group</th><th>Loan type</th><th>Branch</th><th>Verification officer</th><th>Submission date</th><th>Verification status</th><th>Action</th></tr></thead>
  }

  function ApprovalTableHead() {
    return <thead><tr><th>Application ID</th><th>Applicant / Group</th><th>Loan type</th><th>Requested amount</th><th>Branch</th><th>Verification result</th><th>Approval level</th><th>Approver</th><th>Application date</th><th>Action</th></tr></thead>
  }
}

function ApplicationRow({ application, view, onView }: { application: LoanApplication; view: ViewKey; onView: () => void }) {
  const viewButton = <button type="button" className="loan-application-view" onClick={onView}><Eye size={14} /> View</button>
  if (view === 'personal' && application.loanType === 'Personal') {
    return <tr>
      <td><strong>{application.id}</strong></td><td>{application.applicantName}</td><td>{application.memberId}</td><td>{application.mobileNumber}</td><td>{application.branch}</td><td>{formatLoanCurrency(application.requestedAmount)}</td><td>{application.purpose}</td><td>{application.applicationDate}</td><td>{application.assignedEmployee}</td><td><LoanStatusBadge status={application.status} /></td><td>{viewButton}</td>
    </tr>
  }
  if (view === 'group' && application.loanType === 'Group') {
    return <tr>
      <td><strong>{application.id}</strong></td><td>{application.group.name}</td><td>{application.group.id}</td><td>{application.group.leaderName}</td><td>{application.group.memberCount}</td><td>{application.branch}</td><td>{formatLoanCurrency(application.requestedAmount)}</td><td>{application.applicationDate}</td><td>{application.assignedEmployee}</td><td><LoanStatusBadge status={application.status} /></td><td>{viewButton}</td>
    </tr>
  }
  if (view === 'verification' && application.status === 'Pending Verification') {
    return <tr>
      <td><strong>{application.id}</strong></td><td>{applicationName(application)}</td><td>{application.loanType} Loan</td><td>{application.branch}</td><td>{application.verificationOfficer}</td><td>{application.submittedAt.slice(0, 10)}</td><td>{application.verificationStatus}</td><td>{viewButton}</td>
    </tr>
  }
  if (view === 'approval' && application.status === 'Pending Approval') {
    return <tr>
      <td><strong>{application.id}</strong></td><td>{applicationName(application)}</td><td>{application.loanType} Loan</td><td>{formatLoanCurrency(application.requestedAmount)}</td><td>{application.branch}</td><td>{application.verificationResult}</td><td>{application.currentApprovalLevel}</td><td>{application.assignedApprover}</td><td>{application.applicationDate}</td><td>{viewButton}</td>
    </tr>
  }
  return null
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="loan-detail-section"><h3>{title}</h3>{children}</section>
}

function DetailGrid({ values }: { values: Array<[string, string | number]> }) {
  return <dl className="loan-detail-grid">{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
}

function ApplicationDetails({
  application,
  onClose,
  onStatusChange,
}: {
  application: LoanApplication
  onClose: () => void
  onStatusChange: (application: LoanApplication, status: LoanApplicationStatus, action: string) => void
}) {
  const isPersonal = application.loanType === 'Personal'
  const statusDateLabel = application.status === 'Draft' ? 'Created' : 'Submitted'

  return (
    <div className="loan-application-detail-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <aside className="loan-application-detail" aria-label="Loan application details">
        <header className="loan-application-detail__header">
          <div><span>{application.id} · {application.loanType} Loan</span><h2>{applicationName(application)}</h2><p>{application.branch} · {statusDateLabel} {application.submittedAt.slice(0, 10)}</p></div>
          <button type="button" onClick={onClose} aria-label="Close application details"><X size={18} /></button>
        </header>
        <div className="loan-application-detail__scroll">
          <DetailSection title="Application overview">
            <DetailGrid values={[
              ['Application ID', application.id],
              ['Loan type', `${application.loanType} Loan`],
              ['Status', application.status],
              ['Application date', application.applicationDate],
              [`${statusDateLabel} date`, application.submittedAt.slice(0, 10)],
              ['Assigned employee', application.assignedEmployee],
            ]} />
          </DetailSection>
          {isPersonal ? <PersonalDetails application={application} /> : <GroupDetails application={application} />}
          <DetailSection title="Verification details">
            <DetailGrid values={[
              ['Verification status', application.verificationStatus],
              ['Verification result', application.verificationResult],
              ['Assigned verification officer', application.verificationOfficer],
            ]} />
            {application.status === 'Pending Verification' && <div className="loan-workflow-actions"><button type="button" className="loan-primary" onClick={() => onStatusChange(application, 'Pending Approval', 'Verification passed (demo)')}>Mark verified (demo)</button><button type="button" className="loan-secondary" onClick={() => onStatusChange(application, 'Returned for Correction', 'Verification returned for correction (demo)')}>Return for correction</button></div>}
          </DetailSection>
          <DetailSection title="Assessment details">
            <DetailGrid values={[
              ['Assessment', 'Not recorded in existing form'],
              ['Assessment result', 'Not available'],
              ['Assessment note', 'No assessment data has been submitted.'],
            ]} />
          </DetailSection>
          <DetailSection title="Approval history">
            <DetailGrid values={[
              ['Current status', application.status],
              ['Current approval level', application.currentApprovalLevel],
              ['Assigned approver', application.assignedApprover],
            ]} />
            {application.status === 'Pending Approval' && <div className="loan-workflow-actions"><button type="button" className="loan-primary" onClick={() => onStatusChange(application, 'Approved', 'Application approved (demo)')}>Approve (demo)</button><button type="button" className="loan-secondary" onClick={() => onStatusChange(application, 'Rejected', 'Application rejected (demo)')}>Reject (demo)</button></div>}
          </DetailSection>
          <DetailSection title="Internal notes">{application.internalNotes.length ? application.internalNotes.map((note, index) => <p className="loan-detail-note" key={`${note}-${index}`}>{note}</p>) : <p className="loan-detail-empty">No internal notes recorded.</p>}</DetailSection>
          <DetailSection title="Activity timeline">
            <ol className="loan-application-timeline">{application.activity.map((activity, index) => <li key={`${activity.action}-${index}`}><i /><div><strong>{activity.action}</strong><span>{activity.actor} · {new Date(activity.date).toLocaleString()}</span>{activity.note && <p>{activity.note}</p>}</div></li>)}</ol>
          </DetailSection>
        </div>
      </aside>
    </div>
  )
}

function PersonalDetails({ application }: { application: PersonalLoanApplication }) {
  return (
    <>
      <DetailSection title="Applicant / member information">
        <DetailGrid values={[
          ['Member name', application.applicantName],
          ['Member ID', application.memberId],
          ['Mobile number', application.mobileNumber],
          ['Branch', application.branch],
          ['Registration date', application.member.registrationDate],
          ['KYC status', application.member.kycStatus],
          ['Existing active loans', application.member.existingActiveLoans ?? 'Not assessed'],
          ['Address', application.member.address],
        ]} />
      </DetailSection>
      <DetailSection title="Loan details">
        <DetailGrid values={[
          ['Product', application.loan.product],
          ['Purpose', application.purpose],
          ['Requested amount', formatLoanCurrency(application.requestedAmount)],
          ['Loan duration', `${application.loan.duration} ${application.loan.durationUnit.toLowerCase()}`],
          ['Application remarks', application.loan.remarks],
        ]} />
      </DetailSection>
      <DetailSection title="Interest, charges & assessment inputs">
        <DetailGrid values={[
          ['Interest method', application.interest.method],
          ['Annual interest rate', `${application.interest.annualRate}%`],
          ['Processing fee', formatLoanCurrency(application.interest.processingFee)],
          ['Insurance charge', formatLoanCurrency(application.interest.insuranceCharge)],
          ['Other charges', formatLoanCurrency(application.interest.otherCharges)],
          ['Penalty configuration', application.interest.penaltyAmount > 0
            ? `${formatLoanCurrency(application.interest.penaltyAmount)} per overdue ${getPenaltyPeriodLabel(application.repayment.frequency, application.repayment.customIntervalDays)}, after ${application.repayment.gracePeriod} grace`
            : 'No penalty'],
          ['Estimated interest', formatLoanCurrency(application.interest.estimatedInterest)],
          ['Estimated repayment', formatLoanCurrency(application.interest.estimatedTotalRepayment)],
          ['Estimated instalment', formatLoanCurrency(application.interest.estimatedInstalment)],
        ]} />
      </DetailSection>
      <DetailSection title="Repayment configuration">
        <DetailGrid values={[
          ['Frequency', application.repayment.frequency],
          ['First repayment date', application.repayment.firstRepaymentDate],
          ['Number of instalments', application.repayment.numberOfInstalments],
          ['Grace period', application.repayment.gracePeriod],
          ['Non-working day adjustment', application.repayment.nonWorkingDayAdjustment],
          ['Instalment rounding', application.repayment.roundingMethod],
        ]} />
      </DetailSection>
      <DetailSection title="Guarantor information">
        <DetailGrid values={[
          ['Name', application.guarantor.name],
          ['Relationship', application.guarantor.relationship],
          ['Mobile number', application.guarantor.mobileNumber],
          ['Address', application.guarantor.address],
          ['Identity verification', application.guarantor.identityVerificationStatus],
        ]} />
      </DetailSection>
      <DocumentsSection documents={application.documents} />
      <DetailSection title="Personal and financial information"><p className="loan-detail-empty">The submitted form contains member profile and loan information only; additional financial assessment data is not collected by the current form.</p></DetailSection>
    </>
  )
}

function GroupDetails({ application }: { application: GroupLoanApplication }) {
  return (
    <>
      <DetailSection title="Group information">
        <DetailGrid values={[
          ['Group name', application.group.name],
          ['Group ID', application.group.id],
          ['Group leader', application.group.leaderName],
          ['Number of members', application.group.memberCount],
          ['Branch', application.branch],
          ['Meeting day', application.group.meetingDay],
          ['Group formation date', application.group.formedOn],
          ['Mobile number', application.mobileNumber],
        ]} />
        <div className="loan-detail-members">{application.group.members.map(member => <article key={member.id}><strong>{member.name}</strong><span>{member.id} · KYC {member.kycStatus}</span><b>Savings {formatLoanCurrency(member.savingsBalance)}</b></article>)}</div>
      </DetailSection>
      <DetailSection title="Group loan details">
        <DetailGrid values={[
          ['Product', application.loan.product],
          ['Remarks', application.loan.remarks],
          ['Purpose', application.purpose],
          ['Requested group amount', formatLoanCurrency(application.requestedAmount)],
          ['Tenure', `${application.loan.tenureMonths} months`],
          ['Application date', application.applicationDate],
          ['Assigned employee', application.assignedEmployee],
        ]} />
      </DetailSection>
      <DetailSection title="Pricing & repayment configuration">
        <DetailGrid values={[
          ['Interest method', application.terms.interestMethod],
          ['Annual interest rate', `${application.terms.annualRate}%`],
          ['Repayment frequency', application.terms.frequency],
          ['Processing fee', formatLoanCurrency(application.terms.processingFee)],
          ['Insurance charge', formatLoanCurrency(application.terms.insuranceCharge)],
          ['First repayment date', application.terms.firstRepaymentDate],
          ['Estimated interest', formatLoanCurrency(application.terms.estimatedInterest)],
          ['Estimated total repayment', formatLoanCurrency(application.terms.estimatedTotalRepayment)],
          ['Estimated instalment', formatLoanCurrency(application.terms.estimatedInstalment)],
          ['Indicative per-member principal', formatLoanCurrency(application.terms.perMemberPrincipal)],
          ['Indicative per-member instalment', formatLoanCurrency(application.terms.perMemberInstalment)],
          ['Number of instalments', application.terms.numberOfInstalments],
          ['Meeting-day adjustment', application.terms.meetingDayAdjustment],
        ]} />
      </DetailSection>
      <DocumentsSection documents={application.documents} />
      <DetailSection title="Personal and financial information"><p className="loan-detail-empty">The submitted group form captures group membership and loan terms; additional financial assessment data is not collected by the current form.</p></DetailSection>
    </>
  )
}

function DocumentsSection({ documents }: { documents: LoanApplication['documents'] }) {
  return (
    <DetailSection title="Uploaded documents">
      {documents.length ? <div className="loan-detail-documents">{documents.map((document, index) => <article key={`${document.category}-${document.name}-${index}`}><FileText size={16} /><span><strong>{document.name}</strong><small>{document.category ? `${document.category.replaceAll('_', ' ')} · ` : ''}{document.type || 'File'} · {Math.ceil(document.size / 1024)} KB</small></span></article>)}</div> : <p className="loan-detail-empty">No documents were attached to this submission. The frontend does not upload documents to a server.</p>}
    </DetailSection>
  )
}
