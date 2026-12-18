import { useCallback, useEffect, useMemo, useState } from 'react'
import { Eye, Search, ShieldCheck } from 'lucide-react'
import {
  ExpenseDialog,
  ExpenseMetricCards,
  ExpenseNotice,
  ExpensePage,
  ExpenseStatus,
  ExpenseTable,
  type ExpenseTableRow,
} from '../components/ExpenseUI'
import { expensesApi } from '../services/expensesApi'
import type { ExpenseApprovalRecord, ExpenseApprovalStatus } from '../types'
import { formatExpenseMoney } from '../utils/formatExpenseMoney'

function approvalTone(status: ExpenseApprovalStatus) {
  if (status === 'Approved') return 'green'
  if (status === 'Rejected') return 'red'
  if (status === 'Pending') return 'amber'
  return 'blue'
}

function isCanceled(error: unknown) {
  return error instanceof Error && error.name === 'CanceledError'
}

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
}

export default function ExpenseApprovalsPage() {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ExpenseApprovalStatus | ''>('')
  const [selectedApproval, setSelectedApproval] = useState<ExpenseApprovalRecord | null>(null)
  const [approvals, setApprovals] = useState<ExpenseApprovalRecord[]>([])
  const [summary, setSummary] = useState({ pending: 0, approved: 0, returnedForCorrection: 0 })
  const [remarks, setRemarks] = useState('')
  const [receiptUrl, setReceiptUrl] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isReviewing, setIsReviewing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setError('')
    try {
      const [records, counts] = await Promise.all([
        expensesApi.listExpenseApprovals(signal),
        expensesApi.getApprovalSummary(signal),
      ])
      if (signal?.aborted) return
      setApprovals(records)
      setSummary(counts)
    } catch (loadError) {
      if (!isCanceled(loadError)) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load expense approvals.')
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void loadData(controller.signal)
    })
    return () => controller.abort()
  }, [loadData])

  const filteredApprovals = useMemo(() => approvals.filter(approval => {
    const searchText = `${approval.id} ${approval.expenseId} ${approval.expenseTitle} ${approval.vendor} ${approval.branchName} ${approval.submittedBy}`.toLowerCase()
    return (!query.trim() || searchText.includes(query.trim().toLowerCase())) &&
      (!statusFilter || approval.approvalStatus === statusFilter)
  }), [approvals, query, statusFilter])

  const rows: ExpenseTableRow[] = filteredApprovals.map(approval => ({
    id: approval.id,
    expenseId: <strong>{approval.expenseId}</strong>,
    expense: <span className="expense-title-cell"><b>{approval.expenseTitle}</b><small>{approval.categoryName}</small></span>,
    vendor: approval.vendor,
    branch: approval.branchName,
    amount: formatExpenseMoney(approval.amount),
    submittedBy: approval.submittedBy,
    submittedAt: formatDate(approval.submittedAt),
    status: <ExpenseStatus tone={approvalTone(approval.approvalStatus)}>{approval.approvalStatus}</ExpenseStatus>,
    approver: approval.approverName ?? 'Not assigned',
    approvalDate: formatDate(approval.approvalDate),
    review: <button type="button" className="expense-link-button" onClick={() => openApproval(approval)}><Eye size={14} /> Review</button>,
  }))

  function openApproval(approval: ExpenseApprovalRecord) {
    setSelectedApproval(approval)
    setRemarks(approval.remarks ?? approval.rejectionReason ?? '')
    setReceiptUrl('')
    setError('')
  }

  async function loadReceipt() {
    if (!selectedApproval) return
    setError('')
    try {
      const receipt = await expensesApi.getReceipt(selectedApproval.expenseId)
      setReceiptUrl(receipt.url)
    } catch (receiptError) {
      setError(receiptError instanceof Error ? receiptError.message : 'Unable to load the receipt.')
    }
  }

  async function submitDecision(decision: 'Approved' | 'Rejected' | 'Returned for correction') {
    if (!selectedApproval) return
    setIsReviewing(true)
    setError('')
    try {
      await expensesApi.reviewExpense(selectedApproval.expenseId, { decision, remarks: remarks.trim() })
      setSuccess(`Expense ${decision.toLowerCase()}.`)
      setSelectedApproval(null)
      await loadData()
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : 'Unable to record the approval decision.')
    } finally {
      setIsReviewing(false)
    }
  }

  return (
    <ExpensePage
      title="Expense Approvals"
      description="Review submitted expenses, secure receipt access and recorded decision history."
    >
      {error && <ExpenseNotice tone="warning">{error} <button type="button" onClick={() => void loadData()}>Retry</button></ExpenseNotice>}
      {success && <ExpenseNotice>{success}</ExpenseNotice>}
      <ExpenseMetricCards metrics={[
        { label: 'Pending review', value: String(summary.pending), detail: 'Submitted expenses awaiting decision', icon: ShieldCheck, tone: 'amber' },
        { label: 'Approved', value: String(summary.approved), detail: 'Approved expense requests', icon: ShieldCheck, tone: 'green' },
        { label: 'Returned for correction', value: String(summary.returnedForCorrection), detail: 'Requests requiring submitter updates', icon: ShieldCheck, tone: 'violet' },
      ]} />
      <section className="expense-toolbar" aria-label="Approval filters">
        <label className="expense-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search expense, submitter or branch" aria-label="Search expense approvals" /></label>
        <label className="expense-filter"><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value as ExpenseApprovalStatus | '')}><option value="">All statuses</option>{['Pending', 'Approved', 'Rejected', 'Returned for correction'].map(status => <option key={status}>{status}</option>)}</select></label>
        <span className="expense-result-count">{isLoading ? 'Loading…' : `${filteredApprovals.length} approval records`}</span>
      </section>
      <ExpenseTable
        columns={[
          { key: 'expenseId', label: 'Expense ID' },
          { key: 'expense', label: 'Expense' },
          { key: 'vendor', label: 'Vendor' },
          { key: 'branch', label: 'Branch / Head Office' },
          { key: 'amount', label: 'Amount' },
          { key: 'submittedBy', label: 'Submitted by' },
          { key: 'submittedAt', label: 'Submitted at' },
          { key: 'status', label: 'Status' },
          { key: 'approver', label: 'Approver' },
          { key: 'approvalDate', label: 'Approval date' },
          { key: 'review', label: 'Receipt / review' },
        ]}
        rows={rows}
        emptyMessage="No approvals match the selected search and status."
      />
      {selectedApproval && (
        <ExpenseDialog
          open
          title="Expense approval details"
          description="Decision actions are available only while the expense is pending review."
          onClose={() => setSelectedApproval(null)}
          error={error}
          footer={(
            <>
              {selectedApproval.receiptFileName && !receiptUrl && <button type="button" className="expense-button expense-button--secondary" onClick={() => void loadReceipt()}>View receipt</button>}
              {receiptUrl && <a className="expense-button expense-button--secondary" href={receiptUrl} target="_blank" rel="noreferrer">Open receipt</a>}
              <button type="button" className="expense-button expense-button--secondary" onClick={() => setSelectedApproval(null)}>Close</button>
              {selectedApproval.approvalStatus === 'Pending' && <>
                <button type="button" className="expense-button" disabled={isReviewing} onClick={() => void submitDecision('Approved')}>Approve</button>
                <button type="button" className="expense-button expense-button--secondary" disabled={isReviewing || !remarks.trim()} onClick={() => void submitDecision('Returned for correction')}>Return for correction</button>
                <button type="button" className="expense-button expense-button--danger" disabled={isReviewing || !remarks.trim()} onClick={() => void submitDecision('Rejected')}>Reject</button>
              </>}
            </>
          )}
        >
          <dl className="expense-details-grid">
            <div><dt>Expense ID</dt><dd>{selectedApproval.expenseId}</dd></div>
            <div><dt>Expense</dt><dd>{selectedApproval.expenseTitle}</dd></div>
            <div><dt>Vendor</dt><dd>{selectedApproval.vendor}</dd></div>
            <div><dt>Category</dt><dd>{selectedApproval.categoryName}</dd></div>
            <div><dt>Branch / Head Office</dt><dd>{selectedApproval.branchName}</dd></div>
            <div><dt>Amount</dt><dd>{formatExpenseMoney(selectedApproval.amount)}</dd></div>
            <div><dt>Submitted by</dt><dd>{selectedApproval.submittedBy}</dd></div>
            <div><dt>Submitted at</dt><dd>{formatDate(selectedApproval.submittedAt)}</dd></div>
            <div><dt>Approver</dt><dd>{selectedApproval.approverName ?? 'Not assigned'}</dd></div>
            <div><dt>Approval date</dt><dd>{formatDate(selectedApproval.approvalDate)}</dd></div>
            <div><dt>Status</dt><dd><ExpenseStatus tone={approvalTone(selectedApproval.approvalStatus)}>{selectedApproval.approvalStatus}</ExpenseStatus></dd></div>
            <div><dt>Previous remarks</dt><dd>{selectedApproval.remarks ?? selectedApproval.rejectionReason ?? 'No remarks recorded'}</dd></div>
            <div className="expense-detail-attachment"><dt>Receipt</dt><dd>{selectedApproval.receiptFileName ?? 'No receipt attached'}</dd></div>
          </dl>
          {selectedApproval.approvalStatus === 'Pending' && (
            <label className="expense-field expense-field--full">
              <span>Decision remarks{selectedApproval.approvalStatus === 'Pending' ? ' (required for rejection or return)' : ''}</span>
              <textarea value={remarks} onChange={event => setRemarks(event.target.value)} rows={3} />
            </label>
          )}
        </ExpenseDialog>
      )}
    </ExpensePage>
  )
}
