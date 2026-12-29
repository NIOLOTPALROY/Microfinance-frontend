import { printSheet } from '@/printing/printSheet'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowDownToLine,
  BadgeCheck,
  CalendarDays,
  Check,
  Clock3,
  FileCheck2,
  FileText,
  LockKeyhole,
  Plus,
  Printer,
  Search,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import useAuth from '../../auth/hooks/useAuth'
import type { MemberBranch } from '../../members/services/memberService'
import type { EmployeeDirectoryRecord } from '../types'
import hrWorkflowService, {
  type AttendanceRecord,
  type HrReport,
  type JoiningLetterRecord,
  type LeaveRequestRecord,
  type OfferLetterRecord,
  type SalaryComponent,
  type SalaryRecord,
  type SalarySlip,
} from '../services/hrWorkflowService'
import type { HrWorkflowPageName } from '../data/hrWorkflowPages'
import '../styles/hr-workflows.css'
import { notifyError, notifySuccess } from '../../../services/notifications'

const salaryViewPermission = 'hr.salary_records.read'
type Props = {
  activePage: HrWorkflowPageName
  employees: EmployeeDirectoryRecord[]
  branches: MemberBranch[]
  branchError: string
  onOpenSalaries: () => void
  onViewProfile: (employee: EmployeeDirectoryRecord) => void
}

type LetterPreview = {
  number: string
  name: string
  employeeNumber: string
  designation: string
  branch: string
  type: string
  issueDate: string
  joiningDate: string
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7)
}

function formatMonth(value: string) {
  if (!value) return 'Select month'
  const date = new Date(`${value.slice(0, 7)}-01T00:00:00`)
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value)
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function label(value: string) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, character => character.toUpperCase())
}

function StatusBadge({ children }: { children: string }) {
  return <span className={`hr-status hr-status--${children.toLowerCase().replaceAll(' ', '-')}`}>{children}</span>
}

function SummaryCards({ items }: { items: Array<{ label: string; value: string | number; hint: string; icon: ReactNode }> }) {
  return <section className="hr-workflow-stats">{items.map(item => (
    <article className="hr-workflow-stat" key={item.label}>
      <span className="hr-workflow-stat__icon">{item.icon}</span>
      <div><span>{item.label}</span><strong>{item.value}</strong><small>{item.hint}</small></div>
    </article>
  ))}</section>
}

function LetterPreviewDialog({ letter, onClose }: { letter: LetterPreview; onClose: () => void }) {
  return (
    <div className="hr-letter-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <article className="hr-letter-preview" role="dialog" aria-modal="true" aria-labelledby="hr-letter-title">
        <header>
          <div className="hr-letter-brand"><span>AM</span><div><strong>AM Door To Door Micro Foundation</strong><small>PEOPLE OPERATIONS</small></div></div>
          <button type="button" className="hr-icon-button" onClick={onClose} aria-label="Close preview"><X size={18} /></button>
        </header>
        <div className="hr-letter-paper">
          <p>{formatDate(letter.issueDate)} · {letter.number}</p>
          <h2 id="hr-letter-title">{letter.type}</h2>
          <p>To,<br /><strong>{letter.name}</strong><br />{letter.employeeNumber}</p>
          <p>Dear {letter.name.split(' ')[0]},</p>
          <p>This letter confirms your position as <strong>{letter.designation || 'Employee'}</strong> at the <strong>{letter.branch || 'assigned branch'}</strong>, with a joining date of <strong>{formatDate(letter.joiningDate)}</strong>.</p>
          <p className="hr-letter-signoff">Regards,<br /><strong>Human Resources</strong><br />AM Door To Door Micro Foundation</p>
        </div>
        <footer><span>Generated from stored HR records</span><button type="button" className="hr-secondary-button" onClick={() => void printSheet({ title: letter.type, reference: letter.number, date: letter.issueDate, content: '.hr-letter-preview' })}><Printer size={14} /> Print / Save PDF</button></footer>
      </article>
    </div>
  )
}

function SalarySlipDialog({ slip, onClose }: { slip: SalarySlip; onClose: () => void }) {
  return (
    <div className="hr-slip-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <article className="hr-slip-preview" role="dialog" aria-modal="true" aria-labelledby="hr-slip-title">
        <header>
          <div className="hr-letter-brand"><span>AM</span><div><strong>AM Door To Door Micro Foundation</strong><small>SALARY STATEMENT</small></div></div>
          <button type="button" className="hr-icon-button" onClick={onClose} aria-label="Close salary slip"><X size={18} /></button>
        </header>
        <section>
          <h2 id="hr-slip-title">Salary slip · {formatMonth(slip.salary_month)}</h2>
          <dl>
            <div><dt>Employee</dt><dd>{slip.employee_name}</dd></div>
            <div><dt>Employee ID</dt><dd>{slip.employee_number}</dd></div>
            <div><dt>Branch</dt><dd>{slip.branch_name ?? '—'}</dd></div>
            <div><dt>Paid days</dt><dd>{slip.paid_days}</dd></div>
            <div><dt>Payment date</dt><dd>{formatDate(slip.payment_date)}</dd></div>
            <div><dt>Payment status</dt><dd>{label(slip.payment_status)}</dd></div>
            <div><dt>Basic salary</dt><dd>{formatCurrency(slip.basic_salary)}</dd></div>
            {slip.allowances.map(item => <div key={`allowance-${item.name}`}><dt>{item.name}</dt><dd>{formatCurrency(item.amount)}</dd></div>)}
            <div><dt>Gross salary</dt><dd>{formatCurrency(slip.gross_salary)}</dd></div>
            {slip.deductions.map(item => <div key={`deduction-${item.name}`}><dt>{item.name}</dt><dd>−{formatCurrency(item.amount)}</dd></div>)}
            <div><dt>Net salary</dt><dd>{formatCurrency(slip.net_salary)}</dd></div>
          </dl>
        </section>
        <footer><span>Generated from stored payroll records</span><button type="button" className="hr-secondary-button" onClick={() => void printSheet({ title: 'Salary slip', reference: slip.employee_number, content: '.hr-slip-preview' })}><Printer size={14} /> Print / Save PDF</button></footer>
      </article>
    </div>
  )
}

