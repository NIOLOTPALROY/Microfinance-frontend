import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { AlertCircle, ArrowRight, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Download, HandCoins, LoaderCircle, Printer, Search, Wallet } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import personalLoanAccountService, {
  type CollectionInstallmentPage,
  type LoanAccount,
  type RepaymentFilters,
  type RepaymentInput,
  type RepaymentLedgerItem,
  type RepaymentLedgerPage,
} from '../../loans/personal/services/personalLoanAccountService'
import { exportLoanCsv, formatLoanCurrency } from '../../loans/personal/utils/loanFormatting'
import EmiPaymentEntry from './EmiPaymentEntry'
import { notifyError, notifySuccess } from '../../../services/notifications'

type View = 'dashboard' | 'collection' | 'history' | 'entry'
type CollectionStatus = 'all' | 'unpaid' | 'overdue' | 'paid'
type Result = {
  key: string
  collections?: CollectionInstallmentPage
  repayments?: RepaymentLedgerPage
  overdue?: CollectionInstallmentPage
}

const pageSize = 50
const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})
const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
})

function localDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

function formatDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

function statusLabel(status: CollectionStatus) {
  return {
    all: 'All instalments',
    unpaid: 'Outstanding',
    overdue: 'Overdue',
    paid: 'Paid',
  }[status]
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character)
}

function printRepaymentReceipt(payment: RepaymentLedgerItem) {
  const printWindow = window.open('', '_blank', 'popup,width=800,height=700')
  if (!printWindow) {
    notifyError('Allow pop-ups for this site to print payment receipts.')
    return
  }

  const paymentDate = new Date(payment.date)
  const dateLabel = Number.isNaN(paymentDate.getTime())
    ? payment.date
    : dateTimeFormatter.format(paymentDate)
  const details: Array<[string, string]> = [
    ['Receipt / transaction ID', payment.id],
    ['Payment date', dateLabel],
    ['Member', payment.customerName],
    ['Member ID', payment.memberId],
    ['Loan account', payment.accountNo],
    ['Branch', payment.branch],
    ['Amount received', formatLoanCurrency(payment.amount)],
    ['Payment method', payment.paymentMethod],
    ['Reference', payment.reference || '—'],
    ['Received by', payment.receivedBy],
  ]
  const detailRows = details.map(([label, value]) => (
    `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`
  )).join('')

  printWindow.opener = null
  printWindow.onafterprint = () => printWindow.close()
  printWindow.document.open()
  printWindow.document.write(`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Payment receipt ${escapeHtml(payment.id)}</title>
        <style>
          @page { margin: 14mm; }
          * { box-sizing: border-box; }
          body { margin: 0; padding: 24px; color: #17385f; font: 14px/1.5 Arial, sans-serif; }
          main { width: min(100%, 720px); margin: 0 auto; padding: 28px; border: 1px solid #d6e2ef; border-radius: 12px; }
          header { padding-bottom: 18px; border-bottom: 2px solid #118f84; }
          header span { color: #118f84; font-size: 11px; font-weight: 700; letter-spacing: .12em; }
          h1 { margin: 6px 0; font-size: 25px; }
          header p { margin: 0; color: #647d98; }
          dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 20px 0 0; }
          dl > div { min-width: 0; padding: 11px; border: 1px solid #dce7f3; border-radius: 8px; }
          dl > div:first-child { grid-column: 1 / -1; }
          dt { margin-bottom: 4px; color: #647d98; font-size: 11px; }
          dd { overflow-wrap: anywhere; margin: 0; font-weight: 700; }
          @media print {
            body { padding: 0; }
            main { width: 100%; padding: 0; border: 0; }
          }
          @media (max-width: 520px) {
            body { padding: 12px; }
            main { padding: 18px; }
            dl { grid-template-columns: 1fr; }
            dl > div:first-child { grid-column: auto; }
          }
        </style>
      </head>
      <body>
        <main>
          <header>
            <span>PERSONAL LOAN COLLECTION</span>
            <h1>Payment receipt</h1>
            <p>Payment recorded successfully</p>
          </header>
          <dl>${detailRows}</dl>
        </main>
      </body>
    </html>`)
  printWindow.document.close()
  printWindow.focus()
  printWindow.print()
}

