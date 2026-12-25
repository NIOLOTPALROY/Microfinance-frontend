import { printSheet } from '@/printing/printSheet'
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Download, X } from 'lucide-react'
import type { LoanAccount, LoanAccountSummary, LoanAccountTransaction } from '../services/personalLoanAccountService'
import { formatLoanCurrency } from '../utils/loanFormatting'

export type LoanAccountDocumentType =
  | 'repayment-schedule'
  | 'sanction-letter'
  | 'standard-agreement'
  | 'account-summary'

const documentTitles: Record<LoanAccountDocumentType, string> = {
  'repayment-schedule': 'Repayment Schedule',
  'sanction-letter': 'Sanction Letter',
  'standard-agreement': 'Loan Agreement (Standard)',
  'account-summary': 'Account Summary',
}

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
})

function formatAccountDate(date: string) {
  const value = new Date(date)
  return Number.isNaN(value.getTime()) ? '—' : dateFormat.format(value)
}

function AccountInformation({ account }: { account: LoanAccountSummary }) {
  return (
    <section className="loan-account-document-section">
      <h2>Borrower and account</h2>
      <dl>
        <div><dt>Borrower name</dt><dd>{account.customerName}</dd></div>
        <div><dt>Loan account number</dt><dd>{account.accountNo}</dd></div>
        <div><dt>Account status</dt><dd>{account.status}</dd></div>
        <div><dt>Disbursement date</dt><dd>{formatAccountDate(account.loanDate)}</dd></div>
      </dl>
    </section>
  )
}

function FinancialInformation({ account }: { account: LoanAccountSummary }) {
  return (
    <section className="loan-account-document-section">
      <h2>Loan and repayment summary</h2>
      <dl>
        <div><dt>Principal amount</dt><dd>{formatLoanCurrency(account.amount)}</dd></div>
        <div><dt>Total interest</dt><dd>{formatLoanCurrency(account.interest)}</dd></div>
        <div><dt>Total payable</dt><dd>{formatLoanCurrency(account.payable)}</dd></div>
        <div><dt>Paid to date</dt><dd>{formatLoanCurrency(account.payment)}</dd></div>
        <div><dt>Outstanding balance</dt><dd>{formatLoanCurrency(account.due)}</dd></div>
      </dl>
    </section>
  )
}

function MissingScheduleNotice() {
  return (
    <div className="loan-account-document-info">
      The approved account does not contain a repayment schedule.
    </div>
  )
}