function SearchTools({
  query,
  onQueryChange,
  branch,
  onBranchChange,
  branches,
}: {
  query: string
  onQueryChange: (value: string) => void
  branch: string
  onBranchChange: (value: string) => void
  branches: string[]
}) {
  return (
    <div className="hr-workflow-tools">
      <label className="hr-search"><Search size={16} /><input type="search" value={query} onChange={event => onQueryChange(event.target.value)} placeholder="Search name, ID, or record" aria-label="Search HR records" /></label>
      <label className="hr-workflow-branch"><span className="hr-sr-only">Branch</span><select value={branch} onChange={event => onBranchChange(event.target.value)}><option value="">All branches</option>{branches.map(name => <option key={name}>{name}</option>)}</select></label>
    </div>
  )
}

function Empty({ children }: { children: string }) {
  return <div className="hr-empty-state"><FileText size={24} /><strong>{children}</strong><span>Records created in HR management appear here.</span></div>
}

function sumComponents(components: SalaryComponent[]) {
  return components.reduce((total, component) => total + Number(component.amount), 0)
}

function parseComponent(name: string, amount: string): SalaryComponent[] {
  return name.trim() && Number(amount) > 0 ? [{ name: name.trim(), amount: Number(amount) }] : []
}

export default function HrWorkflowPage({ activePage, employees, branches: branchRecords, branchError, onViewProfile, onOpenSalaries }: Props) {
  const { hasPermission, hasRole } = useAuth()
  const canViewSalary = hasRole('admin') || hasPermission(salaryViewPermission)
  const canViewSalarySlips = hasRole('admin') || hasPermission('hr.salary_slips.read')
  const canCreateOffer = hasRole('admin')
    || (hasPermission('hr.offer_letters.create') && hasPermission('branches.read'))
  const canUpdateOffer = hasRole('admin') || hasPermission('hr.offer_letters.update')
  const canCreateJoining = hasRole('admin') || hasPermission('hr.joining_letters.create')
  const canUpdateJoining = hasRole('admin') || hasPermission('hr.joining_letters.update')
  const canManageAttendance = hasRole('admin') || hasPermission('hr.attendance.manage')
  const canCreateLeave = hasRole('admin') || hasPermission('hr.leave_requests.create')
  const canReviewLeave = hasRole('admin') || hasPermission('hr.leave_requests.review')
  const canCreateSalary = hasRole('admin') || hasPermission('hr.salary_records.create')
  const canUpdateSalary = hasRole('admin') || hasPermission('hr.salary_records.update')
  const canGenerateSalarySlips = hasRole('admin') || hasPermission('hr.salary_slips.generate')
  const canUpdateSalarySlips = hasRole('admin') || hasPermission('hr.salary_slips.update')
  const [query, setQuery] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('')
  const [month, setMonth] = useState(currentMonth)
  const [loadedKey, setLoadedKey] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<{ key: string; message: string } | null>(null)
  const [previewLetter, setPreviewLetter] = useState<LetterPreview | null>(null)
  const [previewSlip, setPreviewSlip] = useState<SalarySlip | null>(null)
  const [offers, setOffers] = useState<OfferLetterRecord[]>([])
  const [joiningLetters, setJoiningLetters] = useState<JoiningLetterRecord[]>([])
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestRecord[]>([])
  const [salaryRecords, setSalaryRecords] = useState<SalaryRecord[]>([])
  const [salarySlips, setSalarySlips] = useState<SalarySlip[]>([])
  const [generation, setGeneration] = useState<{ status: 'pending' | 'done' | 'error'; message: string } | null>(null)
  const [report, setReport] = useState<HrReport | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [salaryEditId, setSalaryEditId] = useState('')
  const [offerForm, setOfferForm] = useState({
    candidate_name: '', candidate_email: '', mobile_number: '', designation: '',
    department: '', branch_id: '', issue_date: today(), joining_date: today(), offered_salary: '',
  })
  const [joiningForm, setJoiningForm] = useState({ employee_id: '', issue_date: today(), joining_date: today() })
  const [attendanceForm, setAttendanceForm] = useState({
    employee_id: '', attendance_date: today(), status: 'present' as AttendanceRecord['status'],
    check_in: '', check_out: '', notes: '',
  })
  const [leaveForm, setLeaveForm] = useState({
    employee_id: '', leave_type: '', start_date: today(), end_date: today(), days: '1', reason: '',
  })
  const [salaryForm, setSalaryForm] = useState({
    employee_id: '', salary_method: 'fixed_monthly' as SalaryRecord['salary_method'],
    basic_salary: '', allowance_name: '', allowance_amount: '',
    deduction_name: '', deduction_amount: '', effective_date: today(), notes: '',
  })

  const branchNames = useMemo(() => [...new Set([
    ...branchRecords.map(branch => branch.name),
    ...employees.map(employee => employee.branchName).filter(Boolean),
  ])].sort(), [branchRecords, employees])
  const queryValue = query.trim().toLowerCase()
  const loadKey = `${activePage}:${month}:${canViewSalary}:${canViewSalarySlips}:${reloadToken}`
  const loading = loadedKey !== loadKey
  const error = loadError?.key === loadKey ? loadError.message : ''
  const filtered = <T extends { employee_name?: string; employee_number?: string; branch_name?: string | null }>(rows: T[]) =>
    rows.filter(row =>
      (!selectedBranch || row.branch_name === selectedBranch) &&
      (!queryValue || `${row.employee_name ?? ''} ${row.employee_number ?? ''}`.toLowerCase().includes(queryValue)),
    )
  const filteredOffers = offers.filter(row =>
    (!selectedBranch || row.branch_name === selectedBranch) &&
    (!queryValue || `${row.offer_number} ${row.candidate_name} ${row.designation} ${row.status}`.toLowerCase().includes(queryValue)),
  )
  const filteredJoining = joiningLetters.filter(row =>
    (!selectedBranch || row.branch_name === selectedBranch) &&
    (!queryValue || `${row.letter_number} ${row.employee_name} ${row.employee_number} ${row.status}`.toLowerCase().includes(queryValue)),
  )
  const filteredLeaves = filtered(leaveRequests)
  const filteredSalary = filtered(salaryRecords)
  const filteredSlips = filtered(salarySlips)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        switch (activePage) {
          case 'Offer Letters':
            setOffers(await hrWorkflowService.listOfferLetters())
            break
          case 'Joining Letters':
            setJoiningLetters(await hrWorkflowService.listJoiningLetters())
            break
          case 'Attendance':
            setAttendance(await hrWorkflowService.listAttendance(month))
            break
          case 'Leave Management':
            setLeaveRequests(await hrWorkflowService.listLeaveRequests())
            break
          case 'Salary Management':
            if (canViewSalary) setSalaryRecords(await hrWorkflowService.listSalaryRecords())
            break
          case 'Salary Slips':
            if (canViewSalarySlips) {
              const slips = month ? await hrWorkflowService.listSalarySlips(month) : []
              if (active) setSalarySlips(slips)
            }
            break
          case 'HR Reports':
            setReport(await hrWorkflowService.getReport(month))
            break
        }
        if (active) setLoadError(null)
      } catch (requestError) {
        if (active) {
          setLoadError({
            key: loadKey,
            message: requestError instanceof Error ? requestError.message : 'Could not load HR records.',
          })
        }
      } finally {
        if (active) setLoadedKey(loadKey)
      }
    }
    void load()
    return () => { active = false }
  }, [activePage, canViewSalary, canViewSalarySlips, loadKey, month])

  async function perform(action: () => Promise<void>, successMessage: string) {
    setSaving(true)
    try {
      await action()
      setLoadError(null)
      notifySuccess(successMessage)
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'The HR request could not be completed.'
      setLoadError({ key: loadKey, message })
      notifyError(message)
    } finally {
      setSaving(false)
    }
  }

  async function generateSlips() {
    if (saving || !month) return
    setSaving(true)
    setGeneration({ status: 'pending', message: `Generating slips for ${period}…` })
    try {
      const { data, generated_count: count } = await hrWorkflowService.generateSalarySlips(month)
      setSalarySlips(data)
      let message = `Payroll register updated for ${period}.`
      if (!data.length) {
        message = `No active employee has a salary record effective by the end of ${period}.`
      } else if (count === 0) {
        message = `All eligible employees already have slips for ${period}. Existing slips are unchanged.`
      } else if (count !== undefined) {
        message = `Generated ${count} new salary ${count === 1 ? 'slip' : 'slips'} for ${period}. Select Preview to review or print.`
      }
      setGeneration({ status: 'done', message })
    } catch (requestError) {
      setGeneration({
        status: 'error',
        message: requestError instanceof Error ? requestError.message : 'Could not generate salary slips. Please try again.',
      })
    } finally {
      setSaving(false)
    }
  }

  async function reloadList() {
    switch (activePage) {
      case 'Offer Letters': setOffers(await hrWorkflowService.listOfferLetters()); break
      case 'Joining Letters': setJoiningLetters(await hrWorkflowService.listJoiningLetters()); break
      case 'Attendance': setAttendance(await hrWorkflowService.listAttendance(month)); break
      case 'Leave Management': setLeaveRequests(await hrWorkflowService.listLeaveRequests()); break
      case 'Salary Management': setSalaryRecords(await hrWorkflowService.listSalaryRecords()); break
      case 'Salary Slips': setSalarySlips(await hrWorkflowService.listSalarySlips(month)); break
      case 'HR Reports': setReport(await hrWorkflowService.getReport(month)); break
    }
  }

  function submit(handler: (event: FormEvent<HTMLFormElement>) => void) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      handler(event)
    }
  }

  function previewOffer(offer: OfferLetterRecord) {
    setPreviewLetter({
      number: offer.offer_number, name: offer.candidate_name,
      employeeNumber: offer.employee_id ?? 'Candidate', designation: offer.designation,
      branch: offer.branch_name, type: 'Offer Letter',
      issueDate: offer.issue_date, joiningDate: offer.joining_date,
    })
  }

  function previewJoining(letter: JoiningLetterRecord) {
    setPreviewLetter({
      number: letter.letter_number, name: letter.employee_name,
      employeeNumber: letter.employee_number, designation: letter.designation ?? '',
      branch: letter.branch_name ?? '', type: 'Joining Letter',
      issueDate: letter.issue_date, joiningDate: letter.joining_date,
    })
  }

  function downloadReport() {
    if (!report) return
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `hr-report-${report.month}.json`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  const searchTools = (
    <SearchTools query={query} onQueryChange={setQuery} branch={selectedBranch}
      onBranchChange={setSelectedBranch} branches={branchNames} />
  )
  const formAction = {
    'Offer Letters': canCreateOffer && 'Create offer',
    'Joining Letters': canCreateJoining && 'Issue letter',
    Attendance: canManageAttendance && 'Mark attendance',
    'Leave Management': canCreateLeave && 'Record leave',
    'Salary Management': canViewSalary && canCreateSalary && 'Add salary',
    'Salary Slips': null,
    'HR Reports': null,
  }[activePage]

  const period = formatMonth(month)
  const descriptions: Record<HrWorkflowPageName, string> = {
    'Offer Letters': 'Create, track, and preview candidate offer letters.',
    'Joining Letters': 'Issue and track employee joining letters.',
    Attendance: 'Record and review monthly employee attendance.',
    'Leave Management': 'Record employee leave and approve or reject requests.',
    'Salary Management': 'Manage employee pay, allowances, deductions and effective dates.',
    'Salary Slips': 'Generate monthly payroll snapshots and track payments.',
    'HR Reports': 'Review and export monthly headcount, attendance, leave, and payroll reports.',
  }

  return (
    <main className="hr-page hr-workflow-page">
      <header className="hr-page-header">
        <div><p>PEOPLE OPERATIONS</p><h1>{activePage}</h1><span>{descriptions[activePage]}</span></div>
        {formAction && !salaryEditId && !loading && !error && (
          <button type="button" className="hr-hero-action" disabled={saving} aria-expanded={formOpen} onClick={() => setFormOpen(open => !open)}>
            {formOpen ? <X size={16} /> : <Plus size={16} />}{formOpen ? 'Close form' : formAction}
          </button>
        )}
      </header>
      {error && <div className="hr-form-error" role="alert">{error} <button type="button" className="hr-secondary-button" onClick={() => setReloadToken(token => token + 1)}>Retry</button></div>}
      {branchError && activePage === 'Offer Letters' && <div className="hr-form-error" role="alert">{branchError}</div>}
      {loading && <div className="hr-data-notice" role="status">Loading {activePage.toLowerCase()}…</div>}
      {!loading && !error && <>
        {activePage === 'Offer Letters' && <>
          <SummaryCards items={[
            { label: 'Total offers', value: offers.length, hint: 'All candidates', icon: <FileText size={17} /> },
            { label: 'Awaiting response', value: offers.filter(row => row.status === 'sent').length, hint: 'Sent to candidates', icon: <Clock3 size={17} /> },
            { label: 'Accepted offers', value: offers.filter(row => row.status === 'accepted').length, hint: 'Confirmed candidates', icon: <BadgeCheck size={17} /> },
          ]} />
          {formOpen && canCreateOffer && <section className="hr-card hr-workflow-card">
            <header className="hr-workflow-card-header"><div><h2>Create offer letter</h2><span>Saved to the HR register</span></div></header>
            <form className="hr-workflow-form hr-form-grid" onSubmit={submit(() => void perform(async () => {
              await hrWorkflowService.createOfferLetter({
                ...offerForm,
                candidate_email: offerForm.candidate_email || undefined,
                mobile_number: offerForm.mobile_number || undefined,
                offered_salary: offerForm.offered_salary ? Number(offerForm.offered_salary) : null,
              })
              await reloadList()
              setOfferForm(form => ({ ...form, candidate_name: '', candidate_email: '', mobile_number: '', designation: '', department: '', offered_salary: '' }))
            }, 'Offer letter created.'))}>
              <label>Candidate name<input required value={offerForm.candidate_name} onChange={e => setOfferForm({ ...offerForm, candidate_name: e.target.value })} /></label>
              <label>Email<input type="email" value={offerForm.candidate_email} onChange={e => setOfferForm({ ...offerForm, candidate_email: e.target.value })} /></label>
              <label>Mobile<input value={offerForm.mobile_number} onChange={e => setOfferForm({ ...offerForm, mobile_number: e.target.value })} /></label>
              <label>Designation<input required value={offerForm.designation} onChange={e => setOfferForm({ ...offerForm, designation: e.target.value })} /></label>
              <label>Department<input required value={offerForm.department} onChange={e => setOfferForm({ ...offerForm, department: e.target.value })} /></label>
              <label>Branch<select required value={offerForm.branch_id} onChange={e => setOfferForm({ ...offerForm, branch_id: e.target.value })}><option value="">{branchRecords.some(row => row.is_active) ? 'Select branch' : 'No active branches available'}</option>{branchRecords.filter(row => row.is_active).map(branch => <option value={branch.id} key={branch.id}>{branch.name}</option>)}</select></label>
              <label>Issue date<input type="date" required value={offerForm.issue_date} onChange={e => setOfferForm({ ...offerForm, issue_date: e.target.value })} /></label>
              <label>Joining date<input type="date" required value={offerForm.joining_date} onChange={e => setOfferForm({ ...offerForm, joining_date: e.target.value })} /></label>
              <label>Offered salary<input type="number" min="0" step="0.01" value={offerForm.offered_salary} onChange={e => setOfferForm({ ...offerForm, offered_salary: e.target.value })} /></label>
              <button className="hr-primary-button" disabled={saving}>Create offer</button>
            </form>
          </section>}
          <section className="hr-card hr-workflow-card">
            <header className="hr-workflow-card-header"><div><h2>Offer letter register</h2><span>{filteredOffers.length} matching records</span></div>{searchTools}</header>
            <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table"><thead><tr><th>Offer ID</th><th>Candidate</th><th>Position</th><th>Branch</th><th>Joining date</th><th>Status</th><th>Action</th></tr></thead><tbody>
              {filteredOffers.map(row => <tr key={row.id}><td data-label="Offer ID">{row.offer_number}</td><td data-label="Candidate"><strong>{row.candidate_name}</strong><small className="hr-table-subline">{row.candidate_email ?? row.mobile_number ?? 'Candidate'}</small></td><td data-label="Position">{row.designation}</td><td data-label="Branch">{row.branch_name}</td><td data-label="Joining date">{formatDate(row.joining_date)}</td><td data-label="Status"><StatusBadge>{label(row.status)}</StatusBadge></td><td data-label="Action" className="hr-workflow-actions"><button className="hr-row-action" type="button" onClick={() => previewOffer(row)}><FileText size={14} /> Preview</button>{canUpdateOffer && row.status === 'draft' && <button className="hr-row-action hr-row-action--approve" type="button" disabled={saving} onClick={() => void perform(async () => { await hrWorkflowService.updateOfferLetterStatus(row.id, 'sent'); await reloadList() }, 'Offer marked as sent.')}><Check size={14} /> Mark sent</button>}{canUpdateOffer && row.status === 'sent' && <><button className="hr-row-action hr-row-action--approve" type="button" disabled={saving} onClick={() => void perform(async () => { await hrWorkflowService.updateOfferLetterStatus(row.id, 'accepted'); await reloadList() }, 'Confirmed candidates.')}><Check size={14} /> Accept</button><button className="hr-row-action hr-row-action--reject" type="button" disabled={saving} onClick={() => void perform(async () => { await hrWorkflowService.updateOfferLetterStatus(row.id, 'declined'); await reloadList() }, 'Offer declined.')}><X size={14} /> Decline</button><button className="hr-row-action hr-row-action--reject" type="button" disabled={saving} onClick={() => void perform(async () => { await hrWorkflowService.updateOfferLetterStatus(row.id, 'withdrawn'); await reloadList() }, 'Offer withdrawn.')}><X size={14} /> Withdraw</button></>}</td></tr>)}
            </tbody></table>{!filteredOffers.length && <Empty>No matching offer letters</Empty>}</div>
          </section>
        </>}

        {activePage === 'Joining Letters' && <>
          <SummaryCards items={[
            { label: 'Joining letters', value: joiningLetters.length, hint: 'Stored letters', icon: <FileCheck2 size={17} /> },
            { label: 'Acknowledged', value: joiningLetters.filter(row => row.status === 'acknowledged').length, hint: 'Received by employee', icon: <Check size={17} /> },
            { label: 'Awaiting acknowledgement', value: joiningLetters.filter(row => row.status === 'issued').length, hint: 'Follow-up required', icon: <Clock3 size={17} /> },
          ]} />
          {formOpen && canCreateJoining && <section className="hr-card hr-workflow-card"><header className="hr-workflow-card-header"><div><h2>Issue joining letter</h2><span>Select an employee with a stored profile</span></div></header>
            <form className="hr-workflow-form hr-form-grid" onSubmit={submit(() => void perform(async () => {
              await hrWorkflowService.createJoiningLetter(joiningForm)
              await reloadList()
            }, 'Joining letter issued.'))}>
              <label>Employee<select required value={joiningForm.employee_id} onChange={e => setJoiningForm({ ...joiningForm, employee_id: e.target.value })}><option value="">Select employee</option>{employees.map(employee => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName} · {employee.employeeId}</option>)}</select></label>
              <label>Issue date<input type="date" required value={joiningForm.issue_date} onChange={e => setJoiningForm({ ...joiningForm, issue_date: e.target.value })} /></label>
              <label>Joining date<input type="date" required value={joiningForm.joining_date} onChange={e => setJoiningForm({ ...joiningForm, joining_date: e.target.value })} /></label>
              <button className="hr-primary-button" disabled={saving}>Issue letter</button>
            </form>
          </section>}
          <section className="hr-card hr-workflow-card"><header className="hr-workflow-card-header"><div><h2>Joining letter register</h2><span>{filteredJoining.length} matching records</span></div>{searchTools}</header>
            <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table"><thead><tr><th>Letter ID</th><th>Employee</th><th>Designation</th><th>Branch</th><th>Joining date</th><th>Status</th><th>Action</th></tr></thead><tbody>
              {filteredJoining.map(row => <tr key={row.id}><td data-label="Letter ID">{row.letter_number}</td><td data-label="Employee"><strong>{row.employee_name}</strong><small className="hr-table-subline">{row.employee_number}</small></td><td data-label="Designation">{row.designation ?? '—'}</td><td data-label="Branch">{row.branch_name ?? '—'}</td><td data-label="Joining date">{formatDate(row.joining_date)}</td><td data-label="Status"><StatusBadge>{label(row.status)}</StatusBadge></td><td data-label="Action" className="hr-workflow-actions"><button className="hr-row-action" type="button" onClick={() => previewJoining(row)}><FileText size={14} /> Preview</button>{canUpdateJoining && row.status === 'issued' && <button className="hr-row-action hr-row-action--approve" type="button" disabled={saving} onClick={() => void perform(async () => { await hrWorkflowService.acknowledgeJoiningLetter(row.id); await reloadList() }, 'Joining letter acknowledged.')}><Check size={14} /> Acknowledge</button>}</td></tr>)}
            </tbody></table>{!filteredJoining.length && <Empty>No matching joining letters</Empty>}</div>
          </section>
        </>}

        {activePage === 'Attendance' && <>
          <SummaryCards items={[
            { label: 'Employees', value: employees.length, hint: 'Current directory', icon: <Users size={17} /> },
            { label: 'Present', value: attendance.filter(row => row.status === 'present').length, hint: period, icon: <Check size={17} /> },
            { label: 'Absent', value: attendance.filter(row => row.status === 'absent').length, hint: period, icon: <CalendarDays size={17} /> },
            { label: 'Half days', value: attendance.filter(row => row.status === 'half_day').length, hint: period, icon: <Clock3 size={17} /> },
          ]} />
          {formOpen && canManageAttendance && <section className="hr-card hr-workflow-card"><header className="hr-workflow-card-header"><div><h2>Mark attendance</h2><span>One attendance record per employee and date</span></div></header>
            <form className="hr-workflow-form hr-form-grid" onSubmit={submit(() => void perform(async () => {
              await hrWorkflowService.saveAttendance({
                ...attendanceForm,
                check_in: attendanceForm.check_in || null,
                check_out: attendanceForm.check_out || null,
                notes: attendanceForm.notes || null,
              })
              await reloadList()
            }, 'Attendance saved.'))}>
              <label>Employee<select required value={attendanceForm.employee_id} onChange={e => setAttendanceForm({ ...attendanceForm, employee_id: e.target.value })}><option value="">Select employee</option>{employees.map(employee => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName} · {employee.employeeId}</option>)}</select></label>
              <label>Date<input type="date" required value={attendanceForm.attendance_date} onChange={e => setAttendanceForm({ ...attendanceForm, attendance_date: e.target.value })} /></label>
              <label>Status<select value={attendanceForm.status} onChange={e => setAttendanceForm({ ...attendanceForm, status: e.target.value as AttendanceRecord['status'] })}>{['present', 'absent', 'half_day', 'holiday', 'weekly_off'].map(status => <option key={status} value={status}>{label(status)}</option>)}</select></label>
              <label>Check in<input type="time" value={attendanceForm.check_in} onChange={e => setAttendanceForm({ ...attendanceForm, check_in: e.target.value })} /></label>
              <label>Check out<input type="time" value={attendanceForm.check_out} onChange={e => setAttendanceForm({ ...attendanceForm, check_out: e.target.value })} /></label>
              <label>Notes<input value={attendanceForm.notes} onChange={e => setAttendanceForm({ ...attendanceForm, notes: e.target.value })} /></label>
              <button className="hr-primary-button" disabled={saving}>Save attendance</button>
            </form>
          </section>}
          <section className="hr-card hr-workflow-card"><header className="hr-workflow-card-header"><div><h2>Monthly attendance register</h2><span>{attendance.length} attendance records</span></div><div className="hr-workflow-tools"><label className="hr-month"><span>Month</span><input type="month" value={month} onChange={e => setMonth(e.target.value)} /></label>{searchTools}</div></header>
            <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table"><thead><tr><th>Employee</th><th>Branch</th><th>Date</th><th>Status</th><th>Check in</th><th>Check out</th><th>Notes</th><th>Action</th></tr></thead><tbody>
              {filtered(attendance).map(row => <tr key={row.id}><td data-label="Employee"><strong>{row.employee_name}</strong><small className="hr-table-subline">{row.employee_number}</small></td><td data-label="Branch">{row.branch_name ?? '—'}</td><td data-label="Date">{formatDate(row.attendance_date)}</td><td data-label="Status"><StatusBadge>{label(row.status)}</StatusBadge></td><td data-label="Check in">{row.check_in ?? '—'}</td><td data-label="Check out">{row.check_out ?? '—'}</td><td data-label="Notes">{row.notes ?? '—'}</td><td data-label="Action"><button className="hr-row-action" type="button" onClick={() => { const employee = employees.find(item => item.id === row.employee_id); if (employee) onViewProfile(employee) }}><Users size={14} /> Profile</button></td></tr>)}
            </tbody></table>{!attendance.length && <Empty>No attendance records for this month</Empty>}</div>
          </section>
        </>}

        {activePage === 'Leave Management' && <>
          <SummaryCards items={[
            { label: 'Leave requests', value: leaveRequests.length, hint: 'Stored requests', icon: <CalendarDays size={17} /> },
            { label: 'Pending review', value: leaveRequests.filter(row => row.status === 'pending').length, hint: 'Action required', icon: <Clock3 size={17} /> },
            { label: 'Approved', value: leaveRequests.filter(row => row.status === 'approved').length, hint: 'Approved', icon: <Check size={17} /> },
            { label: 'Rejected', value: leaveRequests.filter(row => row.status === 'rejected').length, hint: 'Rejected', icon: <X size={17} /> },
          ]} />
          {formOpen && canCreateLeave && <section className="hr-card hr-workflow-card"><header className="hr-workflow-card-header"><div><h2>Record leave request</h2><span>HR can record requests made by any employee</span></div></header>
            <form className="hr-workflow-form hr-form-grid" onSubmit={submit(() => void perform(async () => {
              await hrWorkflowService.createLeaveRequest({ ...leaveForm, days: Number(leaveForm.days) })
              await reloadList()
              setLeaveForm(form => ({ ...form, leave_type: '', reason: '' }))
            }, 'Leave request recorded.'))}>
              <label>Employee<select required value={leaveForm.employee_id} onChange={e => setLeaveForm({ ...leaveForm, employee_id: e.target.value })}><option value="">Select employee</option>{employees.map(employee => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName} · {employee.employeeId}</option>)}</select></label>
              <label>Leave type<input required value={leaveForm.leave_type} onChange={e => setLeaveForm({ ...leaveForm, leave_type: e.target.value })} /></label>
              <label>Start date<input type="date" required value={leaveForm.start_date} onChange={e => setLeaveForm({ ...leaveForm, start_date: e.target.value })} /></label>
              <label>End date<input type="date" required value={leaveForm.end_date} onChange={e => setLeaveForm({ ...leaveForm, end_date: e.target.value })} /></label>
              <label>Days<input type="number" min="0.5" max="366" step="0.5" required value={leaveForm.days} onChange={e => setLeaveForm({ ...leaveForm, days: e.target.value })} /></label>
              <label>Reason<input required value={leaveForm.reason} onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })} /></label>
              <button className="hr-primary-button" disabled={saving}>Record request</button>
            </form>
          </section>}
          <section className="hr-card hr-workflow-card"><header className="hr-workflow-card-header"><div><h2>Leave register</h2><span>{filteredLeaves.length} matching requests</span></div>{searchTools}</header>
            <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table"><thead><tr><th>Employee</th><th>Branch</th><th>Leave type</th><th>Period</th><th>Days</th><th>Status</th><th>Actions</th></tr></thead><tbody>
              {filteredLeaves.map(row => <tr key={row.id}><td data-label="Employee"><strong>{row.employee_name}</strong><small className="hr-table-subline">{row.employee_number}</small></td><td data-label="Branch">{row.branch_name ?? '—'}</td><td data-label="Leave type">{row.leave_type}</td><td data-label="Period">{formatDate(row.start_date)} – {formatDate(row.end_date)}</td><td data-label="Days">{row.days}</td><td data-label="Status"><StatusBadge>{label(row.status)}</StatusBadge></td><td data-label="Actions" className="hr-workflow-actions">{row.status === 'pending' && canReviewLeave ? <><button className="hr-row-action hr-row-action--approve" disabled={saving} type="button" onClick={() => void perform(async () => { await hrWorkflowService.reviewLeaveRequest(row.id, 'approved'); await reloadList() }, 'Leave approved.')}><Check size={14} /> Approve</button><button className="hr-row-action hr-row-action--reject" disabled={saving} type="button" onClick={() => void perform(async () => { await hrWorkflowService.reviewLeaveRequest(row.id, 'rejected'); await reloadList() }, 'Leave rejected.')}><X size={14} /> Reject</button></> : <span>{row.review_note ?? (row.status === 'pending' ? 'Pending review' : 'Reviewed')}</span>}</td></tr>)}
            </tbody></table>{!filteredLeaves.length && <Empty>No leave requests</Empty>}</div>
          </section>
        </>}

        {activePage === 'Salary Management' && <>
          {!canViewSalary ? <section className="hr-workflow-restricted" role="status"><LockKeyhole size={25} /><h2>Salary access restricted</h2><p>Your account needs the <code>{salaryViewPermission}</code> permission to view compensation records.</p></section> : <>
            <SummaryCards items={[
              { label: 'Compensation records', value: salaryRecords.length, hint: 'All salary records', icon: <Users size={17} /> },
              { label: 'Monthly gross', value: formatCurrency(salaryRecords.reduce((sum, row) => sum + row.basic_salary + sumComponents(row.allowances), 0)), hint: 'Current listed records', icon: <Wallet size={17} /> },
              { label: 'Monthly net', value: formatCurrency(salaryRecords.reduce((sum, row) => sum + row.basic_salary + sumComponents(row.allowances) - sumComponents(row.deductions), 0)), hint: 'After listed deductions', icon: <BadgeCheck size={17} /> },
            ]} />
            {((formOpen && canCreateSalary) || (salaryEditId && canUpdateSalary)) && <section className="hr-card hr-workflow-card"><header className="hr-workflow-card-header"><div><h2>{salaryEditId ? 'Edit salary record' : 'Add compensation record'}</h2><span>Create a record with a new start date when compensation changes</span></div></header>
              <form className="hr-workflow-form hr-form-grid" onSubmit={submit(() => void perform(async () => {
                const allowances = parseComponent(salaryForm.allowance_name, salaryForm.allowance_amount)
                const deductions = parseComponent(salaryForm.deduction_name, salaryForm.deduction_amount)
                const input = {
                  salary_method: salaryForm.salary_method,
                  basic_salary: Number(salaryForm.basic_salary),
                  allowances,
                  deductions,
                  effective_date: salaryForm.effective_date,
                  notes: salaryForm.notes || undefined,
                }
                if (salaryEditId) {
                  await hrWorkflowService.updateSalaryRecord(salaryEditId, input)
                  setSalaryEditId('')
                  setFormOpen(false)
                } else {
                  await hrWorkflowService.createSalaryRecord({ ...input, employee_id: salaryForm.employee_id })
                }
                await reloadList()
                setSalaryForm(form => ({ ...form, basic_salary: '', allowance_name: '', allowance_amount: '', deduction_name: '', deduction_amount: '', notes: '' }))
              }, salaryEditId ? 'Salary record updated.' : 'Salary record created.'))}>
                {salaryEditId && <label>Employee<input readOnly value={salaryRecords.find(row => row.id === salaryEditId)?.employee_name ?? '—'} /></label>}
                {!salaryEditId && <label>Employee<select required value={salaryForm.employee_id} onChange={e => setSalaryForm({ ...salaryForm, employee_id: e.target.value })}><option value="">Select employee</option>{employees.map(employee => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName} · {employee.employeeId}</option>)}</select></label>}
                <label>Salary method<select value={salaryForm.salary_method} onChange={e => setSalaryForm({ ...salaryForm, salary_method: e.target.value as SalaryRecord['salary_method'] })}><option value="fixed_monthly">Fixed monthly</option><option value="attendance_based">Attendance based</option></select></label>
                <label>Basic salary<input type="number" min="0" step="0.01" required value={salaryForm.basic_salary} onChange={e => setSalaryForm({ ...salaryForm, basic_salary: e.target.value })} /></label>
                <label>Allowance name<input value={salaryForm.allowance_name} onChange={e => setSalaryForm({ ...salaryForm, allowance_name: e.target.value })} /></label>
                <label>Allowance amount<input type="number" min="0" step="0.01" value={salaryForm.allowance_amount} onChange={e => setSalaryForm({ ...salaryForm, allowance_amount: e.target.value })} /></label>
                <label>Deduction name<input value={salaryForm.deduction_name} onChange={e => setSalaryForm({ ...salaryForm, deduction_name: e.target.value })} /></label>
                <label>Deduction amount<input type="number" min="0" step="0.01" value={salaryForm.deduction_amount} onChange={e => setSalaryForm({ ...salaryForm, deduction_amount: e.target.value })} /></label>
                <label>Effective date<input type="date" required value={salaryForm.effective_date} onChange={e => setSalaryForm({ ...salaryForm, effective_date: e.target.value })} /></label>
                <label>Notes<input value={salaryForm.notes} onChange={e => setSalaryForm({ ...salaryForm, notes: e.target.value })} /></label>
                <div className="hr-salary-actions">
                  {salaryEditId && <button className="hr-secondary-button" type="button" disabled={saving} onClick={() => { setSalaryEditId(''); setFormOpen(false) }}>Cancel</button>}
                  <button className="hr-primary-button" disabled={saving}>{salaryEditId ? 'Update salary' : 'Save salary'}</button>
                </div>
              </form>
            </section>}
            <section className="hr-card hr-workflow-card"><header className="hr-workflow-card-header"><div><h2>Compensation register</h2><span>{filteredSalary.length} matching records</span></div>{searchTools}</header>
              <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table"><thead><tr><th>Employee</th><th>Branch</th><th>Method</th><th>Basic</th><th>Allowances</th><th>Deductions</th><th>Effective</th><th>Action</th></tr></thead><tbody>
                {filteredSalary.map(row => <tr key={row.id}><td data-label="Employee"><strong>{row.employee_name}</strong><small className="hr-table-subline">{row.employee_number}</small></td><td data-label="Branch">{row.branch_name ?? '—'}</td><td data-label="Method">{label(row.salary_method)}</td><td data-label="Basic">{formatCurrency(row.basic_salary)}</td><td data-label="Allowances">{formatCurrency(sumComponents(row.allowances))}</td><td data-label="Deductions">{formatCurrency(sumComponents(row.deductions))}</td><td data-label="Effective">{formatDate(row.effective_date)}</td><td data-label="Action">{canUpdateSalary && <button className="hr-row-action" type="button" onClick={() => { setSalaryEditId(row.id); document.getElementById('employee-management')?.scrollTo({ top: 0 }); setSalaryForm({ employee_id: row.employee_id, salary_method: row.salary_method, basic_salary: String(row.basic_salary), allowance_name: row.allowances[0]?.name ?? '', allowance_amount: String(row.allowances[0]?.amount ?? ''), deduction_name: row.deductions[0]?.name ?? '', deduction_amount: String(row.deductions[0]?.amount ?? ''), effective_date: row.effective_date, notes: row.notes ?? '' }) }}>Edit</button>}</td></tr>)}
              </tbody></table>{!filteredSalary.length && <Empty>No compensation records</Empty>}</div>
            </section>
          </>}
        </>}

        {activePage === 'Salary Slips' && <>
          {!canViewSalarySlips ? <section className="hr-workflow-restricted" role="status"><LockKeyhole size={25} /><h2>Salary access restricted</h2><p>Your account needs the <code>hr.salary_slips.read</code> permission to view salary slips.</p></section> : <>
            <SummaryCards items={[
              { label: 'Salary statements', value: salarySlips.length, hint: period, icon: <FileText size={17} /> },
              { label: 'Paid', value: salarySlips.filter(row => row.payment_status === 'paid').length, hint: 'Payment complete', icon: <Check size={17} /> },
              { label: 'Net total', value: formatCurrency(salarySlips.reduce((sum, row) => sum + row.net_salary, 0)), hint: 'Across this payroll', icon: <Wallet size={17} /> },
            ]} />
            <section className="hr-card hr-workflow-card">
              <header className="hr-workflow-card-header">
                <div>
                  <h2>Payroll register</h2>
                  <span>Slips use each active employee’s latest salary effective by month end.</span>
                </div>
                <div className="hr-workflow-tools">
                  <label className="hr-month">
                    <span>Month</span>
                    <input type="month" value={month} disabled={saving} onChange={event => {
                      setGeneration(null)
                      setMonth(event.target.value)
                    }} />
                  </label>
                  {canGenerateSalarySlips && (
                    <button className="hr-primary-button" type="button" disabled={saving || !month} onClick={generateSlips}>
                      {generation?.status === 'pending' ? 'Generating…' : 'Generate slips'}
                    </button>
                  )}
                </div>
              </header>
              {generation && (
                <div className={generation.status === 'error' ? 'hr-form-error' : 'hr-data-notice'}
                  role={generation.status === 'error' ? 'alert' : 'status'}>
                  {generation.message}
                </div>
              )}
              <div className="hr-table-scroll"><table className="hr-employee-table hr-workflow-table"><thead><tr><th>Employee</th><th>Branch</th><th>Gross</th><th>Net</th><th>Paid days</th><th>Status</th><th>Payment date</th><th>Actions</th></tr></thead><tbody>
                {filteredSlips.map(row => <tr key={row.id}><td data-label="Employee"><strong>{row.employee_name}</strong><small className="hr-table-subline">{row.employee_number}</small></td><td data-label="Branch">{row.branch_name ?? '—'}</td><td data-label="Gross">{formatCurrency(row.gross_salary)}</td><td data-label="Net">{formatCurrency(row.net_salary)}</td><td data-label="Paid days">{row.paid_days}</td><td data-label="Status"><StatusBadge>{label(row.payment_status)}</StatusBadge></td><td data-label="Payment date">{formatDate(row.payment_date)}</td><td data-label="Actions" className="hr-workflow-actions">{canUpdateSalarySlips && row.payment_status === 'draft' && <button className="hr-row-action hr-row-action--approve" disabled={saving} type="button" onClick={() => void perform(async () => { await hrWorkflowService.updateSalarySlip(row.id, { payment_status: 'approved' }); await reloadList() }, 'Salary slip approved.')}><Check size={14} /> Approve</button>}{canUpdateSalarySlips && row.payment_status === 'approved' && <button className="hr-row-action hr-row-action--approve" disabled={saving} type="button" onClick={() => void perform(async () => { await hrWorkflowService.updateSalarySlip(row.id, { payment_status: 'paid' }); await reloadList() }, 'Salary slip marked paid.')}><Check size={14} /> Mark paid</button>}<button className="hr-row-action" type="button" onClick={() => setPreviewSlip(row)}><FileText size={14} /> Preview</button></td></tr>)}
              </tbody></table></div>
              {!filteredSlips.length && !saving && (
                <div className="hr-empty-state">
                  <FileText size={24} />
                  <strong>{month ? `No salary slips for ${period}` : 'Select a payroll month'}</strong>
                  {month && canGenerateSalarySlips && <>
                    <span>{canViewSalary
                      ? 'Check the employee’s status and salary effective date in HR, then generate slips.'
                      : 'Ask HR to check the employee’s status and salary effective date.'}</span>
                    {canViewSalary && <button type="button" className="hr-secondary-button" onClick={onOpenSalaries}>Open Salary Management</button>}
                  </>}
                </div>
              )}
            </section>
          </>}
        </>}

        {activePage === 'HR Reports' && report && <>
          <div className="hr-report-toolbar"><span>Monthly summary · {period}</span><div className="hr-workflow-tools"><label className="hr-month"><span>Month</span><input type="month" value={month} onChange={e => setMonth(e.target.value)} /></label><button className="hr-secondary-button" type="button" onClick={downloadReport}><ArrowDownToLine size={15} /> Download JSON</button></div></div>
          <SummaryCards items={[
            { label: 'Total employees', value: report.employee_count, hint: 'All branches', icon: <Users size={17} /> },
            { label: 'Active employees', value: report.active_employee_count, hint: 'Currently active', icon: <BadgeCheck size={17} /> },
            { label: 'Inactive employees', value: report.inactive_employee_count, hint: 'Currently inactive', icon: <Users size={17} /> },
            { label: 'Open leave requests', value: report.leave_requests.find(row => row.status === 'pending')?.count ?? 0, hint: 'Awaiting review', icon: <CalendarDays size={17} /> },
          ]} />
          <section className="hr-report-grid">
            <article className="hr-card hr-report-card"><header><h2>Employees by branch</h2><span>Headcount</span></header><ReportBars rows={report.branch_headcount.map(row => ({ name: row.branch_name, count: row.count }))} /></article>
            <article className="hr-card hr-report-card"><header><h2>Attendance snapshot</h2><span>{period}</span></header><ReportBars rows={report.attendance.map(row => ({ name: label(row.status), count: row.count }))} /></article>
            <article className="hr-card hr-report-card"><header><h2>Department distribution</h2><span>Headcount</span></header><ReportBars rows={report.department_headcount.map(row => ({ name: row.department, count: row.count }))} /></article>
            <article className="hr-card hr-report-card hr-report-card--salary"><header><h2>Payroll summary</h2><span>{canViewSalary ? period : 'Restricted'}</span></header>{canViewSalary ? <div className="hr-report-payroll"><div><span>Gross total</span><strong>{formatCurrency(report.payroll.gross_total)}</strong></div><div><span>Net total</span><strong>{formatCurrency(report.payroll.net_total)}</strong></div><small>{report.payroll.slip_count} slips · {report.payroll.paid_count} paid</small></div> : <div className="hr-report-restricted"><LockKeyhole size={17} /> Payroll totals require the {salaryViewPermission} permission.</div>}</article>
          </section>
        </>}
      </>}
      {previewLetter && <LetterPreviewDialog letter={previewLetter} onClose={() => setPreviewLetter(null)} />}
      {previewSlip && <SalarySlipDialog slip={previewSlip} onClose={() => setPreviewSlip(null)} />}
    </main>
  )
}

function ReportBars({ rows }: { rows: Array<{ name: string; count: number }> }) {
  const maximum = Math.max(1, ...rows.map(row => row.count))
  return <div className="hr-report-bars">{rows.map(row => <div key={row.name}><span>{row.name}</span><i><b style={{ width: `${row.count / maximum * 100}%` }} /></i><strong>{row.count}</strong></div>)}</div>
}
