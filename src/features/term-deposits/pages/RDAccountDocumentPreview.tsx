import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Download, X } from 'lucide-react'
import { formatLoanCurrency } from '../../loans/personal/utils/loanFormatting'
import type { RDAccount } from '../types'
import { formatRDDate, getLocalDateInputValue, getRDInstallmentSchedule } from '../utils/rdCalculations'

export type RDAccountDocumentType = 'consolidated-schedule' | 'separate-schedule' | 'account-certificate'

const documentTitles: Record<RDAccountDocumentType, string> = {
  'consolidated-schedule': 'Consolidated Schedule',
  'separate-schedule': 'Separate Schedule',
  'account-certificate': 'RD Account Certificate',
}

function ScheduleTable({ account, separate = false }: { account: RDAccount; separate?: boolean }) {
  const schedule = getRDInstallmentSchedule(
    account.startDate,
    account.tenurePeriods,
    account.installmentAmount,
    account.frequency,
    account.paidInstallments,
    getLocalDateInputValue(),
    account.gracePeriodDays,
  )

  return (
    <>
      <table className="loan-account-document-table">
        <thead><tr>{separate && <th>Member</th>}<th>No.</th><th>Due date</th><th>Instalment amount</th><th>Status</th></tr></thead>
        <tbody>{schedule.map(installment => (
          <tr key={installment.number}>
            {separate && <td>{account.member.name}</td>}
            <td>{installment.number}</td>
            <td>{formatRDDate(installment.dueDate)}</td>
            <td>{formatLoanCurrency(installment.amount)}</td>
            <td>{installment.status}</td>
          </tr>
        ))}</tbody>
      </table>
      <p className="loan-account-document-muted">
        {schedule.length} {account.frequency.toLowerCase()} instalments · Quarterly compounding estimate.
      </p>
    </>
  )
}

function AccountCertificate({ account }: { account: RDAccount }) {
  return (
    <div className="loan-account-sanction-letter">
      <div className="loan-account-sanction-recipient">
        <span>ACCOUNT HOLDER</span>
        <strong>{account.member.name}</strong>
        <small>Recurring Deposit Account {account.id}</small>
      </div>
      <p className="loan-account-sanction-subject">
        <span>SUBJECT</span>
        <strong>Recurring Deposit Account Details</strong>
      </p>
      <p>Dear {account.member.name},</p>
      <p>This certificate summarizes the recurring deposit details currently available in the demonstration account.</p>
      <section className="loan-account-document-section loan-account-document-sanction-particulars">
        <h2>Account particulars</h2>
        <dl>
          <div><dt>RD account</dt><dd>{account.id}</dd></div>
          <div><dt>Product</dt><dd>{account.productName}</dd></div>
          <div><dt>Member ID</dt><dd>{account.member.id}</dd></div>
          <div><dt>Branch</dt><dd>{account.member.branch}</dd></div>
          <div><dt>Instalment amount</dt><dd>{formatLoanCurrency(account.installmentAmount)} · {account.frequency}</dd></div>
          <div><dt>Annual interest rate</dt><dd>{account.annualRate}% p.a.</dd></div>
          <div><dt>Tenure</dt><dd>{account.tenurePeriods} {account.frequency.toLowerCase()} deposits</dd></div>
          <div><dt>Maturity date</dt><dd>{formatRDDate(account.maturityDate)}</dd></div>
          <div><dt>Estimated maturity value</dt><dd>{formatLoanCurrency(account.maturityAmount)}</dd></div>
          <div><dt>Nominee</dt><dd>{account.nomineeName} · {account.nomineeRelationship}</dd></div>
        </dl>
      </section>
      <p>Confirm the approved deposit terms and final maturity amount with official account records before issuance.</p>
      <div className="loan-account-document-signatures">
        <span>Account holder signature</span>
        <span>Authorized signatory</span>
        <span>Date</span>
      </div>
    </div>
  )
}

export default function RDAccountDocumentPreview({
  account,
  documentType,
  onClose,
}: {
  account: RDAccount
  documentType: RDAccountDocumentType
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
      <section className="loan-account-modal loan-account-document-modal rd-account-document-preview" role="dialog" aria-modal="true" aria-labelledby="rd-account-document-title">
        <header className="loan-account-document-controls">
          <div><span>RD ACCOUNT DOCUMENT</span><h2 id="rd-account-document-title">{title}</h2></div>
          <div>
            <button type="button" className="loan-account-modal-submit" onClick={() => window.print()}><Download size={15} /> Print / Save PDF</button>
            <button type="button" onClick={onClose} aria-label="Close document preview"><X size={18} /></button>
          </div>
        </header>
        <article className="loan-account-document-sheet">
          <div className="loan-account-document-watermark" aria-hidden="true">
            {Array.from({ length: 10 }, (_, index) => <span key={index}>AM DOOR TO DOOR MICRO FOUNDATION</span>)}
          </div>
          <div className="loan-account-document-letterhead">
            <img className="loan-account-document-logo" src="/assets/AM_DOOR_TO_DOOR_MICRO_FOUNDATION.png" alt="AM Door To Door Micro Foundation logo" />
            <div className="loan-account-document-company">
              <strong>AM DOOR TO DOOR</strong>
              <span>MICRO FOUNDATION</span>
              <p className="loan-account-document-company-address">{account.member.branch} · Term Deposits (RD)</p>
            </div>
            <div className="loan-account-document-reference">
              <span>RD ACCOUNT</span>
              <strong>{account.id}</strong>
            </div>
          </div>
          <div className="loan-account-document-heading">
            <div><span>RECURRING DEPOSIT · {account.status.toUpperCase()}</span><h1>{title}</h1></div>
            <p>Prepared {formatRDDate(getLocalDateInputValue())}</p>
          </div>
          <section className="loan-account-document-section">
            <h2>Member and account information</h2>
            <dl>
              <div><dt>Member name</dt><dd>{account.member.name}</dd></div>
              <div><dt>Member ID</dt><dd>{account.member.id}</dd></div>
              <div><dt>RD account</dt><dd>{account.id}</dd></div>
              <div><dt>Product</dt><dd>{account.productName}</dd></div>
              <div><dt>Status</dt><dd>{account.status}</dd></div>
              <div><dt>Start date</dt><dd>{formatRDDate(account.startDate)}</dd></div>
              <div><dt>Maturity date</dt><dd>{formatRDDate(account.maturityDate)}</dd></div>
            </dl>
          </section>
          {documentType === 'consolidated-schedule' && (
            <section className="loan-account-document-section"><h2>Instalment schedule</h2><ScheduleTable account={account} /></section>
          )}
          {documentType === 'separate-schedule' && (
            <section className="loan-account-document-section"><h2>Member instalment schedule</h2><ScheduleTable account={account} separate /></section>
          )}
          {documentType === 'account-certificate' && <AccountCertificate account={account} />}
          <footer>
            <strong>AM DOOR TO DOOR MICRO FOUNDATION</strong>
            <span>Confidential RD account information · Demo preview only</span>
          </footer>
        </article>
      </section>
    </div>,
    document.body,
  )
}
