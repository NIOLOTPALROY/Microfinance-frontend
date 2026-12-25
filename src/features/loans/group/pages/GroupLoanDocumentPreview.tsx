import { printSheet } from '@/printing/printSheet'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Download, X } from 'lucide-react'
import { formatLoanCurrency } from '../../personal/utils/loanFormatting'
import type { LoanGroup, GroupLoanRecord } from '../data/groupLoanTypes'

export type GroupLoanDocumentType = 'consolidated-schedule' | 'separate-schedule' | 'sanction-letter'

const documentTitles: Record<GroupLoanDocumentType, string> = {
  'consolidated-schedule': 'Consolidated Schedule',
  'separate-schedule': 'Separate Schedule',
  'sanction-letter': 'Group Sanction Letter',
}

function formatDocumentDate(value: string) {
  if (value === '—') return value
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

function getLocalDateInputValue() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function AccountSummary({ loan }: { loan: GroupLoanRecord }) {
  return (
    <section className="loan-account-document-section">
      <h2>Group and account information</h2>
      <dl>
        <div><dt>Group name</dt><dd>{loan.groupName}</dd></div>
        <div><dt>Group loan account</dt><dd>{loan.id}</dd></div>
        <div><dt>Group ID</dt><dd>{loan.groupId}</dd></div>
        <div><dt>Branch</dt><dd>{loan.branch}</dd></div>
        <div><dt>Account status</dt><dd>{loan.status}</dd></div>
        <div><dt>Instalment frequency</dt><dd>{loan.frequency}</dd></div>
      </dl>
    </section>
  )
}

function ConsolidatedSchedule({ loan }: { loan: GroupLoanRecord }) {
  if (loan.nextDue === '—') {
    return <div className="loan-account-document-info">No upcoming instalment is recorded for this account.</div>
  }

  return (
    <>
      <table className="loan-account-document-table">
        <thead><tr><th>Due date</th><th>Group instalment</th><th>Account outstanding</th><th>Status</th></tr></thead>
        <tbody>
          <tr>
            <td>{formatDocumentDate(loan.nextDue)}</td>
            <td>{formatLoanCurrency(loan.instalment)}</td>
            <td>{formatLoanCurrency(loan.outstanding)}</td>
            <td>{loan.status === 'Overdue' ? `${loan.daysOverdue} days overdue` : loan.status}</td>
          </tr>
        </tbody>
      </table>
      <p className="loan-account-document-muted">This document shows the saved loan account and next recorded instalment.</p>
    </>
  )
}

function SeparateSchedule({ loan, group }: { loan: GroupLoanRecord; group?: LoanGroup }) {
  const members = group?.members ?? []
  if (!members.length) {
    return <div className="loan-account-document-info">Group member details are not available for this account.</div>
  }

  const totalPaise = Math.max(0, Math.round(loan.instalment * 100))
  const basePaise = Math.floor(totalPaise / members.length)
  const extraPaise = totalPaise - basePaise * members.length

  return (
    <>
      <p className="loan-account-document-muted">
        Equal-share estimate only. Confirm approved member allocations before collecting individual amounts.
      </p>
      <table className="loan-account-document-table">
        <thead><tr><th>No.</th><th>Member</th><th>Member ID</th><th>Due date</th><th>Estimated share</th></tr></thead>
        <tbody>{members.map((member, index) => {
          const sharePaise = basePaise + (index < extraPaise ? 1 : 0)
          return (
            <tr key={member.id}>
              <td>{index + 1}</td>
              <td>{member.name}</td>
              <td>{member.id}</td>
              <td>{formatDocumentDate(loan.nextDue)}</td>
              <td>{formatLoanCurrency(sharePaise / 100)}</td>
            </tr>
          )
        })}</tbody>
      </table>
    </>
  )
}

function SanctionLetter({ loan, group }: { loan: GroupLoanRecord; group?: LoanGroup }) {
  return (
    <div className="loan-account-sanction-letter">
      <div className="loan-account-sanction-recipient">
        <span>ISSUED TO</span>
        <strong>{loan.groupName}</strong>
        <small>Group Loan Account {loan.id}</small>
      </div>
      <p className="loan-account-sanction-subject">
        <span>SUBJECT</span>
        <strong>Group Loan Sanction Details</strong>
      </p>
      <p>Dear {loan.groupName},</p>
      <p>This document summarizes the saved group-loan account details.</p>
      <section className="loan-account-document-section loan-account-document-sanction-particulars">
        <h2>Loan particulars</h2>
        <dl>
          <div><dt>Group loan account</dt><dd>{loan.id}</dd></div>
          <div><dt>Group ID</dt><dd>{loan.groupId}</dd></div>
          <div><dt>Branch</dt><dd>{loan.branch}</dd></div>
          <div><dt>Group members</dt><dd>{group?.members.length ?? 'Not recorded'}</dd></div>
          <div><dt>Principal amount</dt><dd>{formatLoanCurrency(loan.principal)}</dd></div>
          <div><dt>Current outstanding</dt><dd>{formatLoanCurrency(loan.outstanding)}</dd></div>
          <div><dt>Instalment amount</dt><dd>{formatLoanCurrency(loan.instalment)}</dd></div>
          <div><dt>Repayment frequency</dt><dd>{loan.frequency}</dd></div>
        </dl>
      </section>
      <p>
        This preview is based on saved account data. Confirm the approved interest rate,
        tenure, full repayment schedule, member allocations, fees and signatures against verified records before issuance.
      </p>
      <p className="loan-account-sanction-closing">Yours sincerely,<br /><strong>For AM Door To Door Micro Foundation</strong></p>
      <div className="loan-account-document-signatures">
        <span>Group representative signature</span>
        <span>Authorized signatory</span>
        <span>Date</span>
      </div>
    </div>
  )
}

export default function GroupLoanDocumentPreview({
  loan,
  group,
  documentType,
  onClose,
}: {
  loan: GroupLoanRecord
  group?: LoanGroup
  documentType: GroupLoanDocumentType
  onClose: () => void
}) {
  useEffect(() => {
    document.documentElement.classList.add('loan-account-document-print-mode')
    document.body.classList.add('loan-account-document-print-mode')
    return () => {
      document.documentElement.classList.remove('loan-account-document-print-mode')
      document.body.classList.remove('loan-account-document-print-mode')
    }
  }, [])

  const title = documentTitles[documentType]

  return createPortal(
    <div className="loan-account-modal-backdrop loan-account-document-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="loan-account-modal loan-account-document-modal group-loan-document-preview" role="dialog" aria-modal="true" aria-labelledby="group-loan-document-title">
        <header className="loan-account-document-controls">
          <div><span>GROUP ACCOUNT DOCUMENT</span><h2 id="group-loan-document-title">{title}</h2></div>
          <div>
            <button type="button" className="loan-account-modal-submit" onClick={() => void printSheet({ title, reference: loan.id, content: '.loan-account-document-sheet' })}><Download size={15} /> Print / Save PDF</button>
            <button type="button" onClick={onClose} aria-label="Close document preview"><X size={18} /></button>
          </div>
        </header>
        <article className="loan-account-document-sheet">
          <div className="loan-account-document-watermark" aria-hidden="true">
            {Array.from({ length: 10 }, (_, index) => <span key={index}>AM DOOR TO DOOR MICRO FOUNDATION</span>)}
          </div>
          <div className="loan-account-document-letterhead">
            <img className="loan-account-document-logo" src="/assets/AM_DOOR_TO_DOOR_MICRO_FOUNDATION.webp" alt="AM Door To Door Micro Foundation logo" />
            <div className="loan-account-document-company">
              <strong>AM DOOR TO DOOR</strong>
              <span>MICRO FOUNDATION</span>
              <p className="loan-account-document-company-address">{loan.branch} · Group lending</p>
            </div>
            <div className="loan-account-document-reference">
              <span>GROUP LOAN ACCOUNT</span>
              <strong>{loan.id}</strong>
            </div>
          </div>
          <div className="loan-account-document-heading">
            <div><span>GROUP LOAN RECORD · {loan.status.toUpperCase()}</span><h1>{title}</h1></div>
            <p>Prepared {formatDocumentDate(getLocalDateInputValue())}</p>
          </div>
          {documentType !== 'sanction-letter' && <AccountSummary loan={loan} />}
          {documentType === 'consolidated-schedule' && (
            <section className="loan-account-document-section"><h2>Consolidated repayment schedule</h2><ConsolidatedSchedule loan={loan} /></section>
          )}
          {documentType === 'separate-schedule' && (
            <section className="loan-account-document-section"><h2>Member repayment schedule</h2><SeparateSchedule loan={loan} group={group} /></section>
          )}
          {documentType === 'sanction-letter' && <SanctionLetter loan={loan} group={group} />}
          <footer>
            <strong>AM DOOR TO DOOR MICRO FOUNDATION</strong>
            <span>Confidential group account information · System record</span>
          </footer>
        </article>
      </section>
    </div>,
    document.body,
  )
}