export default function EmiCollectionWorkspace({ view }: { view: View }) {
  const location = useLocation()
  const navigate = useNavigate()
  const today = useMemo(() => localDate(), [])
  const initialStatus = new URLSearchParams(location.search).get('status')
  const [fromDate, setFromDate] = useState(initialStatus === 'overdue' ? '' : today)
  const [toDate, setToDate] = useState(initialStatus === 'overdue' ? '' : today)
  const [status, setStatus] = useState<CollectionStatus>(
    initialStatus === 'overdue' ? 'overdue' : 'unpaid',
  )
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [loadError, setLoadError] = useState<{ key: string; message: string } | null>(null)
  const [selectedAccount, setSelectedAccount] = useState<LoanAccount | null>(null)
  const [selectedAccountLoading, setSelectedAccountLoading] = useState(false)
  const [selectedInstallment, setSelectedInstallment] = useState<string | null>(null)
  const [paymentError, setPaymentError] = useState('')
  const [paymentPending, setPaymentPending] = useState(false)

  const collectionFilters = useMemo(() => view === 'dashboard'
    ? { fromDate: today, toDate: today, status: 'all' as const, page: 1, limit: 5 }
    : {
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        status,
        search: search.trim() || undefined,
        page,
        limit: pageSize,
      }, [fromDate, page, search, status, today, toDate, view])
  const historyFilters: RepaymentFilters = useMemo(() => view === 'dashboard'
    ? { fromDate: today, toDate: today, page: 1, limit: 5 }
    : {
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page,
        limit: pageSize,
      }, [fromDate, page, today, toDate, view])
  const requestKey = `${view}:${JSON.stringify(collectionFilters)}:${JSON.stringify(historyFilters)}:${reloadKey}`
  const currentResult = result?.key === requestKey ? result : null
  const currentLoadError = loadError?.key === requestKey ? loadError.message : null
  const loading = !currentResult && !currentLoadError
  const collectionResult = currentResult?.collections
  const repaymentResult = currentResult?.repayments
  const overdueResult = currentResult?.overdue
  const installments = collectionResult?.data ?? []
  const repayments = repaymentResult?.data ?? []
  const visibleInstallments = installments

  useEffect(() => {
    if (view === 'entry') return
    const controller = new AbortController()
    const request = view === 'history'
      ? personalLoanAccountService.listRepayments(historyFilters, controller.signal)
        .then(repaymentsPage => ({ key: requestKey, repayments: repaymentsPage }))
      : view === 'dashboard'
        ? Promise.all([
            personalLoanAccountService.listCollectionInstallments(collectionFilters, controller.signal),
            personalLoanAccountService.listRepayments(historyFilters, controller.signal),
            personalLoanAccountService.listCollectionInstallments({
              status: 'overdue',
              page: 1,
              limit: 1,
            }, controller.signal),
          ]).then(([collections, repaymentsPage, overdue]) => ({
            key: requestKey,
            collections,
            repayments: repaymentsPage,
            overdue,
          }))
        : personalLoanAccountService.listCollectionInstallments(collectionFilters, controller.signal)
          .then(collections => ({ key: requestKey, collections }))

    request.then(value => {
      if (!controller.signal.aborted) setResult(value)
    }).catch(error => {
      if (!controller.signal.aborted) {
        setLoadError({
          key: requestKey,
          message: error instanceof Error ? error.message : 'Could not load collection data.',
        })
      }
    })
    return () => controller.abort()
  }, [collectionFilters, historyFilters, requestKey, view])

  function changeFilter(change: () => void) {
    setPage(1)
    change()
  }

  async function openPayment(accountNo: string, installmentId: string) {
    setSelectedInstallment(installmentId)
    setSelectedAccount(null)
    setSelectedAccountLoading(true)
    setPaymentError('')
    try {
      const account = await personalLoanAccountService.get(accountNo)
      setSelectedAccount(account)
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : 'Could not load the loan account.')
    } finally {
      setSelectedAccountLoading(false)
    }
  }

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedAccount) return
    const formData = new FormData(event.currentTarget)
    const amount = Number(formData.get('amount'))
    const paymentMethod = String(formData.get('paymentMethod')) as RepaymentInput['paymentMethod']
    const reference = String(formData.get('reference') ?? '').trim()
    const notes = String(formData.get('notes') ?? '').trim()
    if (!Number.isFinite(amount) || amount <= 0 || amount > selectedAccount.due) {
      setPaymentError(`Enter an amount above zero and no more than ${formatLoanCurrency(selectedAccount.due)}.`)
      return
    }

    setPaymentPending(true)
    setPaymentError('')
    try {
      await personalLoanAccountService.recordRepayment(selectedAccount.accountNo, {
        amount,
        paymentMethod,
        reference: reference || undefined,
        notes: notes || undefined,
      })
      setSelectedInstallment(null)
      setSelectedAccount(null)
      notifySuccess('Repayment recorded successfully.')
      setReloadKey(value => value + 1)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not record this repayment.'
      setPaymentError(message)
      notifyError(message)
    } finally {
      setPaymentPending(false)
    }
  }

  const pageCount = Math.max(1, Math.ceil((collectionResult?.total ?? repaymentResult?.total ?? 0) / pageSize))

  return (
    <main className="emi-workspace">
      <nav className="emi-workspace__nav" aria-label="EMI collection">
        <Link to="/emi/dashboard" className={view === 'dashboard' ? 'is-active' : ''}>Collection Dashboard</Link>
        <Link to="/emi/payment-entry" className={view === 'entry' ? 'is-active' : ''}>EMI Payment Entry</Link>
        <Link to="/emi/collection" className={view === 'collection' ? 'is-active' : ''}>Collect / demand</Link>
        <Link to="/emi/history" className={view === 'history' ? 'is-active' : ''}>Payment history</Link>
      </nav>

      <header className="emi-workspace__header">
        <div>
          <span>PERSONAL LOANS</span>
          <h1>{view === 'entry' ? 'EMI Payment Entry' : 'EMI Collections'}</h1>
          <p>{view === 'entry' ? 'Record EMI payments and manage loan repayments.' : 'Track scheduled instalments and record repayments against persisted loan accounts.'}</p>
        </div>
        <span className="emi-workspace__scope"><Wallet size={15} /> Personal loans only</span>
      </header>

      {view !== 'entry' && (
        <div className="emi-workspace__notice" role="note">
          Group and business loan collections are not connected yet. Payments recorded here are immediately saved to the account ledger and applied to its oldest outstanding instalments; there is no separate verification step.
        </div>
      )}

      {currentLoadError && <div className="emi-workspace__error" role="alert"><AlertCircle size={16} />{currentLoadError}<button type="button" onClick={() => setReloadKey(value => value + 1)}>Retry</button></div>}

      {view === 'entry' && <EmiPaymentEntry />}
      {view === 'dashboard' && (
        <Dashboard
          collections={collectionResult}
          repayments={repaymentResult}
          overdue={overdueResult}
          loading={loading}
          onOverdue={() => navigate('/emi/collection?status=overdue')}
        />
      )}
      {view === 'collection' && (
        <>
          <section className="emi-workspace__metrics" aria-label="Filtered installment totals">
            <Metric icon={<CalendarDays size={17} />} label="Scheduled amount" value={formatLoanCurrency(collectionResult?.summary.scheduled ?? 0)} />
            <Metric icon={<CheckCircle2 size={17} />} label="Paid against schedule" value={formatLoanCurrency(collectionResult?.summary.paid ?? 0)} />
            <Metric icon={<Clock3 size={17} />} label="Outstanding" value={formatLoanCurrency(collectionResult?.summary.outstanding ?? 0)} />
            <Metric icon={<HandCoins size={17} />} label="Instalments" value={String(collectionResult?.total ?? 0)} />
          </section>
          <div className="emi-workspace__toolbar">
            <label><span>From due date</span><input type="date" value={fromDate} onChange={event => changeFilter(() => setFromDate(event.target.value))} /></label>
            <label><span>To due date</span><input type="date" value={toDate} onChange={event => changeFilter(() => setToDate(event.target.value))} /></label>
            <label><span>Payment status</span><select value={status} onChange={event => changeFilter(() => setStatus(event.target.value as CollectionStatus))}>
              <option value="all">{statusLabel('all')}</option>
              <option value="unpaid">{statusLabel('unpaid')}</option>
              <option value="overdue">{statusLabel('overdue')}</option>
              <option value="paid">{statusLabel('paid')}</option>
            </select></label>
            <label className="emi-workspace__search"><Search size={16} /><input type="search" value={search} onChange={event => changeFilter(() => setSearch(event.target.value))} placeholder="Search account or member" /></label>
            <button type="button" className="emi-workspace__secondary" disabled={!visibleInstallments.length} onClick={() => exportLoanCsv('personal-loan-collection.csv', visibleInstallments.map(item => ({
              Account: item.accountNo,
              Member: item.customerName,
              MemberId: item.memberId,
              Branch: item.branch,
              Instalment: item.installmentNumber,
              DueDate: item.dueDate,
              Scheduled: item.amount,
              Paid: item.paidAmount,
              Outstanding: item.outstanding,
              Status: item.status,
            })))}><Download size={15} /> Export CSV</button>
          </div>
          <section className="emi-workspace__table-card">
            <div className="emi-workspace__table-heading"><div><h2>Instalment demand</h2><p>Real schedule rows from personal loan accounts</p></div><span>{collectionResult?.total ?? 0} instalments</span></div>
            <div className="emi-workspace__table-scroll"><table>
              <thead><tr><th>Due date</th><th>Member / account</th><th>Branch</th><th>Instalment</th><th>Scheduled</th><th>Paid</th><th>Outstanding</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {loading && <tr><td colSpan={9} className="emi-workspace__empty"><LoaderCircle className="emi-workspace__spinner" size={18} />Loading instalments…</td></tr>}
                {!loading && visibleInstallments.map(item => (
                  <tr key={item.id}>
                    <td>{formatDate(item.dueDate)}{item.daysPastDue > 0 && <small className="emi-workspace__late">{item.daysPastDue} days overdue</small>}</td>
                    <td><strong>{item.customerName}</strong><small>{item.memberId} · {item.accountNo}</small></td>
                    <td>{item.branch}</td>
                    <td>#{item.installmentNumber}</td>
                    <td>{formatLoanCurrency(item.amount)}</td>
                    <td>{formatLoanCurrency(item.paidAmount)}</td>
                    <td className={item.outstanding > 0 ? 'is-due' : 'is-paid'}>{formatLoanCurrency(item.outstanding)}</td>
                    <td><Status status={item.status} overdue={item.daysPastDue > 0 && item.outstanding > 0} /></td>
                    <td><button type="button" className="emi-workspace__collect" disabled={item.outstanding <= 0} onClick={() => void openPayment(item.accountNo, item.id)}>Record payment</button></td>
                  </tr>
                ))}
                {!loading && !visibleInstallments.length && <tr><td colSpan={9} className="emi-workspace__empty">No instalments match these filters.</td></tr>}
              </tbody>
            </table></div>
            <Pagination page={page} pageCount={pageCount} total={collectionResult?.total ?? 0} onChange={setPage} />
          </section>
        </>
      )}

      {view === 'history' && (
        <>
          <section className="emi-workspace__metrics emi-workspace__metrics--history" aria-label="Filtered repayment totals">
            <Metric icon={<HandCoins size={17} />} label="Recorded repayments" value={String(repaymentResult?.total ?? 0)} />
            <Metric icon={<CheckCircle2 size={17} />} label="Total received" value={formatLoanCurrency(repaymentResult?.totalAmount ?? 0)} />
          </section>
          <div className="emi-workspace__toolbar">
            <label><span>From payment date</span><input type="date" value={fromDate} onChange={event => changeFilter(() => setFromDate(event.target.value))} /></label>
            <label><span>To payment date</span><input type="date" value={toDate} onChange={event => changeFilter(() => setToDate(event.target.value))} /></label>
            <button type="button" className="emi-workspace__secondary" disabled={!repayments.length} onClick={() => exportLoanCsv('personal-loan-repayment-history.csv', repayments.map(item => ({
              Transaction: item.id,
              Date: item.date,
              Account: item.accountNo,
              Member: item.customerName,
              MemberId: item.memberId,
              Branch: item.branch,
              Amount: item.amount,
              Method: item.paymentMethod,
              Reference: item.reference ?? '',
              ReceivedBy: item.receivedBy,
            })))}><Download size={15} /> Export CSV</button>
          </div>
          <section className="emi-workspace__table-card">
            <div className="emi-workspace__table-heading"><div><h2>Recorded payments</h2><p>Persisted repayment transactions; transaction IDs are the payment references.</p></div><span>{repaymentResult?.total ?? 0} payments</span></div>
            <div className="emi-workspace__table-scroll"><table>
              <thead><tr><th>Date / time</th><th>Member / account</th><th>Branch</th><th>Amount</th><th>Method</th><th>Reference</th><th>Received by</th><th>Transaction ID</th><th>Print</th></tr></thead>
              <tbody>
                {loading && <tr><td colSpan={9} className="emi-workspace__empty"><LoaderCircle className="emi-workspace__spinner" size={18} />Loading payments…</td></tr>}
                {!loading && repayments.map(item => (
                  <tr key={item.id}>
                    <td>{dateTimeFormatter.format(new Date(item.date))}</td>
                    <td><strong>{item.customerName}</strong><small>{item.memberId} · {item.accountNo}</small></td>
                    <td>{item.branch}</td>
                    <td>{formatLoanCurrency(item.amount)}</td>
                    <td>{item.paymentMethod}</td>
                    <td>{item.reference || '—'}</td>
                    <td>{item.receivedBy}</td>
                    <td className="emi-workspace__transaction">{item.id}</td>
                    <td><button type="button" className="emi-workspace__print" onClick={() => printRepaymentReceipt(item)} aria-label={`Print receipt for transaction ${item.id}`}><Printer size={14} /> Print</button></td>
                  </tr>
                ))}
                {!loading && !repayments.length && <tr><td colSpan={9} className="emi-workspace__empty">No repayments found for these dates.</td></tr>}
              </tbody>
            </table></div>
            <Pagination page={page} pageCount={pageCount} total={repaymentResult?.total ?? 0} onChange={setPage} />
          </section>
        </>
      )}

      {selectedInstallment && (
        <div className="emi-workspace__backdrop" role="presentation" onMouseDown={event => {
          if (event.target === event.currentTarget && !paymentPending) {
            setSelectedInstallment(null)
            setSelectedAccount(null)
          }
        }}>
          <section className="emi-workspace__dialog" role="dialog" aria-modal="true" aria-labelledby="emi-payment-title">
            <header><div><span>PERSONAL LOAN REPAYMENT</span><h2 id="emi-payment-title">Record payment</h2></div><button type="button" onClick={() => { setSelectedInstallment(null); setSelectedAccount(null) }} disabled={paymentPending} aria-label="Close dialog">×</button></header>
            {selectedAccountLoading && <p className="emi-workspace__dialog-message"><LoaderCircle className="emi-workspace__spinner" size={17} /> Loading account…</p>}
            {!selectedAccountLoading && selectedAccount && (
              <>
                <div className="emi-workspace__account-summary"><strong>{selectedAccount.customerName}</strong><span>{selectedAccount.accountNo} · {selectedAccount.memberId}</span><b>Outstanding: {formatLoanCurrency(selectedAccount.due)}</b></div>
                <p className="emi-workspace__allocation-note">Payment is applied to this account’s oldest outstanding instalments first.</p>
                <form onSubmit={event => void submitPayment(event)}>
                  <label>Amount received<input name="amount" type="number" min="0.01" max={selectedAccount.due} step="0.01" defaultValue={selectedAccount.due.toFixed(2)} required /></label>
                  <label>Payment method<select name="paymentMethod" defaultValue="Cash"><option>Cash</option><option>Bank transfer</option><option>UPI</option><option>Cheque</option></select></label>
                  <label>Reference (optional)<input name="reference" maxLength={200} /></label>
                  <label>Notes (optional)<input name="notes" maxLength={2000} /></label>
                  {paymentError && <p className="emi-workspace__error" role="alert">{paymentError}</p>}
                  <footer><button type="button" className="emi-workspace__secondary" onClick={() => { setSelectedInstallment(null); setSelectedAccount(null) }} disabled={paymentPending}>Cancel</button><button type="submit" className="emi-workspace__collect" disabled={paymentPending}>{paymentPending ? 'Saving…' : 'Save repayment'}</button></footer>
                </form>
              </>
            )}
            {!selectedAccountLoading && !selectedAccount && paymentError && <p className="emi-workspace__dialog-message emi-workspace__dialog-message--error">{paymentError}</p>}
          </section>
        </div>
      )}
    </main>
  )
}

