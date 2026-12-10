import { useMemo, useState, type ReactNode } from 'react'
import {
  BadgeCheck,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Download,
  Eye,
  Filter,
  IndianRupee,
  Printer,
  ReceiptText,
  Search,
  ShieldCheck,
  Users,
  WalletCards,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { demoAgents, demoCollections, demoOverdues, demoPayments, emiAgents, emiBranches } from '../data/demoEmiData'
import type { LoanApplication, PersonalLoanApplication } from '../../loans/applications/types'
import type { CollectionPayment, CollectionRecord, EmiStatus, PaymentMethod } from '../types'
import { allocatePayment, calculateOverduePenalty, formatEmiMoney } from '../utils/emiCalculations'
import exportToPdf from '../../reports/utils/exportToPdf'
import type { ReportColumn } from '../../reports/types/report'

type EmiView = 'dashboard' | 'daily' | 'demand' | 'agents' | 'history' | 'receipts' | 'verification' | 'payment' | 'overdue' | 'reports'
type Props = { view: EmiView; applications?: LoanApplication[] }

const navItems: { label: string; path: string }[] = [
  { label: 'Dashboard', path: '/emi/dashboard' },
  { label: 'Daily Collection', path: '/emi/daily' },
  { label: 'Demand Sheet', path: '/emi/demand' },
  { label: 'Agents', path: '/emi/agents' },
  { label: 'History', path: '/emi/history' },
  { label: 'Receipts', path: '/emi/receipts' },
  { label: 'Verification', path: '/emi/verification' },
  { label: 'EMI Payment', path: '/emi/payment' },
  { label: 'Overdue', path: '/emi/overdue' },
  { label: 'Reports', path: '/emi/reports' },
]

function Status({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue' }) {
  return <span className={`emi-status emi-status--${tone}`}>{children}</span>
}

function statusTone(status: string): 'neutral' | 'green' | 'amber' | 'red' | 'blue' {
  if (['Paid', 'Verified', 'Resolved'].includes(status)) return 'green'
  if (['Partially Paid', 'Pending', 'Submitted', 'Pending Verification'].includes(status)) return 'amber'
  if (['Overdue', 'Rejected', 'Reconciliation Required'].includes(status)) return 'red'
  if (['Advance Paid'].includes(status)) return 'blue'
  return 'neutral'
}

function findLinkedPersonalApplication(record: CollectionRecord, applications: LoanApplication[]) {
  const approved = applications.filter((application): application is PersonalLoanApplication => (
    application.loanType === 'Personal' && application.status === 'Approved'
  ))
  const memberMatch = approved.find(application => application.memberId === record.memberId)
  if (memberMatch) return memberMatch

  const normalizedName = record.memberName.trim().toLocaleLowerCase()
  return approved
    .filter(application => application.applicantName.trim().toLocaleLowerCase() === normalizedName)
    .sort((left, right) => right.submittedAt.localeCompare(left.submittedAt))[0]
}

function getPenaltyPeriodLabel(application: PersonalLoanApplication) {
  if (application.repayment.frequency === 'Custom') {
    return `${application.repayment.customIntervalDays ?? 1}-day period`
  }
  return {
    Daily: 'day',
    Weekly: 'week',
    Fortnightly: 'fortnight',
    Monthly: 'month',
  }[application.repayment.frequency]
}

function Metric({ label, value, detail, icon: Icon, tone = 'blue' }: {
  label: string; value: string; detail: string; icon: typeof IndianRupee; tone?: 'blue' | 'green' | 'amber' | 'violet' | 'red'
}) {
  return <article className={`emi-metric emi-metric--${tone}`}><div><span>{label}</span><i><Icon size={17} /></i></div><strong>{value}</strong><small>{detail}</small></article>
}

function Panel({ title, description, actions, children }: { title: string; description?: string; actions?: ReactNode; children: ReactNode }) {
  return <section className="emi-panel"><header><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{actions}</header>{children}</section>
}

function Table({ columns, rows, empty = 'No matching demo records.' }: { columns: { key: string; label: string }[]; rows: Record<string, ReactNode>[]; empty?: string }) {
  return <div className="emi-table-scroll"><table className="emi-table"><thead><tr>{columns.map(column => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>
    {rows.length ? rows.map((row, index) => <tr key={String(row.id ?? index)}>{columns.map(column => <td key={column.key}>{row[column.key] ?? '—'}</td>)}</tr>) :
      <tr><td className="emi-table-empty" colSpan={columns.length}><Search size={18} /><strong>Nothing to display</strong><small>{empty}</small></td></tr>}
  </tbody></table></div>
}

function ExportActions() {
  return <div className="emi-actions"><button type="button" className="emi-button emi-button--secondary" onClick={() => window.print()}><Printer size={15} /> Print</button><button type="button" className="emi-button emi-button--secondary" disabled title="Export is available after backend reporting integration"><Download size={15} /> Export</button></div>
}

export default function EmiCollectionModule({ view, applications = [] }: Props) {
  const [paymentRecord, setPaymentRecord] = useState<CollectionRecord | null>(null)
  const [receipt, setReceipt] = useState<CollectionPayment | null>(null)
  const [toast, setToast] = useState('')
  const [submittedPayments, setSubmittedPayments] = useState<CollectionPayment[]>([])

  return (
    <main className={`emi-page${view === 'payment' ? ' emi-page--payment' : view === 'dashboard' ? ' emi-page--dashboard' : ''}`}>
      <nav className="emi-subnav" aria-label="EMI collection screens">
        {navItems.map(item => <Link key={item.path} to={item.path} className={item.path.endsWith(view) ? 'active' : ''}>{item.label}</Link>)}
      </nav>
      {view === 'payment' ? <header className="emi-payment-page-heading">
        <h1 id="emi-payment-page-title">EMI Repayment</h1>
      </header> : null}
      {view === 'daily' && <div className="emi-page-guidance">
        <button type="button" className="emi-button" onClick={() => setToast('Demo mode: no financial transaction will be submitted.')}><BadgeCheck size={16} /> Collection guidance</button>
      </div>}
      {view === 'dashboard' && <DashboardView payments={demoPayments.length + submittedPayments.length} />}
      {view === 'daily' && <DailyView onCollect={setPaymentRecord} />}
      {view === 'demand' && <DemandView />}
      {view === 'agents' && <AgentsView />}
      {view === 'history' && <HistoryView onReceipt={setReceipt} />}
      {view === 'receipts' && <ReceiptView onReceipt={setReceipt} />}
      {view === 'verification' && <VerificationView />}
      {view === 'payment' && <PaymentView applications={applications} onDraftCreated={payment => {
        setSubmittedPayments(current => [payment, ...current])
        setToast(`Demo repayment draft prepared: ${payment.transactionId}. No real payment was processed.`)
      }} />}
      {view === 'overdue' && <OverdueView />}
      {view === 'reports' && <ReportsView />}

      {paymentRecord && <PaymentDialog record={paymentRecord} onClose={() => setPaymentRecord(null)} onSubmit={(payment) => {
        setSubmittedPayments(current => [payment, ...current])
        setPaymentRecord(null)
        setToast(`Demo draft prepared: ${payment.transactionId}. Not submitted as a financial transaction.`)
      }} />}
      {receipt && <ReceiptDialog payment={receipt} onClose={() => setReceipt(null)} />}
      {toast && <div className="emi-toast" role="status"><CheckCircle2 size={17} /><span>{toast}</span><button type="button" onClick={() => setToast('')} aria-label="Dismiss"><X size={15} /></button></div>}
    </main>
  )
}

function DashboardView({ payments }: { payments: number }) {
  const daily = [18, 42, 35, 58, 51, 72, 64]
  const monthly = [62, 68, 74, 71, 82, 91, 88]
  return <>
    <section className="emi-metrics" aria-label="Collection summary">
      <Metric label="Today's total demand" value={formatEmiMoney(92000)} detail="Across 68 scheduled installments" icon={CalendarDays} />
      <Metric label="Today's collection" value={formatEmiMoney(68450)} detail="74.4% of today's demand" icon={IndianRupee} tone="green" />
      <Metric label="Pending collection" value={formatEmiMoney(23550)} detail="18 installments remain" icon={Clock3} tone="amber" />
      <Metric label="Overdue amount" value={formatEmiMoney(14700)} detail="Across 7 overdue records" icon={CircleAlert} tone="red" />
      <Metric label="Total transactions" value={String(payments)} detail="Verified and submitted demo items" icon={ReceiptText} tone="violet" />
      <Metric label="Achievement" value="74.4%" detail="Daily collection target" icon={BarChart3} tone="blue" />
    </section>
    <div className="emi-dashboard-grid">
      <Panel title="Daily collection performance" description="Demo values for the last 7 collection days"><MiniChart values={daily} labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} /></Panel>
      <Panel title="Monthly collection" description="Illustrative amount in lakhs"><MiniChart values={monthly} labels={['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']} /></Panel>
      <Panel title="Branch-wise collection" description="Collected share today">
        <div className="emi-bar-list">{emiBranches.map((branch, index) => <div key={branch}><span>{branch}</span><i><b style={{ width: `${[84, 71, 64, 58][index]}%` }} /></i><strong>{formatEmiMoney([24500, 18200, 15150, 10600][index])}</strong></div>)}</div>
      </Panel>
      <Panel title="Payment methods" description="Today's demo collection split"><div className="emi-method-list"><span><i className="cash" />Cash<strong>58%</strong></span><span><i className="upi" />UPI<strong>29%</strong></span><span><i className="bank" />Bank Transfer<strong>10%</strong></span><span><i className="other" />Other<strong>3%</strong></span></div></Panel>
      <Panel title="Agent-wise performance" description="Collection against target">
        <Table columns={[{ key: 'agent', label: 'Agent' }, { key: 'collected', label: 'Collected' }, { key: 'target', label: 'Target' }, { key: 'rate', label: 'Achievement' }]} rows={demoAgents.map(agent => ({ id: agent.id, agent: agent.name, collected: formatEmiMoney(agent.collected), target: formatEmiMoney(agent.dailyTarget), rate: <Status tone={agent.collected >= agent.dailyTarget ? 'green' : 'amber'}>{((agent.collected / agent.dailyTarget) * 100).toFixed(1)}%</Status> }))} />
      </Panel>
      <Panel title="Pending verification" description="Submitted records awaiting independent review">
        <div className="emi-verification-summary"><strong>5</strong><div><span>Submitted today</span><small>2 need manual review</small></div><Link className="emi-link" to="/emi/verification">Review queue</Link></div>
      </Panel>
    </div>
    <Panel title="Recent collection transactions" description="Demo entries; verification status is retained separately" actions={<Link className="emi-link" to="/emi/daily">View all</Link>}>
      <Table columns={[{ key: 'id', label: 'Transaction' }, { key: 'member', label: 'Member' }, { key: 'account', label: 'Loan account' }, { key: 'amount', label: 'Amount' }, { key: 'method', label: 'Method' }, { key: 'status', label: 'Status' }]} rows={demoPayments.map(payment => ({ id: payment.transactionId, member: `${payment.memberName} · ${payment.memberId}`, account: payment.loanAccount, amount: formatEmiMoney(payment.amount), method: payment.paymentMethod, status: <Status tone={statusTone(payment.verificationStatus)}>{payment.verificationStatus}</Status> }))} />
    </Panel>
  </>
}

function MiniChart({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(...values)
  return <div className="emi-mini-chart" role="img" aria-label="Illustrative collection chart">{values.map((value, index) => <div key={labels[index]}><strong>{value}</strong><i><b style={{ height: `${Math.max(12, (value / max) * 100)}%` }} /></i><small>{labels[index]}</small></div>)}</div>
}

function DailyView({ onCollect }: { onCollect: (record: CollectionRecord) => void }) {
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('')
  const [agent, setAgent] = useState('')
  const [dueDate, setDueDate] = useState(getLocalDate())
  const [status, setStatus] = useState<EmiStatus | ''>('')
  const filtered = useMemo(() => demoCollections.filter(record => {
    const haystack = `${record.memberId} ${record.memberName} ${record.mobile} ${record.loanAccount}`.toLowerCase()
    return (!query || haystack.includes(query.trim().toLowerCase()))
      && (!branch || record.branch === branch)
      && (!agent || record.agent === agent)
      && (!dueDate || record.dueDate === dueDate)
      && (!status || record.status === status)
  }), [query, branch, agent, dueDate, status])
  const paidRecords = filtered.filter(record => record.outstanding <= 0)
  const unpaidRecords = filtered.filter(record => record.outstanding > 0)
  const collectedAmount = filtered.reduce((total, record) => total + record.paidAmount, 0)
  const outstandingAmount = filtered.reduce((total, record) => total + record.outstanding, 0)
  const columns = [
    { key: 'memberId', label: 'Member ID' },
    { key: 'member', label: 'Member' },
    { key: 'loan', label: 'Loan account' },
    { key: 'branch', label: 'Branch' },
    { key: 'agent', label: 'Agent' },
    { key: 'due', label: 'Due date' },
    { key: 'emi', label: 'EMI amount' },
    { key: 'collected', label: 'Collected' },
    { key: 'outstanding', label: 'Outstanding' },
    { key: 'status', label: 'Status' },
    { key: 'action', label: 'Action' },
  ]
  const createRows = (records: CollectionRecord[]) => records.map(record => ({
    id: record.id,
    memberId: record.memberId,
    member: record.memberName,
    loan: record.loanAccount,
    branch: record.branch,
    agent: record.agent,
    due: record.dueDate,
    emi: formatEmiMoney(record.scheduledEmi),
    collected: formatEmiMoney(record.paidAmount),
    outstanding: formatEmiMoney(record.outstanding),
    status: <Status tone={record.outstanding <= 0 ? 'green' : 'red'}>{record.status}</Status>,
    action: <button type="button" className="emi-link-button" disabled={record.outstanding <= 0} onClick={() => onCollect(record)}>Collect payment</button>,
  }))

  return <>
  <section className="emi-metrics emi-metrics--daily" aria-label="Today's collection summary">
    <Metric label="Collected" value={formatEmiMoney(collectedAmount)} detail="Amount received for matching installments" icon={CheckCircle2} tone="green" />
    <Metric label="Outstanding" value={formatEmiMoney(outstandingAmount)} detail={`${unpaidRecords.length} installments still unpaid`} icon={Clock3} tone="red" />
    <Metric label="Installments" value={String(filtered.length)} detail={`${paidRecords.length} fully paid · ${unpaidRecords.length} unpaid`} icon={CalendarDays} />
  </section>
  <div className="emi-toolbar">
    <label className="emi-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Member, mobile or loan account" /></label>
    <label><Filter size={14} /><select value={branch} onChange={event => setBranch(event.target.value)}><option value="">All branches</option>{emiBranches.map(item => <option key={item}>{item}</option>)}</select></label>
    <label><select value={agent} onChange={event => setAgent(event.target.value)}><option value="">All agents</option>{emiAgents.map(item => <option key={item}>{item}</option>)}</select></label>
    <label><input type="date" value={dueDate} onChange={event => setDueDate(event.target.value)} aria-label="Filter by due date" /></label>
    <label><select value={status} onChange={event => setStatus(event.target.value as EmiStatus | '')}><option value="">All statuses</option>{['Paid', 'Partially Paid', 'Pending', 'Overdue', 'Advance Paid'].map(item => <option key={item}>{item}</option>)}</select></label>
  </div>
  <div className="emi-daily-group emi-daily-group--paid">
    <Panel title="Paid / collected" description={`${paidRecords.length} fully paid installments`} actions={<ExportActions />}>
      <Table columns={columns} rows={createRows(paidRecords)} empty="No fully paid installments for the selected date and filters." />
    </Panel>
  </div>
  <div className="emi-daily-group emi-daily-group--unpaid">
    <Panel title="Unpaid / pending" description={`${unpaidRecords.length} installments with an outstanding balance`} actions={<ExportActions />}>
      <Table columns={columns} rows={createRows(unpaidRecords)} empty="No unpaid installments for the selected date and filters." />
    </Panel>
  </div>
  </>
}

function PaymentView({ applications, onDraftCreated }: {
  applications: LoanApplication[]
  onDraftCreated: (payment: CollectionPayment) => void
}) {
  const payableInstallments = demoCollections.filter(record => record.outstanding > 0)
  const [selectedRecordId, setSelectedRecordId] = useState('')
  const selectedRecord = payableInstallments.find(record => record.id === selectedRecordId)
  const [nameQuery, setNameQuery] = useState('')
  const [showNameSuggestions, setShowNameSuggestions] = useState(false)
  const [phoneQuery, setPhoneQuery] = useState('')
  const [phoneSearchNotice, setPhoneSearchNotice] = useState('')
  const [phoneMatches, setPhoneMatches] = useState<CollectionRecord[]>([])
  const [amount, setAmount] = useState('')
  const [lateFee, setLateFee] = useState('')
  const [paymentDateTime, setPaymentDateTime] = useState(`${getLocalDate()}T${getLocalTime()}`)
  const [method, setMethod] = useState<PaymentMethod>('Cash')
  const [reference, setReference] = useState('')
  const [agent, setAgent] = useState(emiAgents[0])
  const [location, setLocation] = useState('')
  const [remarks, setRemarks] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [notice, setNotice] = useState('')

  const amountNumber = Number(amount)
  const safeAmount = Number.isFinite(amountNumber) && amountNumber > 0 ? amountNumber : 0
  const linkedApplication = selectedRecord ? findLinkedPersonalApplication(selectedRecord, applications) : undefined
  const penaltyCalculation = selectedRecord && linkedApplication
    ? calculateOverduePenalty(
      linkedApplication.interest.penaltyAmount,
      linkedApplication.repayment.frequency,
      selectedRecord.dueDate,
      paymentDateTime.slice(0, 10),
      linkedApplication.repayment.gracePeriod,
      linkedApplication.repayment.customIntervalDays,
    )
    : null
  const lateFeeNumber = linkedApplication ? penaltyCalculation?.amount ?? Number.NaN : Number(lateFee)
  const safeLateFee = Number.isFinite(lateFeeNumber) && lateFeeNumber > 0 ? lateFeeNumber : 0
  const advanceBalance = selectedRecord?.advanceBalance ?? 0
  const overdueDue = selectedRecord?.status === 'Overdue' ? selectedRecord.outstanding : 0
  const currentInstallmentDue = selectedRecord && selectedRecord.status !== 'Overdue' ? selectedRecord.outstanding : 0
  const overdueDueWithFee = overdueDue + (selectedRecord?.status === 'Overdue' ? safeLateFee : 0)
  const currentDueWithFee = currentInstallmentDue + (selectedRecord && selectedRecord.status !== 'Overdue' ? safeLateFee : 0)
  const totalDueBeforeAdvance = overdueDueWithFee + currentDueWithFee
  const advanceAppliedToOverdue = Math.min(advanceBalance, overdueDueWithFee)
  const advanceLeftAfterOverdue = Math.max(0, advanceBalance - advanceAppliedToOverdue)
  const advanceAppliedToCurrent = Math.min(advanceLeftAfterOverdue, currentDueWithFee)
  const totalAdvanceApplied = advanceAppliedToOverdue + advanceAppliedToCurrent
  const overdueDueAfterAdvance = overdueDueWithFee - advanceAppliedToOverdue
  const currentDueAfterAdvance = currentDueWithFee - advanceAppliedToCurrent
  const overdueApplied = Math.min(safeAmount, overdueDueAfterAdvance)
  const currentApplied = Math.min(Math.max(0, safeAmount - overdueApplied), currentDueAfterAdvance)
  const remainingOverdue = Math.max(0, overdueDueAfterAdvance - overdueApplied)
  const remainingInstallment = Math.max(0, currentDueAfterAdvance - currentApplied)
  const remainingDue = remainingOverdue + remainingInstallment
  const advanceAmount = Math.max(0, safeAmount - overdueDueAfterAdvance - currentDueAfterAdvance)
  const remainingAccountAdvance = Math.max(0, advanceBalance - totalDueBeforeAdvance) + advanceAmount
  const referenceRequired = method !== 'Cash'
  const valid = Boolean(selectedRecord && safeAmount > 0 && Number.isFinite(lateFeeNumber) && lateFeeNumber >= 0 && paymentDateTime && location.trim())
    && (!referenceRequired || reference.trim().length > 0)
  const matchingNameRecords = nameQuery.trim()
    ? payableInstallments.filter(record => record.memberName.toLowerCase().includes(nameQuery.trim().toLowerCase()))
    : []
  const nameSuggestions = matchingNameRecords.slice(0, 6)

  function selectRecord(recordId: string) {
    const record = payableInstallments.find(item => item.id === recordId)
    if (!record) return
    const application = findLinkedPersonalApplication(record, applications)
    const automaticPenalty = application
      ? calculateOverduePenalty(
        application.interest.penaltyAmount,
        application.repayment.frequency,
        record.dueDate,
        paymentDateTime.slice(0, 10),
        application.repayment.gracePeriod,
        application.repayment.customIntervalDays,
      )
      : null
    const feeDue = application ? automaticPenalty?.amount : record.lateFeeDue ?? 0
    setSelectedRecordId(recordId)
    setNameQuery(record.memberName)
    setShowNameSuggestions(false)
    const amountDue = Math.max(0, record.outstanding + (feeDue ?? 0) - (record.advanceBalance ?? 0))
    setLateFee(feeDue === undefined ? '' : String(feeDue))
    setAmount(amountDue.toFixed(2))
    setReference('')
    setAgent(record.agent)
    setLocation(record.branch)
    setConfirm(false)
    setNotice('')
    setPhoneSearchNotice('')
    setPhoneMatches([])
  }

  function searchByPhone() {
    const digits = phoneQuery.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 15) {
      setPhoneMatches([])
      setPhoneSearchNotice('Enter a valid phone number to search.')
      return
    }

    const matches = payableInstallments.filter(record => record.mobile.replace(/\D/g, '') === digits)
    setPhoneMatches(matches)
    if (matches.length === 1) {
      selectRecord(matches[0].id)
      setPhoneQuery(matches[0].mobile)
      setPhoneSearchNotice(`Found ${matches[0].memberName} — ${matches[0].loanAccount}.`)
    } else if (matches.length > 1) {
      setPhoneSearchNotice('More than one loan account matches this phone number. Select the borrower and account.')
    } else {
      setPhoneSearchNotice('No payable loan account was found for this phone number.')
    }
  }

  function updateLateFee(value: string) {
    setLateFee(value)
    const feeAmount = Number(value)
    if (selectedRecord && Number.isFinite(feeAmount) && feeAmount >= 0) {
      setAmount(Math.max(0, selectedRecord.outstanding + feeAmount - advanceBalance).toFixed(2))
    }
    setConfirm(false)
    setNotice('')
  }

  function updatePaymentDateTime(value: string) {
    setPaymentDateTime(value)
    setConfirm(false)
    if (!selectedRecord || !linkedApplication) return

    const penalty = calculateOverduePenalty(
      linkedApplication.interest.penaltyAmount,
      linkedApplication.repayment.frequency,
      selectedRecord.dueDate,
      value.slice(0, 10),
      linkedApplication.repayment.gracePeriod,
      linkedApplication.repayment.customIntervalDays,
    )
    setLateFee(penalty ? String(penalty.amount) : '')
    setAmount(Math.max(0, selectedRecord.outstanding + (penalty?.amount ?? 0) - advanceBalance).toFixed(2))
    setNotice('')
  }

  function submitRepayment() {
    if (!selectedRecord || !valid) {
      setNotice(`Enter an amount greater than zero${referenceRequired ? ' and a transaction reference' : ''}, and complete the required fields.`)
      setConfirm(false)
      return
    }

    if (!confirm) {
      setConfirm(true)
      setNotice('')
      return
    }

    const now = new Date()
    const transactionId = `TXN-DEMO-${selectedRecord.id}-${now.getTime()}`
    const paymentTime = paymentDateTime.slice(11, 16)
    onDraftCreated({
      transactionId,
      receiptNumber: `RCP-DEMO-${selectedRecord.id}-${now.getTime()}`,
      recordId: selectedRecord.id,
      memberId: selectedRecord.memberId,
      memberName: selectedRecord.memberName,
      loanAccount: selectedRecord.loanAccount,
      branch: location,
      installmentNumber: selectedRecord.installmentNumber,
      scheduledEmi: selectedRecord.scheduledEmi,
      amount: safeAmount,
      lateFee: safeLateFee,
      paymentDate: paymentDateTime.slice(0, 10),
      paymentTime,
      paymentMethod: method,
      transactionReference: reference.trim() || 'CASH-HANDOVER',
      advanceApplied: totalAdvanceApplied,
      agent,
      remarks,
      verificationStatus: 'Submitted',
      allocations: [{
        installmentNumber: selectedRecord.installmentNumber,
        scheduledAmount: selectedRecord.scheduledEmi,
        appliedAmount: overdueApplied + currentApplied,
        remainingAmount: remainingOverdue + remainingInstallment,
      }],
      advanceAmount,
      remainingBalance: remainingDue,
      submittedAt: now.toLocaleString('en-IN'),
      submittedBy: agent,
      verificationHistory: ['Prepared in demo UI', 'Not submitted to backend'],
    })
    setAmount('')
    setReference('')
    setConfirm(false)
    setNotice('Demo repayment draft prepared locally. No payment or loan balance was updated.')
  }

  return <section className="emi-payment-form" aria-labelledby="emi-payment-page-title">
    <div className="emi-payment-account">
      <div className="emi-payment-search-grid">
        <div className="emi-payment-name-search">
          <label className="emi-field" htmlFor="emi-borrower-name-search"><span>Search borrower by name</span></label>
          <div className="emi-payment-name-search__controls">
            <input id="emi-borrower-name-search" value={nameQuery} onFocus={() => setShowNameSuggestions(Boolean(nameQuery.trim()))} onChange={event => { setNameQuery(event.target.value); setShowNameSuggestions(true); setSelectedRecordId(''); setPhoneSearchNotice(''); setPhoneMatches([]) }} onKeyDown={event => {
              if (event.key === 'Enter') {
                event.preventDefault()
                const searchTerm = nameQuery.trim().toLowerCase()
                const match = matchingNameRecords.find(record => record.memberName.toLowerCase() === searchTerm) ?? nameSuggestions[0]
                if (match) selectRecord(match.id)
                else setShowNameSuggestions(true)
              }
              if (event.key === 'Escape') setShowNameSuggestions(false)
            }} placeholder="Type a borrower name" autoComplete="off" aria-autocomplete="list" aria-expanded={showNameSuggestions && nameSuggestions.length > 0} aria-controls="emi-borrower-suggestions" />
            <button type="button" className="emi-search-button" onClick={() => setShowNameSuggestions(true)}><Search size={15} /> Search</button>
            {showNameSuggestions && nameQuery.trim() && <div className="emi-borrower-suggestions" id="emi-borrower-suggestions" role="listbox" aria-label="Matching borrowers">
              {nameSuggestions.length ? nameSuggestions.map(record => <button key={record.id} type="button" role="option" aria-selected={record.id === selectedRecordId} onMouseDown={event => event.preventDefault()} onClick={() => selectRecord(record.id)}>
                <strong>{record.memberName}</strong><span>{record.loanAccount}</span>
              </button>) : <p>No borrower names match your search.</p>}
            </div>}
          </div>
          <small className="emi-search-help">Suggestions show borrower name and loan account only.</small>
        </div>
        <form className="emi-payment-phone-search" onSubmit={event => { event.preventDefault(); searchByPhone() }}>
          <label className="emi-field" htmlFor="emi-borrower-phone-search"><span>Search borrower by phone</span></label>
          <div className="emi-payment-name-search__controls">
            <input id="emi-borrower-phone-search" type="tel" inputMode="tel" value={phoneQuery} onChange={event => { setPhoneQuery(event.target.value); setPhoneSearchNotice(''); setPhoneMatches([]) }} placeholder="Enter phone number" autoComplete="tel" />
            <button type="submit" className="emi-search-button"><Search size={15} /> Search phone</button>
          </div>
          {phoneSearchNotice && <small className={`emi-search-result${phoneSearchNotice.startsWith('No ') || phoneSearchNotice.startsWith('Enter ') ? ' emi-search-result--error' : ''}`} role="status">{phoneSearchNotice}</small>}
          {phoneMatches.length > 1 && <div className="emi-borrower-suggestions emi-borrower-suggestions--phone" role="listbox" aria-label="Loan accounts matching phone number">
            {phoneMatches.map(record => <button key={record.id} type="button" role="option" onClick={() => { selectRecord(record.id); setPhoneQuery(record.mobile) }}>
              <strong>{record.memberName}</strong><span>{record.loanAccount}</span>
            </button>)}
          </div>}
        </form>
      </div>
      {selectedRecord ? <>
      <div className="emi-payment-borrower-summary">
        <div className="emi-payment-borrower-summary__photo">
          <span className="emi-payment-borrower-summary__avatar" aria-label={`${selectedRecord.memberName} account holder photo`}>
            {selectedRecord.memberName.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}
            {selectedRecord.photoUrl && <img src={selectedRecord.photoUrl} alt="" onError={event => { event.currentTarget.hidden = true }} />}
          </span>
        </div>
        <div className="emi-payment-borrower-summary__details">
          <div><small>ACCOUNT HOLDER</small><strong>{selectedRecord.memberName}</strong><span>{selectedRecord.memberId} · {selectedRecord.mobile}</span></div>
          <div><small>INSTALLMENT NUMBER</small><strong>#{selectedRecord.installmentNumber}</strong><span>Current installment</span></div>
          <div><small>EMI AMOUNT</small><strong>{formatEmiMoney(selectedRecord.scheduledEmi)}</strong><span>Scheduled installment</span></div>
          <div><small>OVERDUE EMI</small><strong>{formatEmiMoney(overdueDue)}</strong><span>{selectedRecord.status === 'Overdue' ? `Due ${selectedRecord.dueDate}` : 'No overdue EMI'}</span></div>
          <div><small>PREVIOUS DUE / ADVANCE</small><strong>{formatEmiMoney(overdueDue)}</strong><span>Advance available: {formatEmiMoney(advanceBalance)}</span></div>
        </div>
      </div>
      <section className="emi-account-statistics" aria-labelledby="emi-account-statistics-title">
        <header>
          <h3 id="emi-account-statistics-title">Account Statistics</h3>
          <p>Installment totals shown below are for the selected demo record. Full account EMI counts require the loan schedule.</p>
        </header>
        <div className="emi-account-statistics__grid">
          <article><small>Total EMI</small><strong>—</strong><span>Full loan schedule unavailable</span></article>
          <article><small>Paid EMI</small><strong>—</strong><span>Account-wide count unavailable</span></article>
          <article><small>Pending EMI</small><strong>—</strong><span>Account-wide count unavailable</span></article>
          <article><small>Remaining EMI</small><strong>—</strong><span>Account-wide count unavailable</span></article>
          <article><small>EMI Amount</small><strong>{formatEmiMoney(selectedRecord.scheduledEmi)}</strong><span>Scheduled for this installment</span></article>
          <article><small>Previous Due</small><strong>{formatEmiMoney(overdueDue)}</strong><span>{overdueDue > 0 ? 'Overdue installment balance' : 'No overdue amount in this record'}</span></article>
          <article><small>Amount Paid</small><strong>{formatEmiMoney(selectedRecord.previouslyPaid)}</strong><span>Previously paid toward this installment</span></article>
          <article><small>Amount Due</small><strong>{formatEmiMoney(selectedRecord.outstanding)}</strong><span>Remaining on this installment</span></article>
        </div>
      </section>
      </> : <p className="emi-payment-empty">Search by borrower name or phone number to load loan and repayment details.</p>}
    </div>
    {selectedRecord && <>
    <div className="emi-payment-form__layout">
      <div className="emi-payment-form__fields">
        <label className="emi-field emi-payment-date">
          <span>Date &amp; time *</span>
          <input type="datetime-local" value={paymentDateTime} onChange={event => updatePaymentDateTime(event.target.value)} />
        </label>
        <label className="emi-field emi-payment-amount">
          <span>Amount being collected (₹) *</span>
          <input type="number" min="0.01" step="0.01" value={amount} onChange={event => { setAmount(event.target.value); setConfirm(false); setNotice('') }} placeholder="Enter repayment amount" />
          <small>Auto-calculated from installment due + late fee − available advance. You can change this amount.</small>
        </label>
        <label className="emi-field emi-payment-late-fee">
          <span>Late fee (₹)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={linkedApplication ? penaltyCalculation?.amount.toFixed(2) ?? '' : lateFee}
            readOnly={Boolean(linkedApplication)}
            onChange={event => updateLateFee(event.target.value)}
          />
          <small>{linkedApplication
            ? penaltyCalculation
              ? `Automatic: ${penaltyCalculation.periods} full overdue ${getPenaltyPeriodLabel(linkedApplication)} × ${formatEmiMoney(linkedApplication.interest.penaltyAmount)} per period, after ${linkedApplication.repayment.gracePeriod} grace.`
              : 'Unable to calculate the automatic penalty. Check the due date and saved grace period.'
            : 'Change the fee to recalculate the suggested collection amount.'}</small>
        </label>
        <div className="emi-payment-secondary-fields">
          <label className="emi-field"><span>Payment method *</span><select value={method} onChange={event => { setMethod(event.target.value as PaymentMethod); setConfirm(false) }}><option value="Cash">Cash (Handover)</option>{['UPI', 'Bank Transfer', 'Cheque', 'Other'].map(item => <option key={item}>{item}</option>)}</select></label>
          <label className="emi-field"><span>Collection officer *</span><select value={agent} onChange={event => setAgent(event.target.value)}>{emiAgents.map(item => <option key={item}>{item}</option>)}</select></label>
          <label className="emi-field"><span>Collection location *</span><input value={location} onChange={event => setLocation(event.target.value)} placeholder="Enter collection location" /></label>
          {referenceRequired && <label className="emi-field emi-field--wide"><span>Transaction reference *</span><input value={reference} onChange={event => { setReference(event.target.value); setConfirm(false) }} placeholder="UPI / bank / cheque reference" /></label>}
          <label className="emi-field emi-field--wide"><span>Collection notes (optional)</span><textarea rows={2} value={remarks} onChange={event => setRemarks(event.target.value)} placeholder="Add repayment notes" /></label>
        </div>
      </div>
      <aside className="emi-payment-allocation" aria-live="polite">
        <header><div><ReceiptText size={16} /><strong>Live payment allocation preview</strong></div><Status tone={advanceAmount > 0 ? 'blue' : remainingInstallment + remainingOverdue === 0 && safeAmount > 0 ? 'green' : 'amber'}>{advanceAmount > 0 ? 'Advance included' : safeAmount === Math.max(0, totalDueBeforeAdvance - advanceBalance) ? 'Exact installment' : safeAmount > 0 ? 'Partial installment' : 'Enter amount'}</Status></header>
        <ol>
          <li><span>Allocated to past overdue</span><strong>{formatEmiMoney(overdueApplied)}</strong></li>
          <li><span>Allocated to current installment</span><strong>{formatEmiMoney(currentApplied)}</strong></li>
          <li><span>Applied from existing advance</span><strong>{formatEmiMoney(totalAdvanceApplied)}</strong></li>
          <li><span>New advance / prepayment</span><strong>{formatEmiMoney(advanceAmount)}</strong></li>
        </ol>
        <div className="emi-payment-settlement-summary" aria-live="polite">
          <div><small>DUE REMAINING</small><strong>{formatEmiMoney(remainingDue)}</strong></div>
          <div><small>ADVANCE AMOUNT</small><strong>{formatEmiMoney(advanceAmount)}</strong></div>
        </div>
        <dl>
          <div><dt>Late fee</dt><dd>{formatEmiMoney(safeLateFee)}</dd></div>
          <div><dt>Existing advance balance</dt><dd>{formatEmiMoney(advanceBalance)}</dd></div>
          <div><dt>Remaining overdue balance</dt><dd>{formatEmiMoney(remainingOverdue)}</dd></div>
          <div><dt>Remaining installment balance</dt><dd>{formatEmiMoney(remainingInstallment)}</dd></div>
          <div><dt>Advance balance after payment</dt><dd>{formatEmiMoney(remainingAccountAdvance)}</dd></div>
          <div><dt>Installment due date</dt><dd>{selectedRecord.dueDate}</dd></div>
        </dl>
        {advanceAmount > 0 && <p className="emi-payment-allocation__warning"><CircleAlert size={14} /> Excess amount will be shown as an advance and is not applied to another installment in this demo.</p>}
        {confirm && <p className="emi-payment-confirmation"><ShieldCheck size={15} /> Review the amount and allocation. Confirming only prepares a local demo draft.</p>}
        {notice && <p className={notice.startsWith('Demo') ? 'emi-payment-form__notice' : 'emi-payment-form__error'} role={notice.startsWith('Demo') ? 'status' : 'alert'}>{notice}</p>}
        <button type="button" className="emi-payment-submit" disabled={!valid && confirm} onClick={submitRepayment}>
          <CheckCircle2 size={16} /> {confirm ? 'Confirm & prepare repayment draft' : 'Review & confirm repayment'}
        </button>
        <small className="emi-payment-disclaimer">Demo only — no financial transaction will be submitted or recorded.</small>
      </aside>
    </div>
    </>}
  </section>
}

function DemandView() {
  const [fromDate, setFromDate] = useState(getLocalDate())
  const [toDate, setToDate] = useState(getLocalDate())
  const [query, setQuery] = useState('')
  const [agentFilter, setAgentFilter] = useState('')
  const [branchFilter, setBranchFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const rows = demoCollections.filter(record => {
    const searchText = `${record.memberName} ${record.memberId} ${record.mobile} ${record.loanAccount}`.toLowerCase()
    return (!fromDate || record.dueDate >= fromDate)
      && (!toDate || record.dueDate <= toDate)
      && (!query.trim() || searchText.includes(query.trim().toLowerCase()))
      && (!agentFilter || record.agent === agentFilter)
      && (!branchFilter || record.branch === branchFilter)
      && (!statusFilter || record.status === statusFilter)
  })
  const scheduledTotal = rows.reduce((total, record) => total + record.scheduledEmi, 0)
  const collectedTotal = rows.reduce((total, record) => total + record.paidAmount, 0)
  const remainingTotal = rows.reduce((total, record) => total + record.outstanding, 0)
  const formatRangeDate = (date: string) => date
    ? new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : ''
  const selectedDateLabel = fromDate && fromDate === toDate
    ? formatRangeDate(fromDate)
    : fromDate || toDate
      ? `${fromDate ? formatRangeDate(fromDate) : 'Any date'} – ${toDate ? formatRangeDate(toDate) : 'Any date'}`
      : 'All due dates'
  const exportColumns: ReportColumn<CollectionRecord>[] = [
    { key: 'member', label: 'Member', getValue: record => record.memberName },
    { key: 'memberId', label: 'Member ID', getValue: record => record.memberId },
    { key: 'mobile', label: 'Phone', getValue: record => record.mobile },
    { key: 'loanAccount', label: 'Loan account', getValue: record => record.loanAccount },
    { key: 'branch', label: 'Branch', getValue: record => record.branch },
    { key: 'agent', label: 'Agent', getValue: record => record.agent },
    { key: 'dueDate', label: 'Due date', getValue: record => record.dueDate },
    { key: 'scheduledEmi', label: 'Scheduled EMI', getValue: record => record.scheduledEmi },
    { key: 'previouslyPaid', label: 'Previously paid', getValue: record => record.previouslyPaid },
    { key: 'paidAmount', label: 'Paid', getValue: record => record.paidAmount },
    { key: 'outstanding', label: 'Remaining', getValue: record => record.outstanding },
    { key: 'status', label: 'Status', getValue: record => record.status },
  ]
  const downloadDemandSheet = () => exportToPdf(
    `EMI Demand Sheet (${selectedDateLabel})${agentFilter ? ` - ${agentFilter}` : ''}`,
    exportColumns,
    rows,
  )
  return <div className="emi-demand-sheet">
    <section className="emi-metrics">
      <Metric label="Scheduled demand" value={formatEmiMoney(scheduledTotal)} detail={`${rows.length} installments · ${selectedDateLabel}`} icon={CalendarDays} />
      <Metric label="Collected" value={formatEmiMoney(collectedTotal)} detail="Previously collected for matching installments" icon={CheckCircle2} tone="green" />
      <Metric label="Remaining demand" value={formatEmiMoney(remainingTotal)} detail="Outstanding across current filters" icon={WalletCards} tone="amber" />
      <Metric label="Demand scope" value={agentFilter || 'All agents'} detail={`${branchFilter || 'All branches'} · ${selectedDateLabel}`} icon={Users} tone="violet" />
    </section>
    <Panel title="Demand Sheet" description="Installment demand for the selected date range, agent and branch" actions={<div className="emi-actions">
      <button type="button" className="emi-button emi-button--secondary" onClick={() => window.print()}><Printer size={15} /> Print</button>
      <button type="button" className="emi-button emi-button--secondary" onClick={downloadDemandSheet}><Download size={15} /> Download PDF</button>
    </div>}>
      <div className="emi-toolbar">
        <label className="emi-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search borrower, phone, ID or loan account" aria-label="Search borrower, phone, ID or loan account" /></label>
        <label><span>From</span><input type="date" value={fromDate} max={toDate || undefined} onChange={event => setFromDate(event.target.value)} aria-label="Start due date" /></label>
        <label><span>To</span><input type="date" value={toDate} min={fromDate || undefined} onChange={event => setToDate(event.target.value)} aria-label="End due date" /></label>
        <label><span>Agent</span><select value={agentFilter} onChange={event => setAgentFilter(event.target.value)} aria-label="Filter demand by agent"><option value="">All agents</option>{emiAgents.map(item => <option key={item}>{item}</option>)}</select></label>
        <label><span>Branch</span><select value={branchFilter} onChange={event => setBranchFilter(event.target.value)} aria-label="Filter demand by branch"><option value="">All branches</option>{emiBranches.map(item => <option key={item}>{item}</option>)}</select></label>
        <label><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value as EmiStatus | '')} aria-label="Filter demand by payment status"><option value="">All statuses</option>{['Paid', 'Partially Paid', 'Pending', 'Overdue', 'Advance Paid'].map(item => <option key={item}>{item}</option>)}</select></label>
      </div>
      <Table columns={[{ key: 'member', label: 'Member' }, { key: 'account', label: 'Loan account' }, { key: 'branch', label: 'Branch' }, { key: 'agent', label: 'Agent' }, { key: 'due', label: 'Due date' }, { key: 'scheduled', label: 'Scheduled EMI' }, { key: 'previous', label: 'Previously paid' }, { key: 'payable', label: 'Scheduled payable' }, { key: 'paid', label: 'Paid' }, { key: 'remaining', label: 'Remaining' }, { key: 'status', label: 'Status' }]}
        rows={rows.map(record => ({ id: record.id, member: `${record.memberName} · ${record.memberId}`, account: record.loanAccount, branch: record.branch, agent: record.agent, due: record.dueDate, scheduled: formatEmiMoney(record.scheduledEmi), previous: formatEmiMoney(record.previouslyPaid), payable: formatEmiMoney(record.scheduledEmi), paid: formatEmiMoney(record.paidAmount), remaining: formatEmiMoney(record.outstanding), status: <Status tone={statusTone(record.status)}>{record.status}</Status> }))} />
    </Panel>
  </div>
}

function AgentsView() {
  const pendingTotal = demoAgents.reduce((total, agent) => total + agent.pending, 0)
  return <>
    <section className="emi-metrics">
      <Metric label="Active agents" value="3" detail="Demo collection workforce" icon={Users} />
      <Metric label="Target today" value={formatEmiMoney(77000)} detail="Combined daily target" icon={IndianRupee} />
      <Metric label="Collected today" value={formatEmiMoney(64200)} detail="83.4% achievement" icon={CheckCircle2} tone="green" />
      <Metric label="Remaining demand" value={formatEmiMoney(pendingTotal)} detail="Across assigned installments" icon={Clock3} tone="amber" />
    </section>
    <Panel title="Agent performance" description="Daily targets, repayment collections and remaining demand" actions={<ExportActions />}>
      <Table columns={[{ key: 'name', label: 'Agent' }, { key: 'employee', label: 'Employee ID' }, { key: 'branch', label: 'Branch' }, { key: 'area', label: 'Area' }, { key: 'members', label: 'Members' }, { key: 'target', label: 'Daily target' }, { key: 'collected', label: 'Collected' }, { key: 'pending', label: 'Remaining demand' }, { key: 'transactions', label: 'Transactions' }]}
        rows={demoAgents.map(agent => ({ id: agent.id, name: agent.name, employee: agent.employeeId, branch: agent.branch, area: agent.area, members: agent.members, target: formatEmiMoney(agent.dailyTarget), collected: formatEmiMoney(agent.collected), pending: formatEmiMoney(agent.pending), transactions: agent.transactions }))} />
    </Panel>
  </>
}

function HistoryView({ onReceipt }: { onReceipt: (payment: CollectionPayment) => void }) {
  const [query, setQuery] = useState('')
  const payments = demoPayments.filter(payment => `${payment.memberName} ${payment.memberId} ${payment.loanAccount}`.toLowerCase().includes(query.toLowerCase()))
  const member = demoCollections.find(record => record.memberId === 'M-1088') ?? demoCollections[0]
  return <>
    <div className="emi-toolbar"><label className="emi-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search member or loan account" /></label></div>
    <div className="emi-member-grid">
      <Panel title="Member details" description="Selected demo member">
        <div className="emi-member-profile"><span>{member.memberName.split(' ').map(part => part[0]).join('').slice(0, 2)}</span><div><strong>{member.memberName}</strong><small>{member.memberId} · {member.mobile}</small></div></div>
        <dl className="emi-detail-list"><div><dt>Loan account</dt><dd>{member.loanAccount}</dd></div><div><dt>Loan type</dt><dd>{member.loanType}</dd></div><div><dt>Loan outstanding</dt><dd>{formatEmiMoney(member.outstanding)}</dd></div><div><dt>Total EMI paid</dt><dd>{formatEmiMoney(member.paidAmount)}</dd></div><div><dt>Total overdue</dt><dd>{formatEmiMoney(member.status === 'Overdue' ? member.outstanding : 0)}</dd></div></dl>
      </Panel>
      <Panel title="Payment history" description="Recorded demo transactions" actions={<ExportActions />}>
        <Table columns={[{ key: 'id', label: 'Transaction ID' }, { key: 'receipt', label: 'Receipt' }, { key: 'date', label: 'Payment date' }, { key: 'installment', label: 'Installment' }, { key: 'scheduled', label: 'Scheduled EMI' }, { key: 'paid', label: 'Actual paid' }, { key: 'method', label: 'Method' }, { key: 'agent', label: 'Agent' }, { key: 'status', label: 'Verification' }, { key: 'action', label: 'Action' }]}
          rows={payments.map(payment => ({ id: payment.transactionId, receipt: payment.receiptNumber, date: payment.paymentDate, installment: payment.installmentNumber, scheduled: formatEmiMoney(payment.scheduledEmi), paid: formatEmiMoney(payment.amount), method: payment.paymentMethod, agent: payment.agent, status: <Status tone={statusTone(payment.verificationStatus)}>{payment.verificationStatus}</Status>, action: <button type="button" className="emi-link-button" disabled={payment.verificationStatus !== 'Verified'} onClick={() => onReceipt(payment)}><Eye size={13} /> Receipt</button> }))} />
      </Panel>
    </div>
  </>
}

function ReceiptView({ onReceipt }: { onReceipt: (payment: CollectionPayment) => void }) {
  return <Panel title="Available receipts" description="Only verified demo payments receive a successful receipt" actions={<ExportActions />}><Table
    columns={[{ key: 'receipt', label: 'Receipt number' }, { key: 'transaction', label: 'Transaction ID' }, { key: 'member', label: 'Member' }, { key: 'account', label: 'Loan account' }, { key: 'date', label: 'Payment date' }, { key: 'amount', label: 'Amount' }, { key: 'status', label: 'Status' }, { key: 'action', label: 'Action' }]}
    rows={demoPayments.map(payment => ({ id: payment.receiptNumber, receipt: payment.receiptNumber, transaction: payment.transactionId, member: payment.memberName, account: payment.loanAccount, date: payment.paymentDate, amount: formatEmiMoney(payment.amount), status: <Status tone={statusTone(payment.verificationStatus)}>{payment.verificationStatus}</Status>, action: <button type="button" className="emi-link-button" disabled={payment.verificationStatus !== 'Verified'} onClick={() => onReceipt(payment)}><Eye size={13} /> Preview</button> }))} />
  </Panel>
}

function VerificationView() {
  const [selected, setSelected] = useState<CollectionPayment | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [notice, setNotice] = useState('')
  const [payments, setPayments] = useState(demoPayments)

  function verify(payment: CollectionPayment) {
    setPayments(current => current.map(item => item.recordId === payment.recordId ? {
      ...item,
      verificationStatus: 'Verified',
      verificationHistory: [...item.verificationHistory, 'Verified in demo UI — backend approval not recorded'],
    } : item))
    setSelected(null)
    setNotice('Demo verification state updated locally only.')
  }

  function reject(payment: CollectionPayment) {
    if (!rejectReason.trim()) return
    setPayments(current => current.map(item => item.recordId === payment.recordId ? {
      ...item,
      verificationStatus: 'Rejected',
      verificationHistory: [...item.verificationHistory, `Rejected in demo UI: ${rejectReason.trim()}`],
    } : item))
    setRejectReason('')
    setSelected(null)
    setNotice('Demo rejection state updated locally only.')
  }

  return <>
    {notice && <div className="emi-notice"><CircleAlert size={16} /><span>{notice}</span></div>}
    <section className="emi-metrics">
      <Metric label="Submitted" value="5" detail="Awaiting verification" icon={Clock3} tone="amber" />
      <Metric label="Verified" value="18" detail="Successful demo history" icon={BadgeCheck} tone="green" />
      <Metric label="Rejected" value="2" detail="Mandatory reason recorded" icon={CircleAlert} tone="red" />
      <Metric label="Needs manual review" value="2" detail="Submission exceptions" icon={CircleAlert} tone="violet" />
    </section>
    <Panel title="Verification queue" description="Payment recording and approval remain separate states" actions={<ExportActions />}>
      <Table columns={[{ key: 'id', label: 'Transaction' }, { key: 'member', label: 'Member' }, { key: 'amount', label: 'Amount' }, { key: 'method', label: 'Method' }, { key: 'reference', label: 'Reference' }, { key: 'agent', label: 'Agent' }, { key: 'submitted', label: 'Submitted' }, { key: 'status', label: 'Status' }, { key: 'action', label: 'Action' }]}
        rows={payments.map(payment => ({ id: payment.transactionId, member: `${payment.memberName} · ${payment.memberId}`, amount: formatEmiMoney(payment.amount), method: payment.paymentMethod, reference: payment.transactionReference, agent: payment.agent, submitted: payment.submittedAt, status: <Status tone={statusTone(payment.verificationStatus)}>{payment.verificationStatus}</Status>, action: <button type="button" className="emi-link-button" onClick={() => setSelected(payment)}>View & decide</button> }))} />
    </Panel>
    {selected && <div className="emi-dialog-backdrop"><section className="emi-dialog emi-dialog--narrow" role="dialog" aria-modal="true" aria-label="Collection verification">
      <header><div><span>VERIFICATION REVIEW</span><h2>{selected.transactionId}</h2></div><button type="button" className="emi-icon-button" onClick={() => setSelected(null)} aria-label="Close"><X size={18} /></button></header>
      <dl className="emi-detail-list emi-detail-list--grid"><div><dt>Member</dt><dd>{selected.memberName} · {selected.memberId}</dd></div><div><dt>Loan account</dt><dd>{selected.loanAccount}</dd></div><div><dt>Amount</dt><dd>{formatEmiMoney(selected.amount)}</dd></div><div><dt>Reference</dt><dd>{selected.transactionReference}</dd></div><div><dt>Agent</dt><dd>{selected.agent}</dd></div><div><dt>Submitted</dt><dd>{selected.submittedAt}</dd></div></dl>
      <div className="emi-verification-history"><strong>Verification history</strong>{selected.verificationHistory.map(item => <span key={item}>{item}</span>)}</div>
      <label className="emi-field"><span>Rejection reason (required to reject)</span><textarea value={rejectReason} onChange={event => setRejectReason(event.target.value)} rows={3} placeholder="Enter the mandatory reason" /></label>
      <footer><button type="button" className="emi-button emi-button--danger" disabled={!rejectReason.trim()} onClick={() => reject(selected)}>Reject payment</button><button type="button" className="emi-button" onClick={() => verify(selected)} disabled={selected.submittedBy === 'Collection Manager'}>Verify payment</button></footer>
    </section></div>}
  </>
}

function OverdueView() {
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [history, setHistory] = useState<{ id: string; text: string }[]>([])
  const filtered = demoOverdues.filter(record => (!status || record.followUpStatus === status) && `${record.memberName} ${record.memberId} ${record.loanAccount}`.toLowerCase().includes(query.toLowerCase()))
  return <>
    <div className="emi-toolbar"><label className="emi-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search member or loan account" /></label><label><select value={status} onChange={event => setStatus(event.target.value)}><option value="">All follow-up statuses</option>{['New Overdue', 'Follow-up Required', 'Contacted', 'Promise to Pay', 'Resolved'].map(item => <option key={item}>{item}</option>)}</select></label></div>
    <Panel title="Overdue accounts" description="Follow-up status and collection history" actions={<ExportActions />}>
      <Table columns={[{ key: 'member', label: 'Member' }, { key: 'account', label: 'Loan account' }, { key: 'branch', label: 'Branch' }, { key: 'agent', label: 'Assigned agent' }, { key: 'installment', label: 'Due installment' }, { key: 'due', label: 'Due date' }, { key: 'days', label: 'Days overdue' }, { key: 'outstanding', label: 'Outstanding' }, { key: 'previous', label: 'Previous collection' }, { key: 'status', label: 'Follow-up' }, { key: 'action', label: 'Action' }]}
        rows={filtered.map(record => ({ id: record.id, member: `${record.memberName} · ${record.memberId}`, account: record.loanAccount, branch: record.branch, agent: record.agent, installment: record.dueInstallment, due: record.dueDate, days: record.daysOverdue, outstanding: formatEmiMoney(record.outstanding), previous: formatEmiMoney(record.previousCollection), status: <Status tone={statusTone(record.followUpStatus)}>{record.followUpStatus}</Status>, action: <button type="button" className="emi-link-button" onClick={() => setHistory(current => [...current, { id: record.id, text: `Follow-up recorded for ${record.memberName} in demo session.` }])}>Add follow-up</button> }))} />
    </Panel>
    {history.length > 0 && <Panel title="Follow-up history" description="Local demo session history"><div className="emi-followup-history">{history.map(item => <span key={`${item.id}-${item.text}`}><CheckCircle2 size={14} />{item.text}</span>)}</div></Panel>}
  </>
}

function ReportsView() {
  const [report, setReport] = useState('Daily Collection Report')
  const reportNames = [
    'Daily Collection Report', 'Monthly Collection Report', 'Branch-wise Collection Report',
    'Agent-wise Collection Report', 'Member-wise Collection Report', 'Payment Method Report',
    'Overdue Collection Report', 'Partial Payment Report', 'Advance Payment Report',
    'Pending Verification Report',
  ]
  return <>
    <section className="emi-metrics">
      <Metric label="Collection today" value={formatEmiMoney(68450)} detail="All demo payment methods" icon={IndianRupee} tone="green" />
      <Metric label="Collection MTD" value={formatEmiMoney(1240000)} detail="December demo period" icon={CalendarDays} tone="violet" />
      <Metric label="Overdue collected" value={formatEmiMoney(12800)} detail="Recovered overdue amount" icon={CircleAlert} tone="amber" />
      <Metric label="Pending verification" value="₹86,200" detail="Awaiting independent review" icon={Clock3} tone="red" />
    </section>
    <div className="emi-toolbar">
      <label><select value={report} onChange={event => setReport(event.target.value)}>{reportNames.map(name => <option key={name}>{name}</option>)}</select></label>
      <label><input type="date" defaultValue="2026-12-01" /></label>
      <label><input type="date" defaultValue="2026-12-07" /></label>
      <label><select><option value="">All branches</option>{emiBranches.map(branch => <option key={branch}>{branch}</option>)}</select></label>
      <label><select><option value="">All agents</option>{emiAgents.map(agent => <option key={agent}>{agent}</option>)}</select></label>
      <label className="emi-search"><Search size={16} /><input placeholder="Search report records" /></label>
    </div>
    <Panel title={report} description="Illustrative report preview. Date and branch filters are UI controls only." actions={<ExportActions />}>
      <div className="emi-report-grid">
        <MiniChart values={[38, 52, 47, 63, 58, 71, 68]} labels={['1', '2', '3', '4', '5', '6', '7']} />
        <div className="emi-report-summary"><span><small>Total collected</small><strong>{formatEmiMoney(68450)}</strong></span><span><small>Transactions</small><strong>42</strong></span><span><small>Average payment</small><strong>{formatEmiMoney(1629)}</strong></span></div>
      </div>
      <Table columns={[{ key: 'period', label: 'Period / Member' }, { key: 'branch', label: 'Branch' }, { key: 'agent', label: 'Agent' }, { key: 'demand', label: 'Demand' }, { key: 'collected', label: 'Collected' }, { key: 'pending', label: 'Pending' }, { key: 'achievement', label: 'Achievement' }]}
        rows={emiBranches.map((branch, index) => ({ id: branch, period: index === 0 ? 'December 7' : branch, branch, agent: emiAgents[index] ?? emiAgents[0], demand: formatEmiMoney([28000, 24500, 22000, 17500][index]), collected: formatEmiMoney([24500, 18200, 15150, 10600][index]), pending: formatEmiMoney([3500, 6300, 6850, 6900][index]), achievement: <Status tone="green">{[87.5, 74.3, 68.9, 60.6][index].toFixed(1)}%</Status> }))} />
    </Panel>
  </>
}

function PaymentDialog({ record, onClose, onSubmit }: {
  record: CollectionRecord
  onClose: () => void
  onSubmit: (payment: CollectionPayment) => void
}) {
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(getLocalDate())
  const [method, setMethod] = useState<PaymentMethod>('Cash')
  const [reference, setReference] = useState('')
  const [agent, setAgent] = useState(record.agent)
  const [remarks, setRemarks] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const amountNumber = Number(amount)
  const allocation = allocatePayment(record.scheduledEmi, record.outstanding, Number.isFinite(amountNumber) ? amountNumber : 0)
  const referenceRequired = method !== 'Cash'
  const valid = amountNumber > 0 && (!referenceRequired || reference.trim().length > 0)

  function preparePayment() {
    if (!valid || submitted) return
    setConfirm(true)
  }

  function submitPayment() {
    if (!valid || submitted) return
    setSubmitted(true)
    const allocationId = `${record.installmentNumber}`
    const submittedAt = new Date()
    const transactionId = `TXN-DEMO-${record.id}-${submittedAt.getTime()}`
    onSubmit({
      transactionId,
      receiptNumber: `RCP-DEMO-${record.id}-${submittedAt.getTime()}`,
      recordId: record.id,
      memberId: record.memberId,
      memberName: record.memberName,
      loanAccount: record.loanAccount,
      branch: record.branch,
      installmentNumber: record.installmentNumber,
      scheduledEmi: record.scheduledEmi,
      amount: amountNumber,
      paymentDate,
      paymentMethod: method,
      transactionReference: reference.trim() || 'CASH-SELF-REPORTED',
      agent,
      remarks,
      verificationStatus: 'Submitted',
      allocations: [{ installmentNumber: Number(allocationId), scheduledAmount: record.scheduledEmi, appliedAmount: allocation.appliedAmount, remainingAmount: allocation.remainingAmount }],
      advanceAmount: allocation.advanceAmount,
      remainingBalance: allocation.remainingAmount,
      submittedAt: submittedAt.toLocaleString('en-IN'),
      submittedBy: agent,
      verificationHistory: ['Prepared in demo UI', 'Not submitted to backend'],
    })
  }

  return <div className="emi-dialog-backdrop"><section className="emi-dialog" role="dialog" aria-modal="true" aria-label="EMI repayment">
    <header><div><span>EMI REPAYMENT · DEMO</span><h2>Record EMI repayment</h2></div><button type="button" className="emi-icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
    <div className="emi-dialog-body">
      <div className="emi-payment-summary"><div><small>Member</small><strong>{record.memberName}</strong><span>{record.memberId} · {record.mobile}</span></div><div><small>Loan account</small><strong>{record.loanAccount}</strong><span>{record.loanType} · {record.branch}</span></div></div>
      <div className="emi-dialog-fields">
        <label className="emi-field"><span>Installment number</span><input value={String(record.installmentNumber)} disabled /></label>
        <label className="emi-field"><span>Scheduled EMI</span><input value={formatEmiMoney(record.scheduledEmi)} disabled /></label>
        <label className="emi-field"><span>Outstanding installment</span><input value={formatEmiMoney(record.outstanding)} disabled /></label>
        <label className="emi-field"><span>Previously paid</span><input value={formatEmiMoney(record.previouslyPaid)} disabled /></label>
        <label className="emi-field"><span>Collection amount *</span><input type="number" min="0.01" step="0.01" value={amount} onChange={event => { setAmount(event.target.value); setConfirm(false) }} placeholder="0.00" /></label>
        <label className="emi-field"><span>Payment date *</span><input type="date" value={paymentDate} onChange={event => setPaymentDate(event.target.value)} /></label>
        <label className="emi-field"><span>Payment method *</span><select value={method} onChange={event => setMethod(event.target.value as PaymentMethod)}>{['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Other'].map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="emi-field"><span>Transaction reference {referenceRequired ? '*' : ''}</span><input value={reference} onChange={event => setReference(event.target.value)} placeholder={referenceRequired ? 'Required for this method' : 'Optional for cash'} /></label>
        <label className="emi-field"><span>Collection agent *</span><select value={agent} onChange={event => setAgent(event.target.value)}>{emiAgents.map(item => <option key={item}>{item}</option>)}</select></label>
        <label className="emi-field emi-field--wide"><span>Remarks</span><textarea rows={3} value={remarks} onChange={event => setRemarks(event.target.value)} placeholder="Collection notes" /></label>
      </div>
      <div className="emi-allocation"><div><span>Applied to this installment</span><strong>{formatEmiMoney(allocation.appliedAmount)}</strong></div><div><span>Remaining installment balance</span><strong>{formatEmiMoney(allocation.remainingAmount)}</strong></div><div><span>Advance / unapplied amount</span><strong>{formatEmiMoney(allocation.advanceAmount)}</strong></div></div>
      {amountNumber > record.outstanding && <div className="emi-notice emi-notice--warning"><CircleAlert size={16} /><span>This payment exceeds the current installment outstanding. The excess is shown separately as unapplied advance and requires explicit confirmation.</span></div>}
      {!valid && amount !== '' && <div className="emi-notice emi-notice--warning"><CircleAlert size={16} /><span>Enter an amount greater than zero{referenceRequired ? ' and a transaction reference' : ''}.</span></div>}
      {confirm && <div className="emi-confirm"><CheckCircle2 size={18} /><div><strong>Confirm demo payment draft</strong><span>Do not submit unless the amount, allocation and method are correct. This UI does not create a real financial transaction.</span></div></div>}
    </div>
    <footer><button type="button" className="emi-button emi-button--secondary" onClick={onClose}>Cancel</button>{confirm
      ? <button type="button" className="emi-button" disabled={!valid || submitted} onClick={submitPayment}>Confirm & prepare draft</button>
      : <button type="button" className="emi-button" disabled={!valid || submitted} onClick={preparePayment}>Review & confirm</button>}</footer>
  </section></div>
}

function getLocalDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getLocalTime() {
  const now = new Date()
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

function ReceiptDialog({ payment, onClose }: { payment: CollectionPayment; onClose: () => void }) {
  return <div className="emi-dialog-backdrop"><section className="emi-receipt" role="dialog" aria-modal="true" aria-label="Payment receipt">
    <header><div><span>DoorToDoor Microfinance</span><small>Community financial services · Receipt copy</small></div><button type="button" className="emi-icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
    <div className="emi-receipt-status"><BadgeCheck size={16} /><span>Verified payment receipt</span></div>
    <dl className="emi-receipt-grid"><div><dt>Receipt number</dt><dd>{payment.receiptNumber}</dd></div><div><dt>Transaction ID</dt><dd>{payment.transactionId}</dd></div><div><dt>Member ID</dt><dd>{payment.memberId}</dd></div><div><dt>Member name</dt><dd>{payment.memberName}</dd></div><div><dt>Loan account</dt><dd>{payment.loanAccount}</dd></div><div><dt>Branch</dt><dd>{payment.branch}</dd></div><div><dt>Payment date &amp; time</dt><dd>{[payment.paymentDate, payment.paymentTime].filter(Boolean).join(' ')}</dd></div><div><dt>Installment</dt><dd>{payment.installmentNumber}</dd></div><div><dt>Scheduled EMI</dt><dd>{formatEmiMoney(payment.scheduledEmi)}</dd></div><div><dt>Amount received</dt><dd>{formatEmiMoney(payment.amount)}</dd></div>{payment.lateFee !== undefined && <div><dt>Late fee</dt><dd>{formatEmiMoney(payment.lateFee)}</dd></div>}{payment.advanceApplied !== undefined && <div><dt>Existing advance applied</dt><dd>{formatEmiMoney(payment.advanceApplied)}</dd></div>}<div><dt>Payment method</dt><dd>{payment.paymentMethod}</dd></div><div><dt>Transaction reference</dt><dd>{payment.transactionReference}</dd></div><div><dt>Remaining balance</dt><dd>{formatEmiMoney(payment.remainingBalance)}</dd></div><div><dt>Collection agent</dt><dd>{payment.agent}</dd></div></dl>
    <div className="emi-signatures"><div><span /><small>Collection agent signature</small></div><div><span /><small>Authorized signature</small></div></div>
    <footer><button type="button" className="emi-button emi-button--secondary" onClick={onClose}>Close</button><button type="button" className="emi-button" onClick={() => window.print()}><Printer size={15} /> Print receipt</button></footer>
  </section></div>
}
