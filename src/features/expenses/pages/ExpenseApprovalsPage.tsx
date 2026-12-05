import { useMemo, useState } from 'react'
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
import { demoExpenseApprovals } from '../data/demoExpenseData'
import type { ExpenseApprovalRecord, ExpenseApprovalStatus } from '../types'
import { formatExpenseMoney } from '../utils/formatExpenseMoney'

function approvalTone(status: ExpenseApprovalStatus) {
  if (status === 'Approved') return 'green'
  if (status === 'Rejected') return 'red'
  if (status === 'Pending') return 'amber'
  return 'blue'
}

export default function ExpenseApprovalsPage() {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ExpenseApprovalStatus | ''>('')
  const [selectedApproval, setSelectedApproval] = useState<ExpenseApprovalRecord | null>(null)

  const approvals = useMemo(() => demoExpenseApprovals.filter(approval => {
    const searchText = `${approval.id} ${approval.expenseId} ${approval.expenseTitle} ${approval.vendor} ${approval.branchName} ${approval.submittedBy}`.toLowerCase()
    return (!query.trim() || searchText.includes(query.trim().toLowerCase())) &&
      (!statusFilter || approval.approvalStatus === statusFilter)
  }), [query, statusFilter])

  const pendingCount = demoExpenseApprovals.filter(item => item.approvalStatus === 'Pending').length
  const approvedCount = demoExpenseApprovals.filter(item => item.approvalStatus === 'Approved').length
  const returnedCount = demoExpenseApprovals.filter(item => item.approvalStatus === 'Returned for correction').length

  const rows: ExpenseTableRow[] = approvals.map(approval => ({
    id: approval.id,
    expenseId: <strong>{approval.expenseId}</strong>,
    expense: <span className="expense-title-cell"><b>{approval.expenseTitle}</b><small>{approval.categoryName}</small></span>,
    vendor: approval.vendor,
    branch: approval.branchName,
    amount: formatExpenseMoney(approval.amount),
    submittedBy: approval.submittedBy,
    submittedAt: new Date(approval.submittedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
    status: <ExpenseStatus tone={approvalTone(approval.approvalStatus)}>{approval.approvalStatus}</ExpenseStatus>,
    approver: approval.approverName ?? 'Not assigned',
    approvalDate: approval.approvalDate ?? '—',
    receipt: <button type="button" className="expense-link-button" onClick={() => setSelectedApproval(approval)}><Eye size={14} /> Review</button>,
  }))

  return (
    <ExpensePage
      title="Expense Approvals"
      description="Review submitted expense requests, receipt information and the recorded decision history."
    >
      <ExpenseNotice tone="warning">Approval actions are frontend-only previews and are disabled. Final approval requires backend authorization, validation and an audit record.</ExpenseNotice>
      <ExpenseMetricCards metrics={[
        { label: 'Pending review', value: String(pendingCount), detail: 'Demo requests awaiting review', icon: ShieldCheck, tone: 'amber' },
        { label: 'Approved', value: String(approvedCount), detail: 'Illustrative decisions only', icon: ShieldCheck, tone: 'green' },
        { label: 'Returned for correction', value: String(returnedCount), detail: 'Illustrative decisions only', icon: ShieldCheck, tone: 'violet' },
      ]} />
      <section className="expense-toolbar" aria-label="Approval filters">
        <label className="expense-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search expense, submitter or branch" aria-label="Search expense approvals" /></label>
        <label className="expense-filter"><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value as ExpenseApprovalStatus | '')}><option value="">All statuses</option>{['Pending', 'Approved', 'Rejected', 'Returned for correction'].map(status => <option key={status}>{status}</option>)}</select></label>
        <span className="expense-result-count">{approvals.length} approval records</span>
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
          { key: 'receipt', label: 'Receipt / review' },
        ]}
        rows={rows}
        emptyMessage="No approvals match the selected search and status."
      />
      {selectedApproval && <ExpenseDialog
        open
        title="Expense approval details"
        description="Review information from this illustrative record. No decision can be submitted from this preview."
        onClose={() => setSelectedApproval(null)}
        footer={<>
          <button type="button" className="expense-button expense-button--secondary" onClick={() => setSelectedApproval(null)}>Close</button>
          <button type="button" className="expense-button" disabled title="Backend approval workflow is not connected">Approve · Disabled</button>
          <button type="button" className="expense-button expense-button--danger" disabled title="Backend approval workflow is not connected">Reject / return · Disabled</button>
        </>}
      >
        <dl className="expense-details-grid">
          <div><dt>Expense ID</dt><dd>{selectedApproval.expenseId}</dd></div>
          <div><dt>Expense</dt><dd>{selectedApproval.expenseTitle}</dd></div>
          <div><dt>Vendor</dt><dd>{selectedApproval.vendor}</dd></div>
          <div><dt>Category</dt><dd>{selectedApproval.categoryName}</dd></div>
          <div><dt>Branch / Head Office</dt><dd>{selectedApproval.branchName}</dd></div>
          <div><dt>Amount</dt><dd>{formatExpenseMoney(selectedApproval.amount)}</dd></div>
          <div><dt>Submitted by</dt><dd>{selectedApproval.submittedBy}</dd></div>
          <div><dt>Submitted at</dt><dd>{new Date(selectedApproval.submittedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</dd></div>
          <div><dt>Approver</dt><dd>{selectedApproval.approverName ?? 'Not assigned'}</dd></div>
          <div><dt>Approval date</dt><dd>{selectedApproval.approvalDate ?? 'Not reviewed'}</dd></div>
          <div><dt>Status</dt><dd><ExpenseStatus tone={approvalTone(selectedApproval.approvalStatus)}>{selectedApproval.approvalStatus}</ExpenseStatus></dd></div>
          <div><dt>Remarks</dt><dd>{selectedApproval.remarks ?? 'No remarks recorded'}</dd></div>
          <div><dt>Rejection / correction reason</dt><dd>{selectedApproval.rejectionReason ?? 'No reason recorded'}</dd></div>
          <div className="expense-detail-attachment"><dt>Receipt preview</dt><dd>{selectedApproval.receiptFileName ?? 'No receipt attached'}<small>Preview unavailable until secure file storage is connected.</small></dd></div>
        </dl>
      </ExpenseDialog>}
    </ExpensePage>
  )
}
