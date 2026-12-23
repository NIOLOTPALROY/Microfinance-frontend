import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, CreditCard, Search, X } from 'lucide-react'
import personalLoanAccountService, {
  type LoanAccount,
  type LoanAccountSummary,
  type ManualUpiPaymentClaim,
  type RepaymentInput,
} from '../../loans/personal/services/personalLoanAccountService'
import { formatLoanCurrency } from '../../loans/personal/utils/loanFormatting'

const paymentMethods: RepaymentInput['paymentMethod'][] = ['Cash', 'UPI', 'Bank transfer', 'Cheque']

function formatDate(value: string) {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function localToday() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function installmentLabel(installment: LoanAccount['schedule'][number], today: string) {
  if (installment.status === 'Paid') return 'Paid'
  if (installment.dueDate < today) return 'Overdue'
  return installment.status === 'Partial' ? 'Partially paid' : 'Pending'
}

export default function EmiPaymentEntry() {
  const [accounts, setAccounts] = useState<LoanAccountSummary[]>([])
  const [accountsLoading, setAccountsLoading] = useState(true)
  const [accountsError, setAccountsError] = useState<string | null>(null)
  const [accountsRetry, setAccountsRetry] = useState(0)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedAccountNo, setSelectedAccountNo] = useState<string | null>(null)
  const [account, setAccount] = useState<LoanAccount | null>(null)
  const [accountLoading, setAccountLoading] = useState(false)
  const [accountError, setAccountError] = useState<string | null>(null)
  const [accountRetry, setAccountRetry] = useState(0)
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<RepaymentInput['paymentMethod']>('Cash')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [refreshError, setRefreshError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [upiClaims, setUpiClaims] = useState<ManualUpiPaymentClaim[]>([])
  const [upiClaimsLoading, setUpiClaimsLoading] = useState(true)
  const [upiClaimsError, setUpiClaimsError] = useState<string | null>(null)
  const [upiActionError, setUpiActionError] = useState<string | null>(null)
  const submissionInProgress = useRef(false)
  const today = localToday()
  const numericAmount = Number(amount)

  useEffect(() => {
    if (!debouncedQuery) {
      setAccounts([])
      setAccountsLoading(false)
      setAccountsError(null)
      return
    }
    const controller = new AbortController()
    setAccountsLoading(true)
    setAccountsError(null)
    personalLoanAccountService.listPage({ search: debouncedQuery, page: 1, limit: 25 }, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setAccounts(result.data)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setAccountsError(error instanceof Error ? error.message : 'Could not load loan accounts.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setAccountsLoading(false)
      })
    return () => controller.abort()
  }, [accountsRetry, debouncedQuery])

  useEffect(() => {
    const controller = new AbortController()
    setUpiClaimsLoading(true)
    setUpiClaimsError(null)
    personalLoanAccountService.listManualUpiClaims(controller.signal)
      .then(claims => {
        if (!controller.signal.aborted) setUpiClaims(claims)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setUpiClaimsError(error instanceof Error ? error.message : 'Could not load UPI payment claims.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setUpiClaimsLoading(false)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 250)
    return () => window.clearTimeout(timeout)
  }, [query])

  useEffect(() => {
    if (!selectedAccountNo) return
    const controller = new AbortController()
    personalLoanAccountService.get(selectedAccountNo, controller.signal)
      .then(value => {
        if (!controller.signal.aborted) setAccount(value)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setAccountError(error instanceof Error ? error.message : 'Could not load this loan account.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setAccountLoading(false)
      })
    return () => controller.abort()
  }, [selectedAccountNo, accountRetry])

  const matchingAccounts = accounts

  const nextInstallment = useMemo(() => {
    if (!account) return null
    return [...account.schedule]
      .filter(item => item.status !== 'Paid' && item.amount > item.paidAmount)
      .sort((left, right) => left.dueDate.localeCompare(right.dueDate))[0] ?? null
  }, [account])

  const recentInstallments = useMemo(() => (
    account ? [
      ...[...account.schedule]
        .filter(item => item.dueDate <= today)
        .sort((left, right) => right.dueDate.localeCompare(left.dueDate))
        .slice(0, 5),
      ...[...account.schedule]
        .filter(item => item.dueDate > today)
        .sort((left, right) => left.dueDate.localeCompare(right.dueDate))
        .slice(0, 3),
    ].sort((left, right) => left.dueDate.localeCompare(right.dueDate)) : []
  ), [account, today])

  const latestPaymentDate = useMemo(() => {
    if (!account?.transactions.length) return '—'
    return formatDate(account.transactions.reduce((latest, transaction) => (
      transaction.date > latest ? transaction.date : latest
    ), account.transactions[0].date))
  }, [account])

  function chooseAccount(accountNo: string) {
    setSelectedAccountNo(accountNo)
    setAccountRetry(value => value + 1)
    setAccount(null)
    setAccountError(null)
    setAccountLoading(true)
    setAmount('')
    setReference('')
    setNotes('')
    setFormError(null)
    setRefreshError(null)
    setSuccess(null)
  }

  function setQuickAmount(value: number) {
    setAmount(value > 0 ? value.toFixed(2) : '')
    setFormError(null)
  }

  function updateAccountSummary(value: LoanAccount) {
    setAccounts(current => current.map(item => item.accountNo === value.accountNo
      ? { ...item, payment: value.payment, due: value.due, status: value.status }
      : item))
  }

  function requestConfirmation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    if (!account || account.status !== 'Active') {
      setFormError('Choose an active loan account before recording a payment.')
      return
    }
    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      Math.round(numericAmount * 100) > Math.round(account.due * 100)
    ) {
      setFormError(`Enter an amount above zero and no more than ${formatLoanCurrency(account.due)} outstanding.`)
      return
    }
    if (paymentMethod !== 'Cash' && !reference.trim()) {
      setFormError('Enter the transaction reference for this payment method.')
      return
    }
    setConfirming(true)
  }

  async function confirmPayment() {
    if (!account || submissionInProgress.current) return
    submissionInProgress.current = true
    setSubmitting(true)
    setFormError(null)
    setRefreshError(null)
    try {
      const savedAccount = await personalLoanAccountService.recordRepayment(account.accountNo, {
        amount: numericAmount,
        paymentMethod,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      })
      setAccount(savedAccount)
      updateAccountSummary(savedAccount)
      setSuccess('Payment recorded successfully. The repayment service confirmed the transaction.')
      setConfirming(false)
      setAmount('')
      setReference('')
      setNotes('')

      try {
        const refreshedAccount = await personalLoanAccountService.get(savedAccount.accountNo)
        setAccount(refreshedAccount)
        updateAccountSummary(refreshedAccount)
      } catch (error) {
        setRefreshError(error instanceof Error
          ? `Payment was recorded, but the account refresh failed: ${error.message}`
          : 'Payment was recorded, but the account refresh failed.')
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not record this payment.')
    } finally {
      submissionInProgress.current = false
      setSubmitting(false)
    }
  }

  async function reloadUpiClaims() {
    setUpiClaimsLoading(true)
    setUpiClaimsError(null)
    setUpiActionError(null)
    try {
      setUpiClaims(await personalLoanAccountService.listManualUpiClaims())
    } catch (error) {
      setUpiClaimsError(error instanceof Error ? error.message : 'Could not load UPI payment claims.')
    } finally {
      setUpiClaimsLoading(false)
    }
  }

  async function verifyUpiClaim(claimId: string) {
    setUpiActionError(null)
    try {
      await personalLoanAccountService.verifyManualUpiClaim(claimId)
      await reloadUpiClaims()
    } catch (error) {
      setUpiActionError(error instanceof Error ? error.message : 'Could not verify UPI payment.')
    }
  }

  async function rejectUpiClaim(claimId: string) {
    const reason = window.prompt('Reason for rejecting this UTR payment')
    if (!reason?.trim()) return
    setUpiActionError(null)
    try {
      await personalLoanAccountService.rejectManualUpiClaim(claimId, reason.trim())
      await reloadUpiClaims()
    } catch (error) {
      setUpiActionError(error instanceof Error ? error.message : 'Could not reject UPI payment.')
    }
  }

  return (
    <div className="emi-payment-entry">
      {accountsError && (
        <div className="emi-payment-entry__error" role="alert">
          <AlertCircle size={16} /><span>Could not load accounts: {accountsError}</span>
          <button type="button" onClick={() => {
            setAccountsError(null)
            setAccountsLoading(true)
            setAccountsRetry(value => value + 1)
          }}>Retry</button>
        </div>
      )}
      {success && <div className="emi-payment-entry__success" role="status"><CheckCircle2 size={17} />{success}</div>}
      {refreshError && <div className="emi-payment-entry__error" role="alert"><AlertCircle size={16} />{refreshError}</div>}

      <section className="emi-payment-entry__search-card" aria-labelledby="upi-verification-title">
        <div className="emi-payment-entry__section-heading">
          <div><span>UPI</span><h3 id="upi-verification-title">Pending member payment claims</h3></div>
          <button type="button" onClick={() => void reloadUpiClaims()} disabled={upiClaimsLoading}>Refresh</button>
        </div>
        {upiClaimsLoading && <p className="emi-payment-entry__hint" role="status">Loading UPI payment claims…</p>}
        {upiClaimsError && <div className="emi-payment-entry__error" role="alert"><AlertCircle size={16} />{upiClaimsError}</div>}
        {upiActionError && <div className="emi-payment-entry__error" role="alert"><AlertCircle size={16} />{upiActionError}</div>}
        {!upiClaimsLoading && !upiClaims.length && <p className="emi-payment-entry__hint">No pending UPI payment claims.</p>}
        {!upiClaimsLoading && upiClaims.map(claim => (
          <div className="emi-payment-entry__result-primary" key={claim.id} style={{ display: 'grid', gap: 6, padding: '12px 0', borderTop: '1px solid #e5e7eb' }}>
            <strong>{claim.memberName || claim.memberNumber} · {formatLoanCurrency(claim.amount)}</strong>
            <small>{claim.accountNumber} · UTR: {claim.utr}</small>
            {claim.selectedInstallmentNumber !== null && <small>Selected installment: #{claim.selectedInstallmentNumber}</small>}
            {claim.payerUpiId && <small>Payer UPI: {claim.payerUpiId}</small>}
            {claim.memberNote && <small>Member note: {claim.memberNote}</small>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => void verifyUpiClaim(claim.id)}>Verify payment</button>
              <button type="button" onClick={() => void rejectUpiClaim(claim.id)}>Reject</button>
            </div>
          </div>
        ))}
      </section>

      <section className="emi-payment-entry__search-card" aria-labelledby="emi-payment-search-title">
        <div className="emi-payment-entry__section-heading">
          <div><span>STEP 1</span><h3 id="emi-payment-search-title">Find a loan account</h3></div>
          <small>Search by account number, member name, or mobile</small>
        </div>
        <label className="emi-payment-entry__search">
          <Search size={18} />
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search account number, member name, or mobile"
            aria-label="Search loan accounts"
            aria-controls="emi-payment-account-results"
          />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear account search"><X size={16} /></button>}
        </label>
        {accountsLoading && <p className="emi-payment-entry__hint" role="status">Loading accounts from the server…</p>}
        {!accountsLoading && debouncedQuery && (
          <div className="emi-payment-entry__results" id="emi-payment-account-results" role="listbox" aria-label="Matching loan accounts">
            {matchingAccounts.map(item => (
              <button
                type="button"
                role="option"
                aria-selected={selectedAccountNo === item.accountNo}
                key={item.accountNo}
                onClick={() => chooseAccount(item.accountNo)}
              >
                <span className="emi-payment-entry__result-primary">
                  <strong>{item.customerName}</strong>
                  <small>{item.accountNo} · {item.mobileNumber || 'No mobile listed'}</small>
                </span>
                <span><small>{item.product || 'Personal loan'}</small><small>{item.branch || 'Branch unavailable'}</small></span>
                <span className={`emi-payment-entry__account-status ${item.status === 'Active' ? 'is-active' : ''}`}>{item.status}</span>
              </button>
            ))}
            {!matchingAccounts.length && <p className="emi-payment-entry__hint">No matching server-loaded accounts.</p>}
          </div>
        )}
        {!query && !accountsLoading && <p className="emi-payment-entry__hint">Enter a search term to choose the exact account. A member with multiple accounts must select the correct one.</p>}
      </section>

      {selectedAccountNo && (
        accountLoading ? (
          <div className="emi-payment-entry__loading" role="status">Loading loan account details…</div>
        ) : accountError ? (
          <div className="emi-payment-entry__error" role="alert">
            <AlertCircle size={16} /><span>{accountError}</span>
            <button type="button" onClick={() => {
              setAccountError(null)
              setAccountLoading(true)
              setAccountRetry(value => value + 1)
            }}>Retry</button>
          </div>
        ) : account ? (
          <>
            <section className="emi-payment-entry__account-card" aria-labelledby="emi-payment-account-title">
              <div className="emi-payment-entry__section-heading">
                <div><span>SELECTED ACCOUNT</span><h3 id="emi-payment-account-title">Loan summary</h3></div>
                <span className={`emi-payment-entry__account-status ${account.status === 'Active' ? 'is-active' : ''}`}>{account.status}</span>
              </div>
              <div className="emi-payment-entry__summary-grid">
                <article><span>Member</span><strong>{account.customerName}</strong></article>
                <article><span>Member ID</span><strong>{account.memberId}</strong></article>
                <article><span>Account number</span><strong>{account.accountNo}</strong></article>
                <article><span>Mobile</span><strong>{account.mobileNumber || '—'}</strong></article>
                <article><span>Branch</span><strong>{account.branch || '—'}</strong></article>
                <article><span>Product</span><strong>{account.product || 'Personal loan'}</strong></article>
                <article><span>Loan amount</span><strong>{formatLoanCurrency(account.amount)}</strong></article>
                <article><span>Total payable</span><strong>{formatLoanCurrency(account.payable)}</strong></article>
                <article><span>Paid to date</span><strong>{formatLoanCurrency(account.payment)}</strong></article>
                <article><span>Outstanding balance</span><strong>{formatLoanCurrency(account.due)}</strong></article>
                <article><span>Disbursement date</span><strong>{formatDate(account.loanDate)}</strong></article>
                <article><span>Last payment date</span><strong>{latestPaymentDate}</strong></article>
                {account.purpose && <article className="is-wide"><span>Purpose</span><strong>{account.purpose}</strong></article>}
              </div>
              <p className="emi-payment-entry__hint">Only fields returned by the existing account API are shown. Interest terms, installment frequency, and loan start/end dates are not exposed by its current response.</p>
            </section>

            <section className="emi-payment-entry__payment-card" aria-labelledby="emi-payment-form-title">
              <div className="emi-payment-entry__section-heading">
                <div><span>STEP 2</span><h3 id="emi-payment-form-title">Enter payment</h3></div>
                <small>Final validation and allocation remain server-side.</small>
              </div>
              {account.status !== 'Active' && <p className="emi-payment-entry__error" role="alert">This account is not active; the payment form is unavailable.</p>}
              <form onSubmit={requestConfirmation}>
                <div className="emi-payment-entry__quick-amounts" aria-label="Amount shortcuts">
                  <button type="button" disabled={!nextInstallment || account.status !== 'Active'} onClick={() => setQuickAmount(nextInstallment ? Math.max(0, nextInstallment.amount - nextInstallment.paidAmount) : 0)}>
                    Full next instalment
                    <strong>{nextInstallment ? formatLoanCurrency(Math.max(0, nextInstallment.amount - nextInstallment.paidAmount)) : 'Unavailable'}</strong>
                  </button>
                  <button type="button" disabled={!nextInstallment || account.status !== 'Active'} onClick={() => setQuickAmount(nextInstallment ? Math.max(0, nextInstallment.amount - nextInstallment.paidAmount) / 2 : 0)}>
                    Half instalment
                    <strong>{nextInstallment ? formatLoanCurrency(Math.max(0, nextInstallment.amount - nextInstallment.paidAmount) / 2) : 'Unavailable'}</strong>
                  </button>
                  <button type="button" disabled={account.status !== 'Active'} onClick={() => setQuickAmount(0)}>
                    Custom amount
                    <strong>Enter below</strong>
                  </button>
                </div>
                <div className="emi-payment-entry__form-grid">
                  <label className="emi-payment-entry__amount-field">
                    <span>Payment amount</span>
                    <div><span>₹</span><input type="number" min="0.01" max={account.due} step="0.01" value={amount} onChange={event => { setAmount(event.target.value); setFormError(null) }} required disabled={account.status !== 'Active'} /></div>
                    <small>Maximum currently supported: {formatLoanCurrency(account.due)} outstanding.</small>
                  </label>
                  <label>
                    <span>Payment mode</span>
                    <select value={paymentMethod} onChange={event => setPaymentMethod(event.target.value as RepaymentInput['paymentMethod'])} disabled={account.status !== 'Active'}>
                      {paymentMethods.map(method => <option key={method}>{method}</option>)}
                    </select>
                  </label>
                  <label>
                    <span>Transaction reference {paymentMethod !== 'Cash' && <b>· required</b>}</span>
                    <input value={reference} onChange={event => setReference(event.target.value)} maxLength={200} required={paymentMethod !== 'Cash'} disabled={account.status !== 'Active'} placeholder={paymentMethod === 'Cash' ? 'Optional' : 'Enter payment reference'} />
                  </label>
                  <label>
                    <span>Remarks <small>Optional</small></span>
                    <input value={notes} onChange={event => setNotes(event.target.value)} maxLength={2000} disabled={account.status !== 'Active'} placeholder="Add a note for the repayment record" />
                  </label>
                </div>
                <p className="emi-payment-entry__api-note">Payment date is assigned by the server. The current API supports Cash, UPI, Bank transfer, and Cheque, and does not accept a client-supplied payment date.</p>
                {formError && <p className="emi-payment-entry__error" role="alert">{formError}</p>}
                <button className="emi-payment-entry__submit" type="submit" disabled={account.status !== 'Active' || !account.due}>
                  <CreditCard size={17} /> Review payment
                </button>
              </form>
            </section>

            <section className="emi-payment-entry__history-card" aria-labelledby="emi-payment-history-title">
              <div className="emi-payment-entry__section-heading">
                <div><span>ACCOUNT SCHEDULE</span><h3 id="emi-payment-history-title">Recent instalments</h3></div>
                <small>{account.schedule.length} instalments returned</small>
              </div>
              {recentInstallments.length ? (
                <div className="emi-payment-entry__table-scroll">
                  <table>
                    <thead><tr><th>Installment</th><th>Due date</th><th>EMI amount</th><th>Previously paid</th><th>Outstanding</th><th>Status</th></tr></thead>
                    <tbody>{recentInstallments.map(installment => {
                      const outstanding = Math.max(0, installment.amount - installment.paidAmount)
                      const label = installmentLabel(installment, today)
                      return <tr key={`${installment.installmentNumber}-${installment.dueDate}`}>
                        <td>#{installment.installmentNumber}</td>
                        <td>{formatDate(installment.dueDate)}</td>
                        <td>{formatLoanCurrency(installment.amount)}</td>
                        <td>{formatLoanCurrency(installment.paidAmount)}</td>
                        <td>{formatLoanCurrency(outstanding)}</td>
                        <td><span className={`emi-payment-entry__installment-status ${label === 'Paid' ? 'is-paid' : label === 'Overdue' ? 'is-overdue' : ''}`}>{label}</span></td>
                      </tr>
                    })}</tbody>
                  </table>
                </div>
              ) : <p className="emi-payment-entry__hint">No installment schedule was returned for this account.</p>}
              <p className="emi-payment-entry__hint">The current API does not expose a payment receipt or a separate full-history route here.</p>
            </section>
          </>
        ) : null
      )}

      {confirming && account && (
        <div className="emi-payment-entry__backdrop" role="presentation">
          <section className="emi-payment-entry__dialog" role="alertdialog" aria-modal="true" aria-labelledby="emi-payment-confirm-title">
            <header><span>CONFIRM REPAYMENT</span><h3 id="emi-payment-confirm-title">Review before submitting</h3></header>
            <dl>
              <div><dt>Member</dt><dd>{account.customerName}</dd></div>
              <div><dt>Account</dt><dd>{account.accountNo}</dd></div>
              <div><dt>Product</dt><dd>{account.product || 'Personal loan'}</dd></div>
              <div><dt>Payment amount</dt><dd>{formatLoanCurrency(numericAmount)}</dd></div>
              <div><dt>Payment mode</dt><dd>{paymentMethod}</dd></div>
              <div><dt>Transaction reference</dt><dd>{reference.trim() || '—'}</dd></div>
              <div><dt>Current account outstanding</dt><dd>{formatLoanCurrency(account.due)}</dd></div>
              <div className="is-wide"><dt>Allocation</dt><dd>Determined and validated by the server; no allocation preview is available.</dd></div>
              <div className="is-wide"><dt>Payment date / receipt</dt><dd>Server-assigned date; receipt generation is not exposed by the current API.</dd></div>
            </dl>
            <footer>
              <button type="button" onClick={() => setConfirming(false)} disabled={submitting}>Cancel</button>
              <button type="button" onClick={() => void confirmPayment()} disabled={submitting}>
                {submitting ? 'Submitting…' : 'Confirm payment'}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}
