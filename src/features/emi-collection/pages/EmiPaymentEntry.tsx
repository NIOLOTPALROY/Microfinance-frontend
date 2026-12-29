import { printSheet } from '@/printing/printSheet'
import { printRepaymentReceipt } from '../printRepaymentReceipt'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft, ArrowRight, Building2, Clock3, CreditCard, FileText, History, LoaderCircle, Phone, Printer, Search, X,
} from 'lucide-react'
import { useLocation } from 'react-router-dom'
import type {
  LoanAccount,
  LoanAccountSummary,
  LoanAccountTransaction,
  RepaymentInput,
} from '../../loans/personal/services/personalLoanAccountService'
import personalLoanAccountService from '../../loans/personal/services/personalLoanAccountService'
import { formatLoanCurrency } from '../../loans/personal/utils/loanFormatting'
import { useQuery } from '@tanstack/react-query'
import useAuth from '../../auth/hooks/useAuth'
import { notifyError, notifySuccess } from '../../../services/notifications'
import memberService from '../../members/services/memberService'

const paymentMethods: RepaymentInput['paymentMethod'][] = ['Cash', 'UPI', 'Bank transfer', 'Cheque']
const accountPageSize = 10

type InstallmentPaymentAllocation = {
  transactionId: string | null
  installmentNumber: number
  amount: number
}

