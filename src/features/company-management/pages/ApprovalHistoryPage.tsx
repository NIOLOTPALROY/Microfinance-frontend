import { useMemo, useState } from 'react'
import { BadgeCheck, ClipboardCheck, Clock3, FileClock, Search, ShieldAlert, XCircle } from 'lucide-react'
import {
  CompanyMetricCards,
  CompanyNotice,
  CompanyPage,
  CompanyStatusBadge,
  CompanyTable,
} from '../components/CompanyUI'

const workflowStages = [
  { title: 'Draft', description: 'Declaration prepared; not submitted.', icon: FileClock },
  { title: 'Submitted', description: 'Submitted for review by an authorized user.', icon: ClipboardCheck },
  { title: 'Under Review', description: 'Company, board and compliance checks are pending.', icon: Clock3 },
  { title: 'Approved / Rejected', description: 'Final decision requires server-enforced authorization.', icon: BadgeCheck },
  { title: 'Payment Processing', description: 'Only after all approvals and checks pass.', icon: ShieldAlert },
  { title: 'Paid', description: 'Payment confirmation comes from the payment ledger.', icon: BadgeCheck },
]

const requiredChecks = [
  'Eligible distributable profit is available and sufficient',
  'Board/company authorization reference is verified',
  'Shareholder approval is recorded where required',
  'RBI compliance review is verified',
  'Shareholder dividend rights are legally verified',
  'Tax and statutory deductions are calculated',
]

export default function ApprovalHistoryPage() {
  const [query, setQuery] = useState('')
  const matchingChecks = useMemo(() => requiredChecks.filter(check =>
    check.toLowerCase().includes(query.trim().toLowerCase()),
  ), [query])

  return (
    <CompanyPage
      title="Approval & History"
      description="Review the dividend approval lifecycle and immutable audit history. No approval or payment action is available in this frontend preview."
      icon={ClipboardCheck}
    >
      <CompanyMetricCards metrics={[
        { label: 'Pending approvals', value: '0', detail: 'No live declarations loaded', icon: Clock3, tone: 'amber' },
        { label: 'Approvals completed', value: '0', detail: 'No approval history connected', icon: BadgeCheck, tone: 'green' },
        { label: 'Rejected declarations', value: '0', detail: 'Rejection reasons are server-recorded', icon: XCircle, tone: 'violet' },
      ]} />
      <section className="company-workflow" aria-label="Dividend workflow">
        <div className="company-section-heading"><div><h2>Dividend workflow</h2><p>Every transition must be validated and audited by the backend.</p></div><CompanyStatusBadge tone="amber">Awaiting integration</CompanyStatusBadge></div>
        <ol className="company-workflow__steps">
          {workflowStages.map(({ title, description, icon: Icon }, index) => (
            <li key={title}>
              <span className="company-workflow__number">{index + 1}</span>
              <i><Icon size={16} aria-hidden="true" /></i>
              <div><strong>{title}</strong><small>{description}</small></div>
            </li>
          ))}
        </ol>
      </section>
      <section className="company-compliance">
        <header><span><ShieldAlert size={17} aria-hidden="true" /></span><div><h2>Mandatory approval checks</h2><p>Final approval and payment must remain blocked until each applicable check is confirmed by the server.</p></div></header>
        <label className="company-search company-compliance__search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Filter required checks" aria-label="Filter required approval checks" /></label>
        {matchingChecks.length ? <ul>{matchingChecks.map(check => <li key={check}><CompanyStatusBadge tone="amber">Not verified</CompanyStatusBadge><span>{check}</span></li>)}</ul> : <p className="company-empty-note">No required checks match this filter.</p>}
        <div className="company-compliance__actions">
          <button type="button" className="company-button" disabled title="Approvals are unavailable until server-side permissions and compliance checks are implemented">Approve · Disabled</button>
          <button type="button" className="company-button company-button--danger" disabled title="Rejections are unavailable until the backend records an immutable audit entry">Reject · Disabled</button>
          <button type="button" className="company-button company-button--secondary" disabled title="Payment processing is unavailable until the backend is connected">Mark paid · Disabled</button>
        </div>
      </section>
      <CompanyNotice tone="warning">
        Client-side role checks are not an approval control. The backend must enforce the approver permission, board/company authorization, RBI compliance, eligible-profit limit, workflow state and immutable audit log.
      </CompanyNotice>
      <CompanyTable
        columns={[
          { key: 'declaration', label: 'Declaration' },
          { key: 'stage', label: 'Approval stage' },
          { key: 'approver', label: 'Approver' },
          { key: 'approvalDate', label: 'Approval date' },
          { key: 'status', label: 'Status' },
          { key: 'remarks', label: 'Remarks' },
          { key: 'rejectionReason', label: 'Rejection reason' },
          { key: 'supportingDocument', label: 'Supporting document' },
        ]}
        rows={[]}
        emptyMessage="No approval or audit records are available in demo mode."
      />
    </CompanyPage>
  )
}