function RepaymentSchedule({ account }: { account: LoanAccount }) {
  if (!account.schedule.length) return <MissingScheduleNotice />

  return (
    <>
      <p className="loan-account-document-muted">
        {account.schedule.length} instalments · Amounts from the approved account schedule.
      </p>
      <table className="loan-account-document-table">
        <thead>
          <tr><th>Serial no.</th><th>Due date</th><th>Instalment amount</th><th>Paid</th><th>Status</th></tr>
        </thead>
        <tbody>
          {account.schedule.map(installment => (
            <tr key={installment.installmentNumber}>
              <td>{installment.installmentNumber}</td>
              <td>{formatAccountDate(installment.dueDate)}</td>
              <td>{formatLoanCurrency(installment.amount)}</td>
              <td>{formatLoanCurrency(installment.paidAmount)}</td>
              <td>{installment.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function SignatureLines() {
  return (
    <div className="loan-account-document-signatures">
      <span>Borrower signature</span>
      <span>Authorized signatory</span>
      <span>Date</span>
    </div>
  )
}

function AgreementSignatureLines() {
  return (
    <div className="loan-account-document-agreement-signatures">
      <span>Borrower name and signature</span>
      <span>Co-borrower / guarantor, if applicable</span>
      <span>For the Foundation</span>
      <span>Witness</span>
    </div>
  )
}

function TransactionHistory({ transactions }: { transactions: LoanAccountTransaction[] }) {
  if (!transactions.length) {
    return <p className="loan-account-document-muted">No individual repayment transactions are included in this account record.</p>
  }

  return (
    <table className="loan-account-document-table">
      <thead><tr><th>Date</th><th>Transaction ID</th><th>Amount</th><th>Method</th><th>Reference</th><th>Received by</th></tr></thead>
      <tbody>
        {transactions.map(transaction => (
          <tr key={transaction.id}>
            <td>{formatAccountDate(transaction.date)}</td>
            <td>{transaction.id}</td>
            <td>{formatLoanCurrency(transaction.amount)}</td>
            <td>{transaction.paymentMethod}</td>
            <td>{transaction.reference || '—'}</td>
            <td>{transaction.receivedBy}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function DocumentContents({
  account,
  transactions,
  documentType,
}: {
  account: LoanAccount
  transactions: LoanAccountTransaction[]
  documentType: LoanAccountDocumentType
}) {
  switch (documentType) {
    case 'repayment-schedule':
      return (
        <>
          <AccountInformation account={account} />
          <FinancialInformation account={account} />
          <section className="loan-account-document-section">
            <h2>Installment schedule</h2>
            <RepaymentSchedule account={account} />
          </section>
          <section className="loan-account-document-section">
            <h2>Repayment history</h2>
            <TransactionHistory transactions={transactions} />
          </section>
        </>
      )
    case 'sanction-letter':
      return (
        <div className="loan-account-sanction-letter">
          <div className="loan-account-sanction-recipient">
            <span>ISSUED TO</span>
            <strong>{account.customerName}</strong>
            <small>Personal Loan Account {account.accountNo}</small>
          </div>
          <p className="loan-account-sanction-subject">
            <span>SUBJECT</span>
            <strong>Personal Loan Sanction</strong>
          </p>
          <p>Dear {account.customerName},</p>
          <p>
            We are pleased to share the loan particulars recorded for your personal loan account.
            Please retain this letter with your account documents.
          </p>
          <section className="loan-account-document-section loan-account-document-sanction-particulars">
            <h2>Loan particulars</h2>
            <dl>
              <div><dt>Loan account number</dt><dd>{account.accountNo}</dd></div>
              <div><dt>Disbursement date</dt><dd>{formatAccountDate(account.loanDate)}</dd></div>
              <div><dt>Principal amount</dt><dd>{formatLoanCurrency(account.amount)}</dd></div>
              <div><dt>Total interest</dt><dd>{formatLoanCurrency(account.interest)}</dd></div>
              <div><dt>Total payable</dt><dd>{formatLoanCurrency(account.payable)}</dd></div>
              <div><dt>Current outstanding</dt><dd>{formatLoanCurrency(account.due)}</dd></div>
            </dl>
          </section>
          <p>
            Please refer to your approved sanction terms and repayment schedule for the applicable
            interest method, repayment frequency, instalment amounts and due dates.
          </p>
          <p>For assistance, please contact our office using the details shown in the letterhead.</p>
          <p className="loan-account-sanction-closing">Yours sincerely,<br /><strong>For AM Door To Door Micro Foundation</strong></p>
          <SignatureLines />
        </div>
      )
    case 'standard-agreement':
      return (
        <div className="loan-account-document-agreement">
          <section className="loan-account-document-agreement-parties">
            <div>
              <span>LENDER</span>
              <strong>AM Door To Door Micro Foundation</strong>
              <small>As identified in the letterhead above</small>
            </div>
            <div>
              <span>BORROWER</span>
              <strong>{account.customerName}</strong>
              <small>Address and verified identity: complete from member records</small>
            </div>
            <div>
              <span>LOAN ACCOUNT</span>
              <strong>{account.accountNo}</strong>
              <small>Agreement date: ____________________</small>
            </div>
          </section>

          <FinancialInformation account={account} />

          <section className="loan-account-document-section">
            <h2>Sanctioned terms to complete</h2>
            <dl className="loan-account-document-agreement-fields">
              <div><dt>Interest rate and calculation</dt><dd>As stated in the approved sanction</dd></div>
              <div><dt>Repayment frequency</dt><dd>As stated in the approved schedule</dd></div>
              <div><dt>Installment amount and due dates</dt><dd>Attach the approved repayment schedule</dd></div>
              <div><dt>Fees, charges and late-payment terms</dt><dd>Enter only terms disclosed and accepted in writing</dd></div>
              <div><dt>Guarantor / security, if applicable</dt><dd>Complete from verified approval records</dd></div>
            </dl>
          </section>

          <section className="loan-account-document-section loan-account-document-agreement-clauses">
            <h2>Agreement conditions</h2>
            <ol>
              <li><strong>Loan and repayment.</strong> The lender makes the approved facility available to the borrower. The borrower agrees to repay the amount actually disbursed, together with only the interest and charges recorded in the signed sanction and repayment schedule.</li>
              <li><strong>Payment records.</strong> Payments must be made through an authorized collection channel. The borrower should retain the receipt or transaction confirmation for each payment and request an updated account statement when needed.</li>
              <li><strong>Changes to terms.</strong> The repayment dates, interest method, fees and any security must be disclosed in the attached approved documents. No blank or unspecified term in this draft should be treated as agreed.</li>
              <li><strong>Missed payments and support.</strong> If a payment may be late, the borrower should contact the lender promptly. Any applicable consequence or resolution must follow the signed terms and applicable requirements; this template does not create an additional penalty.</li>
              <li><strong>Early repayment and closure.</strong> The borrower may request a written payoff amount and account closure statement. Any applicable process or charge must be confirmed in the approved terms before payment.</li>
              <li><strong>Borrower information.</strong> The borrower confirms that the particulars supplied for this loan are accurate and agrees to notify the lender of changes to contact or address details.</li>
              <li><strong>Acceptance.</strong> The parties should review the completed sanction, schedule and all disclosed charges together. This agreement becomes operative only after all required details are completed, explained to the borrower and signed by the parties.</li>
            </ol>
          </section>

          <p className="loan-account-document-agreement-note">
            Draft for completion against approved loan records. Confirm all terms with the borrower and obtain appropriate review before execution.
          </p>
          <AgreementSignatureLines />
        </div>
      )
    case 'account-summary':
      return (
        <>
          <AccountInformation account={account} />
          <FinancialInformation account={account} />
          <section className="loan-account-document-section">
            <h2>Repayment activity</h2>
            <TransactionHistory transactions={transactions} />
          </section>
        </>
      )
  }
}

export default function LoanAccountDocumentPreview({
  account,
  transactions,
  documentType,
  onClose,
}: {
  account: LoanAccount
  transactions: LoanAccountTransaction[]
  documentType: LoanAccountDocumentType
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
  const preparedDate = dateFormat.format(new Date())

  return createPortal(
    <div className="loan-account-modal-backdrop loan-account-document-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="loan-account-modal loan-account-document-modal" role="dialog" aria-modal="true" aria-labelledby="loan-account-document-title">
        <header className="loan-account-document-controls">
          <div><span>ACCOUNT DOCUMENT</span><h2 id="loan-account-document-title">{title}</h2></div>
          <div>
            <button type="button" className="loan-account-modal-submit" onClick={() => void printSheet({ title, reference: account.accountNo, content: '.loan-account-document-sheet' })}><Download size={15} /> Print / Save PDF</button>
            <button type="button" onClick={onClose} aria-label="Close document preview"><X size={18} /></button>
          </div>
        </header>
        <article className="loan-account-document-sheet">
          <div className="loan-account-document-watermark" aria-hidden="true">
            {Array.from({ length: 10 }, (_, index) => (
              <span key={index}>AM DOOR TO DOOR MICRO FOUNDATION</span>
            ))}
          </div>
          <div className="loan-account-document-letterhead">
            <img
              className="loan-account-document-logo"
              src="/assets/AM_DOOR_TO_DOOR_MICRO_FOUNDATION.webp"
              alt="AM Door To Door Micro Foundation logo"
            />
            <div className="loan-account-document-company">
              <strong>AM DOOR TO DOOR</strong>
              <span>MICRO FOUNDATION</span>
              <div className="loan-account-document-company-ids">
                <span><b>CIN</b> U88900WR2026NPL298461</span>
                <span><b>PAN</b> ABHCA3949D</span>
                <span><b>Registration No.</b> 298461</span>
              </div>
              <p className="loan-account-document-company-address">
                Village 32 Bigha, PO: Jamalpur, PS: Jamalpur, District: Purba Bardhaman, PIN 713408
                <br />
                Office: Surekanla-Memari Road
              </p>
              <span className="loan-account-document-company-phone">Phone: 8116191816</span>
            </div>
            <div className="loan-account-document-reference">
              <span>ACCOUNT DOCUMENT</span>
              <strong>{account.accountNo}</strong>
            </div>
          </div>
          <div className="loan-account-document-heading">
            <div>
              <span>LOAN RECORD · {account.status.toUpperCase()}</span>
              <h1>{title}</h1>
            </div>
            <p>Prepared {preparedDate}</p>
          </div>
          <DocumentContents account={account} transactions={transactions} documentType={documentType} />
          <footer>
            <strong>AM DOOR TO DOOR MICRO FOUNDATION</strong>
            <span>Confidential account information · Generated from the approved account record</span>
          </footer>
        </article>
      </section>
    </div>,
    document.body,
  )
}
