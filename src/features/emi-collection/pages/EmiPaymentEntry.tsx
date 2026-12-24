import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CreditCard, Printer, Search, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import type {
  LoanAccount,
  LoanAccountSummary,
  RepaymentInput,
} from '../../loans/personal/services/personalLoanAccountService'
import { formatLoanCurrency } from '../../loans/personal/utils/loanFormatting'
import {
  createDemoAccountFromLedger,
  demoCollectionEmployees,
  demoEmiLoanAccounts,
} from '../data/demoEmiPaymentData'

const paymentMethods: RepaymentInput['paymentMethod'][] = ['Cash', 'UPI', 'Bank transfer', 'Cheque']
const accountPageSize = 10

type InstallmentPaymentAllocation = {
  transactionId: string | null
  installmentNumber: number
  amount: number
}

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
  const initialAccount = navigationState?.loanAccount
    ? createDemoAccountFromLedger(navigationState.loanAccount)
    : null
  const today = localToday()
  const [accounts, setAccounts] = useState<LoanAccount[]>(() => (
    initialAccount
      ? [initialAccount, ...demoEmiLoanAccounts.filter(item => item.accountNo !== initialAccount.accountNo)]
      : demoEmiLoanAccounts
  ))
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [accountPage, setAccountPage] = useState(1)
  const [selectedAccountNo, setSelectedAccountNo] = useState<string | null>(initialAccount?.accountNo ?? null)
  const [account, setAccount] = useState<LoanAccount | null>(initialAccount)
  const [installmentAllocations, setInstallmentAllocations] = useState<Record<string, InstallmentPaymentAllocation[]>>(() => (
    initialAccount ? { [initialAccount.accountNo]: createInitialAllocations(initialAccount) } : {}
  ))
  const [amount, setAmount] = useState('')
  const [paymentDate, setPaymentDate] = useState(today)
  const [collectorName, setCollectorName] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<RepaymentInput['paymentMethod']>('Cash')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const numericAmount = Number(amount)

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 250)
    return () => window.clearTimeout(timeout)
  }, [query])

  const matchingAccounts = useMemo(() => accounts.filter(item => (
    item.status === 'Active' && [
      item.accountNo,
      item.memberId,
      item.customerName,
      item.mobileNumber,
      item.branch,
      item.product,
    ].some(value => value.toLocaleLowerCase().includes(debouncedQuery))
  )), [accounts, debouncedQuery])
  const accountTotalPages = Math.max(1, Math.ceil(matchingAccounts.length / accountPageSize))
  const visibleAccounts = matchingAccounts.slice(
    (accountPage - 1) * accountPageSize,
    accountPage * accountPageSize,
  )
  const installmentPaymentRows = useMemo(() => {
    if (!account) return []
    const allocations = installmentAllocations[account.accountNo] ?? createInitialAllocations(account)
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
  }, [account, installmentAllocations])

  function chooseAccount(accountNo: string) {
    const selected = accounts.find(item => item.accountNo === accountNo)
    if (!selected) return
    setSelectedAccountNo(accountNo)
    setAccount(selected)
    setInstallmentAllocations(current => current[accountNo]
      ? current
      : { ...current, [accountNo]: createInitialAllocations(selected) })
    setAmount('')
    setPaymentDate(today)
    setCollectorName('')
    setReference('')
    setNotes('')
    setFormError(null)
    setSuccess(null)
  }

  function updateAccountSummary(value: LoanAccount) {
    setAccounts(current => current.map(item => item.accountNo === value.accountNo
      ? value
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
    if (!paymentDate || paymentDate > today) {
      setFormError('Choose a valid payment date that is not in the future.')
      return
    }
    if (!collectorName) {
      setFormError('Select the employee collecting this payment.')
      return
    }
    if (paymentMethod !== 'Cash' && !reference.trim()) {
      setFormError('Enter the transaction reference for this payment method.')
      return
    }
    setConfirming(true)
  }

  function confirmPayment() {
    if (!account || !collectorName || !paymentDate) return
    setFormError(null)
    let remainingAmount = numericAmount
    const transactionId = `${account.accountNo}-DEMO-${account.transactions.length + 1}`
    const newAllocations: InstallmentPaymentAllocation[] = []
    const schedule = account.schedule.map(installment => {
      if (remainingAmount <= 0 || installment.amount <= installment.paidAmount) return installment
      const allocation = Math.min(remainingAmount, installment.amount - installment.paidAmount)
      remainingAmount -= allocation
      newAllocations.push({
        transactionId,
        installmentNumber: installment.installmentNumber,
        amount: allocation,
      })
      const paidAmount = installment.paidAmount + allocation
      return {
        ...installment,
        paidAmount,
        status: paidAmount >= installment.amount ? 'Paid' as const : 'Partial' as const,
      }
    })
    const due = Math.max(0, account.due - numericAmount)
    const updatedAccount: LoanAccount = {
      ...account,
      schedule,
      payment: account.payment + numericAmount,
      due,
      status: due === 0 ? 'Closed' : 'Active',
      transactions: [{
        id: transactionId,
        date: paymentDate,
        amount: numericAmount,
        paymentMethod,
        reference: reference.trim() || null,
        receivedBy: collectorName,
      }, ...account.transactions],
    }
    setAccount(updatedAccount)
    setInstallmentAllocations(current => ({
      ...current,
      [account.accountNo]: [
        ...(current[account.accountNo] ?? createInitialAllocations(account)),
        ...newAllocations,
      ],
    }))
    updateAccountSummary(updatedAccount)
    setSuccess('Demo only — payment updated locally; nothing was sent to a server.')
    setConfirming(false)
    setAmount('')
    setReference('')
    setNotes('')
    setPaymentDate(today)
    setCollectorName('')
  }

  function returnToLoanList() {
    setSelectedAccountNo(null)
    setAccount(null)
    setQuery('')
    setDebouncedQuery('')
    setAccountPage(1)
    setAmount('')
    setPaymentDate(today)
    setCollectorName('')
    setReference('')
    setNotes('')
    setFormError(null)
    setSuccess(null)
    setConfirming(false)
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

  return (
    <div className="emi-payment-entry">
      {success && <div className="emi-payment-entry__success" role="status">{success}</div>}

      {!selectedAccountNo && <section className="emi-payment-entry__search-card" aria-labelledby="emi-payment-search-title">
        <div className="emi-payment-entry__section-heading">
          <div><span>DEMO LOAN LEDGER</span><h3 id="emi-payment-search-title">Active loan accounts</h3></div>
          <small>Search by account number, member name, or mobile</small>
        </div>
        <label className="emi-payment-entry__search">
          <Search size={18} />
          <input
            type="search"
            value={query}
            onChange={event => {
              setQuery(event.target.value)
              setAccountPage(1)
            }}
            placeholder="Search account number, member name, or mobile"
            aria-label="Search loan accounts"
            aria-controls="emi-payment-account-results"
          />
          {query && <button type="button" onClick={() => {
            setQuery('')
            setAccountPage(1)
          }} aria-label="Clear account search"><X size={16} /></button>}
        </label>
        <p className="emi-payment-entry__hint">
          Showing {matchingAccounts.length ? (accountPage - 1) * accountPageSize + 1 : 0}-
          {Math.min(accountPage * accountPageSize, matchingAccounts.length)} of {matchingAccounts.length} active demo loans.
        </p>
        <div className="emi-payment-entry__results" id="emi-payment-account-results" role="listbox" aria-label="Active loan accounts">
          {visibleAccounts.map(item => (
            <button
              type="button"
              role="option"
              aria-selected={selectedAccountNo === item.accountNo}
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
          {!visibleAccounts.length && <p className="emi-payment-entry__hint">No active demo loan accounts match your search.</p>}
        </div>
        {accountTotalPages > 1 && (
          <div className="emi-payment-entry__pagination" aria-label="Loan account list pages">
            <button type="button" disabled={accountPage <= 1} onClick={() => setAccountPage(page => page - 1)}>Previous</button>
            <span>Page {accountPage} of {accountTotalPages}</span>
            <button type="button" disabled={accountPage >= accountTotalPages} onClick={() => setAccountPage(page => page + 1)}>Next</button>
          </div>
        )}
        <p className="emi-payment-entry__hint">Select an account to view its summary and repayment schedule. All data is local demo data.</p>
      </section>}

      {selectedAccountNo && account && (
          <section className="emi-payment-entry__payment-card" aria-labelledby="emi-payment-form-title">
            <div className="emi-payment-entry__section-heading">
              <div>
                <span>STEP 2 · LOAN ACCOUNT {account.accountNo}</span>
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
                <div>
                  <span>RECORD A COLLECTION</span>
                  <h4 id="emi-payment-form-section-title">Enter custom payment</h4>
                </div>
              </div>
              {account.status !== 'Active' && <p className="emi-payment-entry__error" role="alert">This account is not active; the payment form is unavailable.</p>}
              <form onSubmit={requestConfirmation}>
                <div className="emi-payment-entry__form-grid">
                  <label className="emi-payment-entry__amount-field">
                    <span>Custom payment amount</span>
                    <div><span>₹</span><input type="number" min="0.01" max={account.due} step="0.01" value={amount} onChange={event => { setAmount(event.target.value); setFormError(null) }} required disabled={account.status !== 'Active'} /></div>
                    <small>Enter any amount up to {formatLoanCurrency(account.due)} outstanding.</small>
                  </label>
                  <label>
                    <span>Payment date</span>
                    <input type="date" value={paymentDate} max={today} onChange={event => { setPaymentDate(event.target.value); setFormError(null) }} required disabled={account.status !== 'Active'} />
                  </label>
                  <label>
                    <span>Collected by</span>
                    <select value={collectorName} onChange={event => { setCollectorName(event.target.value); setFormError(null) }} required disabled={account.status !== 'Active'}>
                      <option value="">Select employee</option>
                      {demoCollectionEmployees.map(employee => <option key={employee.id} value={employee.name}>{employee.name}</option>)}
                    </select>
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
                <p className="emi-payment-entry__api-note">Demo only — payment details are kept in this page and are not submitted.</p>
                {formError && <p className="emi-payment-entry__error" role="alert">{formError}</p>}
                <button className="emi-payment-entry__submit" type="submit" disabled={account.status !== 'Active' || !account.due}>
                  <CreditCard size={17} /> Review payment
                </button>
              </form>
            </section>
            <section className="emi-payment-entry__payment-history" aria-labelledby="emi-payment-history-title">
              <div className="emi-payment-entry__ledger-heading">
                <div>
                  <span>LOCAL DEMO RECORDS</span>
                  <h4 id="emi-payment-history-title">Payment history</h4>
                </div>
                <button className="emi-payment-entry__print-button" type="button" onClick={printPaymentHistory}>
                  <Printer size={16} /> Print ledger
                </button>
              </div>
              <div className="emi-payment-entry__print-area">
                <div className="emi-payment-entry__print-member">
                  <h3>Payment Ledger</h3>
                  <p><strong>Name :</strong> {account.customerName}</p>
                  <p><strong>Address :</strong> {account.branch || '—'}</p>
                  <p><strong>Loan account :</strong> {account.accountNo}</p>
                </div>
                <div className="emi-payment-entry__history-table-block">
                  <h5>Installment payment history</h5>
                  <div className="emi-payment-entry__table-scroll">
                    <table className="emi-payment-entry__ledger-table">
                      <thead>
                        <tr><th>SL</th><th>Due Date</th><th>Due Amt</th><th>Pay Date</th><th>Pay Amt</th></tr>
                      </thead>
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
                      <thead>
                        <tr><th>Payment date</th><th>Amount</th><th>Collected by</th><th>Payment mode</th><th>Reference</th></tr>
                      </thead>
                      <tbody>
                        {account.transactions.length ? account.transactions.map(transaction => (
                          <tr key={transaction.id}>
                            <td>{formatDate(transaction.date)}</td>
                            <td>{formatLoanCurrency(transaction.amount)}</td>
                            <td>{transaction.receivedBy}</td>
                            <td>{transaction.paymentMethod}</td>
                            <td>{transaction.reference || '—'}</td>
                          </tr>
                        )) : (
                          <tr><td colSpan={5}>No collections have been recorded for this account yet.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>
          </section>
      )}

      {confirming && account && (
        <div className="emi-payment-entry__backdrop" role="presentation">
          <section className="emi-payment-entry__dialog" role="alertdialog" aria-modal="true" aria-labelledby="emi-payment-confirm-title">
            <header><span>DEMO CONFIRMATION</span><h3 id="emi-payment-confirm-title">Review payment details</h3></header>
            <dl>
              <div><dt>Member</dt><dd>{account.customerName}</dd></div>
              <div><dt>Account</dt><dd>{account.accountNo}</dd></div>
              <div><dt>Product</dt><dd>{account.product || 'Personal loan'}</dd></div>
              <div><dt>Payment amount</dt><dd>{formatLoanCurrency(numericAmount)}</dd></div>
              <div><dt>Payment mode</dt><dd>{paymentMethod}</dd></div>
              <div><dt>Transaction reference</dt><dd>{reference.trim() || '—'}</dd></div>
              <div><dt>Current account outstanding</dt><dd>{formatLoanCurrency(account.due)}</dd></div>
              <div className="is-wide"><dt>Allocation</dt><dd>Payment is applied locally to the earliest unpaid installments.</dd></div>
              <div><dt>Payment date</dt><dd>{formatDate(paymentDate)}</dd></div>
              <div><dt>Collected by</dt><dd>{collectorName}</dd></div>
              <div className="is-wide"><dt>Receipt</dt><dd>This demo does not generate a receipt.</dd></div>
            </dl>
            <footer>
              <button type="button" onClick={() => setConfirming(false)}>Cancel</button>
              <button type="button" onClick={confirmPayment}>Record demo payment</button>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}