function Dashboard({
  collections,
  repayments,
  overdue,
  loading,
  onOverdue,
}: {
  collections?: CollectionInstallmentPage
  repayments?: RepaymentLedgerPage
  overdue?: CollectionInstallmentPage
  loading: boolean
  onOverdue: () => void
}) {
  const hasOutstanding = (collections?.summary.outstanding ?? 0) > 0
  return (
    <>
      <section className="emi-workspace__metrics" aria-label="Today's collection summary">
        <Metric icon={<CalendarDays size={17} />} label="Due today" value={formatLoanCurrency(collections?.summary.scheduled ?? 0)} />
        <Metric icon={<CheckCircle2 size={17} />} label="Paid against today's schedule" value={formatLoanCurrency(collections?.summary.paid ?? 0)} />
        <Metric icon={<Clock3 size={17} />} label="Still outstanding today" value={formatLoanCurrency(collections?.summary.outstanding ?? 0)} />
        <Metric icon={<HandCoins size={17} />} label="Repayments received today" value={formatLoanCurrency(repayments?.totalAmount ?? 0)} />
      </section>
      <div className="emi-workspace__quick-links">
        <Link to="/emi/collection"><CalendarDays size={18} /><span><strong>View demand & collect</strong><small>Today's and other scheduled instalments</small></span><ArrowRight size={17} /></Link>
        <button type="button" onClick={onOverdue}><AlertCircle size={18} /><span><strong>Review overdue instalments</strong><small>{loading ? 'Loading…' : `${overdue?.total ?? 0} unpaid overdue · ${formatLoanCurrency(overdue?.summary.outstanding ?? 0)}`}</small></span><ArrowRight size={17} /></button>
        <Link to="/emi/history"><HandCoins size={18} /><span><strong>Payment history</strong><small>{loading ? 'Loading…' : `${repayments?.total ?? 0} repayments received today`}</small></span><ArrowRight size={17} /></Link>
      </div>
      <section className="emi-workspace__table-card">
        <div className="emi-workspace__table-heading"><div><h2>Today's instalments</h2><p>Schedule and payment status from the loan ledger</p></div><span>{collections?.total ?? 0} due</span></div>
        <div className="emi-workspace__table-scroll"><table>
          <thead><tr><th>Member / account</th><th>Due date</th><th>Instalment</th><th>Scheduled</th><th>Outstanding</th><th>Status</th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="emi-workspace__empty"><LoaderCircle className="emi-workspace__spinner" size={18} />Loading today's schedule…</td></tr>}
            {!loading && collections?.data.map(item => (
              <tr key={item.id}><td><strong>{item.customerName}</strong><small>{item.memberId} · {item.accountNo}</small></td><td>{formatDate(item.dueDate)}</td><td>#{item.installmentNumber}</td><td>{formatLoanCurrency(item.amount)}</td><td>{formatLoanCurrency(item.outstanding)}</td><td><Status status={item.status} overdue={item.daysPastDue > 0 && item.outstanding > 0} /></td></tr>
            ))}
            {!loading && !collections?.data.length && <tr><td colSpan={6} className="emi-workspace__empty">No instalments are due today.</td></tr>}
          </tbody>
        </table></div>
        {hasOutstanding && <footer className="emi-workspace__table-footer"><span>{formatLoanCurrency(collections?.summary.outstanding ?? 0)} remains outstanding on today's schedule.</span><Link to="/emi/collection">Open collection list <ArrowRight size={14} /></Link></footer>}
      </section>
    </>
  )
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <article className="emi-workspace__metric"><span>{icon}</span><small>{label}</small><strong>{value}</strong></article>
}

function Status({ status, overdue }: { status: 'Pending' | 'Partial' | 'Paid'; overdue: boolean }) {
  const label = overdue ? 'Overdue' : status === 'Partial' ? 'Partially paid' : status
  return <span className={`emi-workspace__status ${overdue ? 'is-overdue' : status === 'Paid' ? 'is-paid' : ''}`}>{label}</span>
}

function Pagination({ page, pageCount, total, onChange }: { page: number; pageCount: number; total: number; onChange: (page: number) => void }) {
  return <footer className="emi-workspace__pagination">
    <span>{total ? `Page ${page} of ${pageCount} · ${total} records` : 'No records'}</span>
    <div><button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={17} /></button><button type="button" disabled={page >= pageCount} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={17} /></button></div>
  </footer>
}