function MemberAvatar({ name, photo }: { name: string; photo?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  return photo ? <img src={photo} alt="" /> : <span aria-hidden="true">{initials || '•'}</span>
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

function CollectorAssignment({ account, onSaved }: {
  account: LoanAccount
  onSaved: (id: string | null) => void
}) {
  const [choice, setChoice] = useState(account.collectorId ?? '')
  const [saving, setSaving] = useState(false)
  const { data, isError, refetch } = useQuery({
    queryKey: ['emi-collectors'],
    queryFn: ({ signal }) => personalLoanAccountService.listCollectors(signal),
    retry: false,
  })
  async function save() {
    setSaving(true)
    try {
      await personalLoanAccountService.assignCollector(account.accountNo, choice || null)
      onSaved(choice || null)
      notifySuccess(choice ? 'Mobile collector assigned.' : 'Mobile collector removed.')
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Could not save the collector.')
      void refetch()
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="emi-payment-entry__collector">
      <label htmlFor="emi-collector">Mobile collector</label>
      {isError ? <button type="button" className="emi-payment-entry__back-button" onClick={() => void refetch()}>Retry loading collectors</button> : <>
        <select id="emi-collector" value={choice} disabled={!data || saving} onChange={event => setChoice(event.target.value)}>
          <option value="">{data ? 'No additional collector' : 'Loading…'}</option>
          {data && choice && !data.some(agent => agent.id === choice) && <option value={choice} disabled>Collector unavailable</option>}
          {data?.map(agent => <option key={agent.id} value={agent.id}>{agent.name} · {agent.employeeNumber}</option>)}
        </select>
        {choice !== (account.collectorId ?? '') && (
          <button type="button" className="emi-payment-entry__back-button" disabled={saving} onClick={save}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        )}
      </>}
    </div>
  )
}

export default function EmiPaymentEntry() {
  const { hasRole } = useAuth()
  const location = useLocation()
  const navigationState = location.state as { loanAccount?: Pick<LoanAccountSummary, 'accountNo'> } | null
  const initialAccountNo = navigationState?.loanAccount?.accountNo ?? null
  const [accounts, setAccounts] = useState<LoanAccountSummary[]>([])
  const [accountTotal, setAccountTotal] = useState(0)
  const [accountsLoading, setAccountsLoading] = useState(!initialAccountNo)
  const [accountsError, setAccountsError] = useState('')
  const [listReloadKey, setListReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [accountPage, setAccountPage] = useState(1)
  const [selectedAccountNo, setSelectedAccountNo] = useState(initialAccountNo)
  const [account, setAccount] = useState<LoanAccount | null>(null)
  const [accountLoading, setAccountLoading] = useState(Boolean(initialAccountNo))
  const [accountLoadError, setAccountLoadError] = useState('')
  const [accountReloadKey, setAccountReloadKey] = useState(0)
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<RepaymentInput['paymentMethod']>('Cash')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [historyTab, setHistoryTab] = useState<'installments' | 'collections'>('installments')
  const [visibleInstallmentRows, setVisibleInstallmentRows] = useState(10)
  const [visibleTransactions, setVisibleTransactions] = useState(10)
  const [accountPhotos, setAccountPhotos] = useState<Record<string, string>>({})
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
        if (controller.signal.aborted) return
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

  // Direct navigation from a collection or ledger skips the active-loan list.
  const photoAccounts = useMemo(() => account && !accounts.length ? [account] : accounts, [account, accounts])

  useEffect(() => {
    if (!photoAccounts.length) {
      const clearPhotos = window.setTimeout(() => setAccountPhotos({}), 0)
      return () => window.clearTimeout(clearPhotos)
    }
    const controller = new AbortController()
    void (async () => {
      const entries = await Promise.all(photoAccounts.map(async accountSummary => {
        try {
          const member = await memberService.getMember(accountSummary.memberRecordId, controller.signal)
          if (!member.photographReference) return [accountSummary.accountNo, ''] as const
          const url = await memberService.getMemberFileUrl(accountSummary.memberRecordId, member.photographReference)
          return [accountSummary.accountNo, url] as const
        } catch {
          return [accountSummary.accountNo, ''] as const
        }
      }))
      if (!controller.signal.aborted) {
        setAccountPhotos(Object.fromEntries(entries.filter(([, url]) => Boolean(url))))
      }
    })()
    return () => controller.abort()
  }, [photoAccounts])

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
    setHistoryTab('installments')
    setVisibleInstallmentRows(10)
    setVisibleTransactions(10)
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
    if (!account) return
    void printSheet({
      title: 'Payment ledger ' + account.accountNo,
      reference: account.accountNo,
      content: '.emi-payment-entry__print-area',
    })
  }

  function printReceipt() {
    if (!receipt?.transaction) return
    const { account, transaction } = receipt
    void printRepaymentReceipt({
      ...transaction,
      accountNo: account.accountNo,
      memberId: account.memberId,
      customerName: account.customerName,
      branch: account.branch,
    })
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
          <div className="emi-payment-entry__results emi-payment-entry__account-table-wrap" id="emi-payment-account-results" aria-label="Active loan accounts">
            {accountsLoading && <p className="emi-payment-entry__loading" role="status"><LoaderCircle size={17} className="emi-workspace__spinner" />Loading loan accounts…</p>}
            {!accountsLoading && !accountsError && accounts.length > 0 && (
              <table className="emi-payment-entry__account-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Account No.</th>
                    <th>Mobile</th>
                    <th>Loan</th>
                    <th>Branch</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map(item => {
                    return (
                      <tr
                        key={item.accountNo}
                        tabIndex={0}
                        onClick={() => chooseAccount(item.accountNo)}
                        onKeyDown={event => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            chooseAccount(item.accountNo)
                          }
                        }}
                      >
                        <td>
                          <div className="emi-payment-entry__member-cell">
                            <MemberAvatar name={item.customerName} photo={accountPhotos[item.accountNo]} />
                            <strong>{item.customerName}</strong>
                          </div>
                        </td>
                        <td><strong>{item.accountNo}</strong></td>
                        <td>{item.mobileNumber || '—'}</td>
                        <td>{item.product || 'Personal loan'}</td>
                        <td>{item.branch || '—'}</td>
                        <td><span className="emi-payment-entry__account-status is-active">{item.status}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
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
          <p className="emi-payment-entry__hint">Select an account to view its balance, instalments and payment history.</p>
        </section>
      )}

      {selectedAccountNo && (
        <div className="emi-payment-entry__detail">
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
              <section className="emi-payment-entry__account-card" aria-label="Selected loan account">
                <div className="emi-payment-entry__account-actions">
                  <button className="emi-payment-entry__back-button" type="button" onClick={returnToLoanList}>
                    <ArrowLeft size={16} /> All active loans
                  </button>
                  <span className={`emi-payment-entry__account-status ${account.status === 'Active' ? 'is-active' : ''}`}>{account.status}</span>
                </div>
                <div className="emi-payment-entry__member-cell">
                  <MemberAvatar name={account.customerName} photo={accountPhotos[account.accountNo]} />
                  <div>
                    <h2>{account.customerName}</h2>
                    <span>Member ID · {account.memberId}</span>
                  </div>
                </div>
                <dl className="emi-payment-entry__details">
                  <div><dt><FileText size={15} />Loan account</dt><dd>{account.accountNo}</dd></div>
                  <div><dt><Phone size={15} />Mobile</dt><dd>{account.mobileNumber || '—'}</dd></div>
                  <div><dt><Building2 size={15} />Branch</dt><dd>{account.branch || '—'}</dd></div>
                  <div><dt>Loan officer</dt><dd>{account.officerName ?? 'No assigned employee'}</dd></div>
                </dl>
                {hasRole('admin') && account.status === 'Active' && (
                  <CollectorAssignment key={account.accountNo} account={account} onSaved={collectorId =>
                    setAccount(current => current?.accountNo === account.accountNo ? { ...current, collectorId } : current)
                  } />
                )}
                <div className="emi-payment-entry__balance">
                  Outstanding balance
                  <strong>{formatLoanCurrency(account.due)}</strong>
                  <progress aria-label="Loan repayment progress" value={account.payment} max={account.payable || 1} />
                  <span>{formatLoanCurrency(account.payment)} paid of {formatLoanCurrency(account.payable)}</span>
                </div>
              </section>
              <section className="emi-payment-entry__payment-card" aria-labelledby="emi-payment-form-title">
                <div className="emi-payment-entry__ledger-heading">
                  <h2 id="emi-payment-form-title"><CreditCard size={19} />Enter payment</h2>
                  <span>{account.product || 'Personal loan'}</span>
                </div>
                {account.status !== 'Active' && <p className="emi-payment-entry__error" role="alert">This account is not active; the payment form is unavailable.</p>}
                <form onSubmit={requestConfirmation}>
                  <div className="emi-payment-entry__form-grid">
                    <label className="emi-payment-entry__amount-field">
                      <span>Payment amount</span>
                      <div><span aria-hidden="true">₹</span><input type="number" placeholder="0.00" inputMode="decimal" min="0.01" max={account.due} step="0.01" value={amount} onChange={event => { setAmount(event.target.value); setFormError(null) }} required disabled={account.status !== 'Active' || account.due <= 0} /></div>
                      <small>Maximum payment {formatLoanCurrency(account.due)}</small>
                    </label>
                    <label>
                      <span>Payment mode</span>
                      <select value={paymentMethod} onChange={event => { setPaymentMethod(event.target.value as RepaymentInput['paymentMethod']); setFormError(null) }} disabled={account.status !== 'Active' || account.due <= 0}>
                        {paymentMethods.map(method => <option key={method}>{method}</option>)}
                      </select>
                    </label>
                    <label>
                      <span>Transaction reference {paymentMethod !== 'Cash' ? <b>Required</b> : <small>Optional</small>}</span>
                      <input value={reference} onChange={event => { setReference(event.target.value); setFormError(null) }} maxLength={200} required={paymentMethod !== 'Cash'} disabled={account.status !== 'Active' || account.due <= 0} placeholder="Enter reference number" />
                    </label>
                    <label>
                      <span>Remarks <small>Optional</small></span>
                      <input value={notes} onChange={event => setNotes(event.target.value)} maxLength={2000} disabled={account.status !== 'Active' || account.due <= 0} placeholder="Add a note" />
                    </label>
                  </div>
                  {formError && <p className="emi-payment-entry__error" role="alert">{formError}</p>}
                  <div className="emi-payment-entry__form-footer">
                    <p className="emi-payment-entry__api-note"><Clock3 size={16} />Payment time and collector are recorded automatically.</p>
                    <button className="emi-payment-entry__submit" type="submit" disabled={account.status !== 'Active' || account.due <= 0}>
                      Review payment <ArrowRight size={16} />
                    </button>
                  </div>
                </form>
              </section>
              <section className="emi-payment-entry__payment-history" aria-labelledby="emi-payment-history-title">
                <div className="emi-payment-entry__ledger-heading">
                  <h2 id="emi-payment-history-title"><History size={19} />Payment history</h2>
                  <div className="emi-payment-entry__history-tabs" role="tablist" aria-label="Payment history views">
                    <button type="button" role="tab" aria-selected={historyTab === 'installments'} onClick={() => setHistoryTab('installments')}>
                      Installments <span>{installmentPaymentRows.length}</span>
                    </button>
                    <button type="button" role="tab" aria-selected={historyTab === 'collections'} onClick={() => setHistoryTab('collections')}>
                      Collections <span>{account.transactions.length}</span>
                    </button>
                  </div>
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
                  {historyTab === 'installments' ? (
                    <div className="emi-payment-entry__history-table-block" role="tabpanel" aria-label="Installments">
                      <h5>Installment payment history · {Math.min(visibleInstallmentRows, installmentPaymentRows.length)} of {installmentPaymentRows.length} entries</h5>
                      <div className="emi-payment-entry__table-scroll">
                        <table className="emi-payment-entry__ledger-table">
                          <thead><tr><th scope="col">No.</th><th scope="col">Due date</th><th scope="col">Amount due</th><th scope="col">Payment date</th><th scope="col">Amount paid</th><th scope="col">EMI status</th></tr></thead>
                          <tbody>
                            {installmentPaymentRows.length ? installmentPaymentRows.slice(0, visibleInstallmentRows).map((row, index) => (
                              <tr key={row.key}>
                                <td>{index + 1}</td>
                                <td data-label="Due date">{formatDate(row.installment.dueDate)}</td>
                                <td data-label="Amount due">{formatLoanCurrency(row.installment.amount)}</td>
                                <td data-label="Payment date">{row.transaction ? formatDate(row.transaction.date) : '—'}</td>
                                <td data-label="Amount paid">{row.allocation ? formatLoanCurrency(row.allocation.amount) : '—'}</td>
                                <td><span className={`emi-payment-entry__status is-${row.installment.status.toLowerCase()}`}>{row.installment.status}</span></td>
                              </tr>
                            )) : <tr><td colSpan={6}>No installments are scheduled for this account.</td></tr>}
                          </tbody>
                        </table>
                      </div>
                      {visibleInstallmentRows < installmentPaymentRows.length && (
                        <button className="emi-payment-entry__load-more" type="button" onClick={() => setVisibleInstallmentRows(count => count + 10)}>
                          Load more ({installmentPaymentRows.length - visibleInstallmentRows} remaining)
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="emi-payment-entry__history-table-block" role="tabpanel" aria-label="Collections">
                      <h5>Collection details · {Math.min(visibleTransactions, account.transactions.length)} of {account.transactions.length} entries</h5>
                      <div className="emi-payment-entry__table-scroll">
                        <table className="emi-payment-entry__collections-table">
                          <thead><tr><th>Payment date</th><th>Amount</th><th>Collected by</th><th>Payment mode</th><th>Reference</th><th>Transaction ID</th><th>Receipt</th></tr></thead>
                          <tbody>
                            {account.transactions.length ? account.transactions.slice(0, visibleTransactions).map(transaction => (
                              <tr key={transaction.id}>
                                <td data-label="Payment date">{formatDate(transaction.date)}</td>
                                <td data-label="Amount">{formatLoanCurrency(transaction.amount)}</td>
                                <td data-label="Collected by">{transaction.receivedBy}</td>
                                <td data-label="Payment mode">{transaction.paymentMethod}</td>
                                <td data-label="Reference">{transaction.reference || '—'}</td>
                                <td data-label="Transaction ID">{transaction.id}</td>
                                <td><button className="emi-payment-entry__print-button" type="button" onClick={() => setReceipt({ account, transaction })} aria-label={`View receipt for transaction ${transaction.id}`}>View / print</button></td>
                              </tr>
                            )) : <tr><td colSpan={7}>No collections have been recorded for this account yet.</td></tr>}
                          </tbody>
                        </table>
                      </div>
                      {visibleTransactions < account.transactions.length && (
                        <button className="emi-payment-entry__load-more" type="button" onClick={() => setVisibleTransactions(count => count + 10)}>
                          Load more ({account.transactions.length - visibleTransactions} remaining)
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </div>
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
