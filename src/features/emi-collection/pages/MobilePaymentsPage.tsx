import { useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { Check, ChevronLeft, ChevronRight, RefreshCw, Search, Smartphone, X } from 'lucide-react'
import apiClient from '../../../services/apiClient'
import { notifySuccess } from '../../../services/notifications'
import '../styles/emi-collection.css'
import '../styles/mobile-payments.css'

const statuses = ['Pending', 'Accepted', 'Rejected'] as const
type Status = typeof statuses[number]
type Decision = Exclude<Status, 'Pending'>
type Payment = {
  id: string
  accountNo: string
  customerName: string
  memberId: string
  branch: string
  agentId: string
  agentName: string
  submittedAt: string
  amount: number
  due: number
  paymentMethod: string
  reference: string | null
  notes: string | null
  status: Status
  reviewerName: string | null
  reviewedAt: string | null
  rejectionReason: string | null
  repaymentId: string | null
}
type PaymentPage = { data: Payment[]; page: number; hasMore: boolean }
const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
const time = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })

function errorText(error: unknown) {
  if (axios.isAxiosError(error)) return error.response?.data?.message || error.response?.data?.error || error.message
  return 'Could not complete the request. Refresh to check the payment status.'
}

function ReviewDialog({ payment, decision, close, onSuccess }: {
  payment: Payment
  decision: Decision
  close: () => void
  onSuccess: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const accept = decision === 'Accepted'
  useEffect(() => { ref.current?.showModal() }, [])

  async function review() {
    if (busy || (!accept && !reason.trim())) return
    setBusy(true)
    setError('')
    try {
      await apiClient.post(`/mobile-payments/${payment.id}/review`, {
        decision, ...(!accept && { reason: reason.trim() }),
      })
      notifySuccess(accept ? 'Payment accepted and added to the loan ledger.' : 'Payment rejected. The balance is unchanged.')
      onSuccess()
    } catch (cause) {
      setError(errorText(cause))
      setBusy(false)
    }
  }

  return (
    <dialog ref={ref} className="mobile-review" aria-labelledby="mobile-review-title"
      onCancel={event => { event.preventDefault(); if (!busy) close() }}>
      <form onSubmit={event => { event.preventDefault(); void review() }}>
        <h2 id="mobile-review-title">{accept ? 'Accept' : 'Reject'} {rupees.format(payment.amount)}?</h2>
        <dl>
          <dt>Member</dt><dd>{payment.customerName} · {payment.memberId}</dd>
          <dt>Account</dt><dd>{payment.accountNo}</dd>
          <dt>Outstanding</dt><dd>{rupees.format(payment.due)}</dd>
          <dt>Agent</dt><dd>{payment.agentName}</dd>
          <dt>Payment mode</dt><dd>{payment.paymentMethod}</dd>
          <dt>Reference</dt><dd>{payment.reference || '—'}</dd>
          <dt>Remarks</dt><dd>{payment.notes || '—'}</dd>
        </dl>
        {accept ? <p>This will apply the payment to the oldest unpaid instalments and credit the collecting agent.</p> :
          <label>Reason for rejection
            <textarea required maxLength={500} value={reason} disabled={busy} onChange={e => setReason(e.target.value)}
              placeholder="Tell the agent what needs correction" />
          </label>}
        {error && <p className="emi-workspace__error" role="alert">{error}</p>}
        <footer>
          <button type="button" className="emi-workspace__secondary" disabled={busy} onClick={close}>Cancel</button>
          <button type="submit" className={accept ? 'emi-workspace__collect' : 'mobile-reject'}
            disabled={busy || (!accept && !reason.trim())}>
            {busy ? 'Saving…' : accept ? 'Accept payment' : 'Reject payment'}
          </button>
        </footer>
      </form>
    </dialog>
  )
}

export default function MobilePaymentsPage({ userId }: { userId: string }) {
  const client = useQueryClient()
  const [status, setStatus] = useState<Status>('Pending')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [review, setReview] = useState<{ payment: Payment; decision: Decision } | null>(null)
  useEffect(() => {
    const timer = window.setTimeout(() => { setQuery(search.trim()); setPage(1) }, 300)
    return () => window.clearTimeout(timer)
  }, [search])
  const result = useQuery({
    queryKey: ['mobile-payments', userId, status, page, query],
    queryFn: async ({ signal }) => (await apiClient.get<PaymentPage>('/mobile-payments', {
      params: { status, page, search: query || undefined }, signal,
    })).data,
    refetchInterval: review ? false : 30000,
    retry: false,
  })
  const rows = result.data?.data ?? []
  function refresh() {
    setReview(null)
    void client.invalidateQueries({ queryKey: ['mobile-payments', userId] })
  }

  return (
    <main className="emi-workspace mobile-payments">
      <header className="emi-workspace__header">
        <div><span>PERSONAL LOANS</span><h1>Mobile Payments</h1>
          <p>Review agent submissions. Only accepted payments update the loan ledger.</p></div>
        <span className="emi-workspace__scope"><Smartphone size={16} /> Android collections</span>
      </header>
      <div className="emi-workspace__toolbar">
        <div className="mobile-tabs" role="group" aria-label="Payment status">
          {statuses.map(item => <button type="button" key={item} aria-pressed={item === status}
            onClick={() => { setStatus(item); setPage(1) }}>{item}</button>)}
        </div>
        <label className="emi-workspace__search"><Search size={16} />
          <input type="search" placeholder="Member, account, agent or reference" aria-label="Search payments"
            maxLength={100} value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        <button className="emi-workspace__secondary" type="button" onClick={refresh} disabled={result.isFetching}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      {result.isError && <p className="emi-workspace__error" role="alert">{errorText(result.error)}</p>}
      <section className="emi-workspace__table-card" aria-busy={result.isFetching}>
        <div className="emi-workspace__table-scroll"><table>
          <thead><tr><th>Submitted (IST)</th><th>Member / loan</th><th>Agent / branch</th><th>Amount</th>
            <th>Mode / reference</th><th>Remarks</th><th>{status === 'Pending' ? 'Action' : 'Review details'}</th></tr></thead>
          <tbody>
            {rows.map(item => <tr key={item.id}>
              <td>{time.format(new Date(item.submittedAt))}</td>
              <td><strong>{item.customerName}</strong><small>{item.memberId} · {item.accountNo}</small></td>
              <td>{item.agentName}<small>{item.branch}</small></td>
              <td><strong>{rupees.format(item.amount)}</strong>
                {item.status === 'Pending' && <small>Due {rupees.format(item.due)}</small>}</td>
              <td className="mobile-text">{item.paymentMethod}<small>{item.reference || '—'}</small></td>
              <td className="mobile-text">{item.notes || '—'}</td>
              <td>{item.status !== 'Pending' ? <div className="mobile-text">
                {item.reviewerName} · {item.reviewedAt && time.format(new Date(item.reviewedAt))}
                <small>{item.rejectionReason || `Receipt · ${item.repaymentId}`}</small>
              </div> : item.agentId === userId ? 'Needs another reviewer' : <div className="mobile-actions">
                <button type="button" className="emi-workspace__collect" onClick={() => setReview({ payment: item, decision: 'Accepted' })}>
                  <Check size={15} /> Accept
                </button>
                <button type="button" className="mobile-reject" onClick={() => setReview({ payment: item, decision: 'Rejected' })}>
                  <X size={15} /> Reject
                </button>
              </div>}</td>
            </tr>)}
            {!rows.length && !result.isError && <tr><td colSpan={7} className="emi-workspace__empty">
              {result.isPending ? 'Loading payments…' : `No ${status.toLowerCase()} payments found.`}
            </td></tr>}
          </tbody>
        </table></div>
        <footer className="emi-workspace__pagination"><span>Page {page}</span><div>
          <button type="button" disabled={page === 1} aria-label="Previous page" onClick={() => setPage(page - 1)}><ChevronLeft size={16} /></button>
          <button type="button" disabled={!result.data?.hasMore} aria-label="Next page" onClick={() => setPage(page + 1)}><ChevronRight size={16} /></button>
        </div></footer>
      </section>
      {review && <ReviewDialog {...review} close={() => setReview(null)} onSuccess={() => {
        if (page > 1 && rows.length === 1) setPage(page - 1)
        refresh()
      }} />}
    </main>
  )
}
