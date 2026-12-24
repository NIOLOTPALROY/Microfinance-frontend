import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { CreditCard, LoaderCircle, Printer, Search, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import type {
  LoanAccount,
  LoanAccountSummary,
  LoanAccountTransaction,
  RepaymentInput,
} from '../../loans/personal/services/personalLoanAccountService'
import personalLoanAccountService from '../../loans/personal/services/personalLoanAccountService'
import { formatLoanCurrency } from '../../loans/personal/utils/loanFormatting'
import { notifyError } from '../../../services/notifications'

const paymentMethods: RepaymentInput['paymentMethod'][] = ['Cash', 'UPI', 'Bank transfer', 'Cheque']
const accountPageSize = 10

type InstallmentPaymentAllocation = {
  transactionId: string | null
  installmentNumber: number
  amount: number
}

function formatDate(value: string) {
  if (!value) return '—'
  const dateValue = value.includes('T') ? value : `${value.slice(0, 10)}T00:00:00`
  const date = new Date(dateValue)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function createInitialAllocations(account: LoanAccount): InstallmentPaymentAllocation[] {
  const allocations: InstallmentPaymentAllocation[] = []
  const allocatedByInstallment = new Map<number, number>()
  const installments = [...account.schedule].sort((left, right) => left.dueDate.localeCompare(right.dueDate))

  for (const transaction of [...account.transactions].sort((left, right) => left.date.localeCompare(right.date))) {
    let remainingAmount = transaction.amount
    for (const installment of installments) {
      if (remainingAmount <= 0) break
      const allocatedAmount = allocatedByInstallment.get(installment.installmentNumber) ?? 0
      const capacity = Math.max(0, installment.paidAmount - allocatedAmount)
      const amount = Math.min(remainingAmount, capacity)
      if (!amount) continue
      allocations.push({ transactionId: transaction.id, installmentNumber: installment.installmentNumber, amount })
      allocatedByInstallment.set(installment.installmentNumber, allocatedAmount + amount)
      remainingAmount -= amount
    }
  }

  for (const installment of installments) {
    const allocatedAmount = allocatedByInstallment.get(installment.installmentNumber) ?? 0
    const unlinkedPaidAmount = Math.max(0, installment.paidAmount - allocatedAmount)
    if (unlinkedPaidAmount > 0) {
      allocations.push({
        transactionId: null,
        installmentNumber: installment.installmentNumber,
        amount: unlinkedPaidAmount,
      })
    }
  }

  return allocations
}

export default function EmiPaymentEntry() {
  const location = useLocation()
  const navigationState = location.state as { loanAccount?: LoanAccountSummary } | null
  const initialAccount = navigationState?.loanAccount ?? null
  const [accounts, setAccounts] = useState<LoanAccountSummary[]>([])
  const [accountTotal, setAccountTotal] = useState(0)
  const [accountsLoading, setAccountsLoading] = useState(!initialAccount)
  const [accountsError, setAccountsError] = useState('')
  const [listReloadKey, setListReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [accountPage, setAccountPage] = useState(1)
  const [selectedAccountNo, setSelectedAccountNo] = useState(initialAccount?.accountNo ?? null)
  const [account, setAccount] = useState<LoanAccount | null>(null)
  const [accountLoading, setAccountLoading] = useState(Boolean(initialAccount))
  const [accountLoadError, setAccountLoadError] = useState('')
  const [accountReloadKey, setAccountReloadKey] = useState(0)
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<RepaymentInput['paymentMethod']>('Cash')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [receipt, setReceipt] = useState<{
    account: LoanAccount
    transaction: LoanAccountTransaction | null
  } | null>(null)
  const latestQuery = useRef('')
  const accountListRequest = useRef<AbortController | null>(null)
  const numericAmount = Number(amount)
  const accountTotalPages = Math.max(1, Math.ceil(accountTotal / accountPageSize))

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextQuery = query.trim()
      if (nextQuery !== debouncedQuery) {
        setAccountsLoading(true)
        setAccountsError('')
        setDebouncedQuery(nextQuery)
      } else if (!accountListRequest.current) {
        setAccountsLoading(false)
      }
    }, 250)
    return () => window.clearTimeout(timeout)
  }, [debouncedQuery, query])

  useEffect(() => {
    if (selectedAccountNo) return
    const controller = new AbortController()
    accountListRequest.current = controller
    void personalLoanAccountService.listPage({
      status: 'Active',
      page: accountPage,
      limit: accountPageSize,
      ...(debouncedQuery ? { search: debouncedQuery } : {}),
    }, controller.signal)
      .then(result => {
        if (latestQuery.current !== debouncedQuery) return
        setAccounts(result.data)
        setAccountTotal(result.total)
        setAccountsError('')
      })
      .catch(error => {
        if (!controller.signal.aborted && latestQuery.current === debouncedQuery) {
          setAccountsError(error instanceof Error ? error.message : 'Could not load active loan accounts.')
        }
      })
      .finally(() => {
        if (accountListRequest.current === controller) accountListRequest.current = null
        if (!controller.signal.aborted && latestQuery.current === debouncedQuery) setAccountsLoading(false)
      })
    return () => {
      controller.abort()
      if (accountListRequest.current === controller) accountListRequest.current = null
    }
  }, [accountPage, debouncedQuery, listReloadKey, selectedAccountNo])

  useEffect(() => {
    if (!selectedAccountNo) return
    const controller = new AbortController()
    void personalLoanAccountService.get(selectedAccountNo, controller.signal)
      .then(result => {
        setAccount(result)
        setAccountLoadError('')
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setAccountLoadError(error instanceof Error ? error.message : 'Could not load this loan account.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setAccountLoading(false)
      })
    return () => controller.abort()
  }, [accountReloadKey, selectedAccountNo])

  const installmentPaymentRows = useMemo(() => {
    if (!account) return []
    const allocations = createInitialAllocations(account)
    const installments = [...account.schedule].sort((left, right) => left.dueDate.localeCompare(right.dueDate))

    return installments.flatMap(installment => {
      const payments = allocations.filter(item => item.installmentNumber === installment.installmentNumber)
      const rows = payments.length ? payments : [null]
      return rows.map((allocation, index) => ({
        key: `${installment.installmentNumber}-${allocation?.transactionId ?? 'unpaid'}-${index}`,
        installment,
        allocation,
        transaction: allocation?.transactionId
          ? account.transactions.find(item => item.id === allocation.transactionId) ?? null
          : null,
      }))
    })
  }, [account])

  function resetPaymentForm() {
    setAmount('')
    setPaymentMethod('Cash')
    setReference('')
    setNotes('')
    setFormError(null)
    setConfirming(false)
  }

  function chooseAccount(accountNo: string) {
    setSelectedAccountNo(accountNo)
    setAccount(null)
    setAccountLoading(true)
    setAccountLoadError('')
    setReceipt(null)
    resetPaymentForm()
  }

  function returnToLoanList() {
    setSelectedAccountNo(null)
    setAccount(null)
    setAccountLoading(false)
    setAccountLoadError('')
    setReceipt(null)
    setQuery('')
    setDebouncedQuery('')
    latestQuery.current = ''
    setAccountPage(1)
    setAccountsLoading(true)
    setAccountsError('')
    setListReloadKey(value => value + 1)
    resetPaymentForm()
  }

  function retryAccounts() {
    setAccountsLoading(true)
    setAccountsError('')
    setListReloadKey(value => value + 1)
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
    if (!account) return
    setSaving(true)
    setFormError(null)
    try {
      const updatedAccount = await personalLoanAccountService.recordRepayment(account.accountNo, {
        amount: numericAmount,
        paymentMethod,
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      })
      setAccount(updatedAccount)
      setReceipt({
        account: updatedAccount,
        transaction: updatedAccount.transactions[0] ?? null,
      })
      setConfirming(false)
      resetPaymentForm()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not record this repayment.'
      setFormError(message)
      notifyError(message)
    } finally {
      setSaving(false)
    }
  }

  function printPaymentHistory() {
    const printClass = 'emi-payment-printing'
    const cleanup = () => {
      document.body.classList.remove(printClass)
      window.removeEventListener('afterprint', cleanup)
    }
    document.body.classList.add(printClass)
    window.addEventListener('afterprint', cleanup, { once: true })
    window.print()
  }

  function printReceipt() {
    const printClass = 'emi-payment-receipt-printing'
    const cleanup = () => {
      document.body.classList.remove(printClass)
      window.removeEventListener('afterprint', cleanup)
    }
    document.body.classList.add(printClass)
    window.addEventListener('afterprint', cleanup, { once: true })
    window.print()
  }

  return (
    <div className="emi-payment-entry">
      {!selectedAccountNo && (
        <section className="emi-payment-entry__search-card" aria-labelledby="emi-payment-search-title">
          <div className="emi-payment-entry__section-heading">
            <div><span>LIVE LOAN LEDGER</span><h3 id="emi-payment-search-title">Active loan accounts</h3></div>
            <small>Search by account number, member name, or mobile</small>
          </div>
          <label className="emi-payment-entry__search">
            <Search size={18} />
            <input
              type="search"
              value={query}
              onChange={event => {
                const nextQuery = event.target.value
                latestQuery.current = nextQuery.trim()
                setQuery(nextQuery)
                setAccountPage(1)
                setAccountsLoading(true)
                setAccountsError('')
              }}
              placeholder="Search account number, member name, or mobile"
              aria-label="Search loan accounts"
              aria-controls="emi-payment-account-results"
            />
            {query && <button type="button" onClick={() => {
              latestQuery.current = ''
              setQuery('')
              setAccountPage(1)
              setAccountsLoading(true)
              setAccountsError('')
            }} aria-label="Clear account search"><X size={16} /></button>}
          </label>
          <p className="emi-payment-entry__hint" aria-live="polite">
            {accountsLoading
              ? 'Loading active loan accounts…'
              : `Showing ${accountTotal ? (accountPage - 1) * accountPageSize + 1 : 0}-${Math.min(accountPage * accountPageSize, accountTotal)} of ${accountTotal} active loan accounts.`}
          </p>
          {accountsError && <p className="emi-payment-entry__error" role="alert">{accountsError}<button type="button" onClick={retryAccounts}>Retry</button></p>}
          <div className="emi-payment-entry__results" id="emi-payment-account-results" role="listbox" aria-label="Active loan accounts">
            {accountsLoading && <p className="emi-payment-entry__loading" role="status"><LoaderCircle size={17} className="emi-workspace__spinner" />Loading loan accounts…</p>}
            {!accountsLoading && !accountsError && accounts.map(item => (
              <button
                type="button"
                role="option"
                aria-selected={false}
                key={item.accountNo}
                onClick={() => chooseAccount(item.accountNo)}
              >
                <span className="emi-payment-entry__result-primary">
                  <strong>Loan Account: {item.accountNo}</strong>
                  <small>{item.customerName} · {item.mobileNumber || 'No mobile listed'}</small>
                </span>
                <span><small>{item.product || 'Personal loan'}</small><small>{item.branch || 'Branch unavailable'}</small></span>
                <span className="emi-payment-entry__account-status is-active">{item.status}</span>
              </button>
            ))}
            {!accountsLoading && !accountsError && !accounts.length && (
              <p className="emi-payment-entry__hint">{query ? 'No active accounts match your search.' : 'No active loan accounts are available.'}</p>
            )}
          </div>
          {accountTotalPages > 1 && (
            <div className="emi-payment-entry__pagination" aria-label="Loan account list pages">
              <button type="button" disabled={accountPage <= 1 || accountsLoading} onClick={() => {
                setAccountsLoading(true)
                setAccountPage(page => page - 1)
              }}>Previous</button>
              <span>Page {accountPage} of {accountTotalPages}</span>
              <button type="button" disabled={accountPage >= accountTotalPages || accountsLoading} onClick={() => {
                setAccountsLoading(true)
                setAccountPage(page => page + 1)
              }}>Next</button>
            </div>
          )}
          <p className="emi-payment-entry__hint">Select an account to load its persisted summary, schedule, and repayment history.</p>
        </section>
      )}

      {selectedAccountNo && (
        <section className="emi-payment-entry__payment-card" aria-labelledby="emi-payment-form-title">
          {accountLoading && <p className="emi-payment-entry__loading" role="status"><LoaderCircle size={17} className="emi-workspace__spinner" />Loading loan account…</p>}
          {!accountLoading && accountLoadError && (
            <p className="emi-payment-entry__error" role="alert">
              {accountLoadError}
              <button type="button" onClick={() => {
                setAccountLoading(true)
                setAccountLoadError('')
                setAccountReloadKey(value => value + 1)
              }}>Retry</button>
              <button type="button" onClick={returnToLoanList}>Back to accounts</button>
            </p>
          )}
          {!accountLoading && account && (
            <>
              <div className="emi-payment-entry__section-heading">
                <div>
                  <span>LOAN ACCOUNT {account.accountNo}</span>
                  <h3 id="emi-payment-form-title">Enter payment</h3>
                  <p className="emi-payment-entry__selected-member">
                    {account.customerName} · Member {account.memberId} · {account.mobileNumber} · {account.product}
                  </p>
                </div>
                <div className="emi-payment-entry__account-actions">
                  <span className={`emi-payment-entry__account-status ${account.status === 'Active' ? 'is-active' : ''}`}>{account.status}</span>
                  <button className="emi-payment-entry__back-button" type="button" onClick={returnToLoanList}>All active loans</button>
                </div>
              </div>
              <section className="emi-payment-entry__payment-form-section" aria-labelledby="emi-payment-form-section-title">
                <div className="emi-payment-entry__ledger-heading">
                  <div><span>RECORD A COLLECTION</span><h4 id="emi-payment-form-section-title">Enter custom payment</h4></div>
                </div>
                {account.status !== 'Active' && <p className="emi-payment-entry__error" role="alert">This account is not active; the payment form is unavailable.</p>}
                <form onSubmit={requestConfirmation}>
                  <div className="emi-payment-entry__form-grid">
                    <label className="emi-payment-entry__amount-field">
                      <span>Custom payment amount</span>
                      <div><span>₹</span><input type="number" min="0.01" max={account.due} step="0.01" value={amount} onChange={event => { setAmount(event.target.value); setFormError(null) }} required disabled={account.status !== 'Active' || account.due <= 0} /></div>
                      <small>Enter any amount up to {formatLoanCurrency(account.due)} outstanding.</small>
                    </label>
                    <label>
                      <span>Payment mode</span>
                      <select value={paymentMethod} onChange={event => { setPaymentMethod(event.target.value as RepaymentInput['paymentMethod']); setFormError(null) }} disabled={account.status !== 'Active' || account.due <= 0}>
                        {paymentMethods.map(method => <option key={method}>{method}</option>)}
                      </select>
                    </label>
                    <label>
                      <span>Transaction reference {paymentMethod !== 'Cash' && <b>· required</b>}</span>
                      <input value={reference} onChange={event => { setReference(event.target.value); setFormError(null) }} maxLength={200} required={paymentMethod !== 'Cash'} disabled={account.status !== 'Active' || account.due <= 0} placeholder={paymentMethod === 'Cash' ? 'Optional' : 'Enter payment reference'} />
                    </label>
                    <label>
                      <span>Remarks <small>Optional</small></span>
                      <input value={notes} onChange={event => setNotes(event.target.value)} maxLength={2000} disabled={account.status !== 'Active' || account.due <= 0} placeholder="Add a note for the repayment record" />
                    </label>
                  </div>
                  <p className="emi-payment-entry__api-note">The server records the payment time and authenticated collector automatically.</p>
                  {formError && <p className="emi-payment-entry__error" role="alert">{formError}</p>}
                  <button className="emi-payment-entry__submit" type="submit" disabled={account.status !== 'Active' || account.due <= 0}>
                    <CreditCard size={17} /> Review payment
                  </button>
                </form>
              </section>
              <section className="emi-payment-entry__payment-history" aria-labelledby="emi-payment-history-title">
                <div className="emi-payment-entry__ledger-heading">
                  <div><span>PERSISTED RECORDS</span><h4 id="emi-payment-history-title">Payment history</h4></div>
                  <button className="emi-payment-entry__print-button" type="button" onClick={printPaymentHistory}>
                    <Printer size={16} /> Print ledger
                  </button>
                </div>
                <div className="emi-payment-entry__print-area">
                  <div className="emi-payment-entry__print-member">
                    <h3>Payment Ledger</h3>
                    <p><strong>Name:</strong> {account.customerName}</p>
                    <p><strong>Branch:</strong> {account.branch || '—'}</p>
                    <p><strong>Loan account:</strong> {account.accountNo}</p>
                  </div>
                  <div className="emi-payment-entry__history-table-block">
                    <h5>Installment payment history</h5>
                    <div className="emi-payment-entry__table-scroll">
                      <table className="emi-payment-entry__ledger-table">
                        <thead><tr><th>SL</th><th>Due Date</th><th>Due Amt</th><th>Pay Date</th><th>Pay Amt</th></tr></thead>
                        <tbody>
                          {installmentPaymentRows.map((row, index) => (
                            <tr key={row.key}>
                              <td>{index + 1}</td>
                              <td>{formatDate(row.installment.dueDate)}</td>
                              <td>{formatLoanCurrency(row.installment.amount)}</td>
                              <td>{row.transaction ? formatDate(row.transaction.date) : '—'}</td>
                              <td>{row.allocation ? formatLoanCurrency(row.allocation.amount) : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="emi-payment-entry__history-table-block">
                    <h5>Collection details</h5>
                    <div className="emi-payment-entry__table-scroll">
                      <table>
                        <thead><tr><th>Payment date</th><th>Amount</th><th>Collected by</th><th>Payment mode</th><th>Reference</th><th>Transaction ID</th><th>Receipt</th></tr></thead>
                        <tbody>
                          {account.transactions.length ? account.transactions.map(transaction => (
                            <tr key={transaction.id}>
                              <td>{formatDate(transaction.date)}</td>
                              <td>{formatLoanCurrency(transaction.amount)}</td>
                              <td>{transaction.receivedBy}</td>
                              <td>{transaction.paymentMethod}</td>
                              <td>{transaction.reference || '—'}</td>
                              <td>{transaction.id}</td>
                              <td><button className="emi-payment-entry__print-button" type="button" onClick={() => setReceipt({ account, transaction })} aria-label={`View receipt for transaction ${transaction.id}`}>View / print</button></td>
                            </tr>
                          )) : <tr><td colSpan={7}>No collections have been recorded for this account yet.</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}
        </section>
      )}

      {confirming && account && (
        <div className="emi-payment-entry__backdrop" role="presentation">
          <section className="emi-payment-entry__dialog" role="alertdialog" aria-modal="true" aria-labelledby="emi-payment-confirm-title">
            <header><span>CONFIRM REPAYMENT</span><h3 id="emi-payment-confirm-title">Review payment details</h3></header>
            <dl>
              <div><dt>Member</dt><dd>{account.customerName}</dd></div>
              <div><dt>Account</dt><dd>{account.accountNo}</dd></div>
              <div><dt>Product</dt><dd>{account.product || 'Personal loan'}</dd></div>
              <div><dt>Payment amount</dt><dd>{formatLoanCurrency(numericAmount)}</dd></div>
              <div><dt>Payment mode</dt><dd>{paymentMethod}</dd></div>
              <div><dt>Transaction reference</dt><dd>{reference.trim() || '—'}</dd></div>
              <div><dt>Current account outstanding</dt><dd>{formatLoanCurrency(account.due)}</dd></div>
              <div className="is-wide"><dt>Allocation</dt><dd>Payment is applied to the oldest outstanding installments first.</dd></div>
              <div className="is-wide"><dt>Audit</dt><dd>Payment time and collector are recorded by the server.</dd></div>
            </dl>
            {formError && <p className="emi-payment-entry__error" role="alert">{formError}</p>}
            <footer>
              <button type="button" onClick={() => setConfirming(false)} disabled={saving}>Cancel</button>
              <button type="button" onClick={() => void confirmPayment()} disabled={saving}>
                {saving ? 'Saving…' : 'Record payment'}
              </button>
            </footer>
          </section>
        </div>
      )}

      {receipt && (
        <div className="emi-payment-entry__backdrop" role="presentation">
          <section className="emi-payment-entry__dialog emi-payment-entry__receipt-dialog" role="dialog" aria-modal="true" aria-labelledby="emi-payment-receipt-title">
            <div className="emi-payment-entry__receipt-print">
              <header>
                <span>PERSONAL LOAN COLLECTION</span>
                <h3 id="emi-payment-receipt-title">Payment receipt</h3>
                <p>{receipt.transaction ? 'Payment recorded successfully' : 'Payment was saved; receipt details are unavailable.'}</p>
              </header>
              {receipt.transaction ? (
                <dl>
                  <div className="is-wide"><dt>Transaction / receipt ID</dt><dd>{receipt.transaction.id}</dd></div>
                  <div><dt>Payment date</dt><dd>{formatDate(receipt.transaction.date)}</dd></div>
                  <div><dt>Payment amount</dt><dd>{formatLoanCurrency(receipt.transaction.amount)}</dd></div>
                  <div><dt>Member</dt><dd>{receipt.account.customerName}</dd></div>
                  <div><dt>Member ID</dt><dd>{receipt.account.memberId}</dd></div>
                  <div><dt>Loan account</dt><dd>{receipt.account.accountNo}</dd></div>
                  <div><dt>Payment mode</dt><dd>{receipt.transaction.paymentMethod}</dd></div>
                  <div><dt>Reference</dt><dd>{receipt.transaction.reference || '—'}</dd></div>
                  <div><dt>Received by</dt><dd>{receipt.transaction.receivedBy}</dd></div>
                </dl>
              ) : (
                <p className="emi-payment-entry__error" role="alert">
                  The repayment is saved, but the server did not return its transaction details. Check the payment history before printing.
                </p>
              )}
            </div>
            <footer className="emi-payment-entry__receipt-actions">
              <button type="button" onClick={() => setReceipt(null)}>Close</button>
              <button type="button" onClick={printReceipt} disabled={!receipt.transaction}>
                <Printer size={16} /> Print receipt
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}
