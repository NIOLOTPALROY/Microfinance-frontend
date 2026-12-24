import { useEffect, useState } from 'react'
import { ArrowRight, CircleAlert, HandCoins, LoaderCircle } from 'lucide-react'
import { notifyError, notifySuccess } from '../../../../services/notifications'
import type { LoanApplicationListItem } from '../types'
import { disbursePendingApplication, listPendingDisbursements } from '../services/disbursementQueueService'
import { formatLoanCurrency } from '../../personal/utils/loanFormatting'
import '../../personal/styles/personal-loans.css'

type Props = {
  isAdmin: boolean
  permissions: string[]
}

export default function LoanDisbursementWorkspace({ isAdmin, permissions }: Props) {
  const [applications, setApplications] = useState<LoanApplicationListItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const personalCanDisburse = isAdmin || permissions.includes('personal_loans.disburse')
  const groupCanDisburse = isAdmin || permissions.includes('group_loans.disburse')

  useEffect(() => {
    const controller = new AbortController()
    void listPendingDisbursements(page, controller.signal)
      .then(result => {
        if (controller.signal.aborted) return
        setApplications(result.data)
        setTotal(result.total)
      })
      .catch(loadError => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load pending disbursements.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [page, reloadKey])

  async function handleDisburse(application: LoanApplicationListItem) {
    setBusyId(application.id)
    setError('')
    try {
      const accountId = await disbursePendingApplication(application)
      notifySuccess(`Disbursement approved. Loan account ${accountId} was created.`)
      setLoading(true)
      setReloadKey(current => current + 1)
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Could not approve this disbursement.'
      setError(message)
      notifyError(message)
    } finally {
      setBusyId(null)
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / 25))

  return (
    <main className="loan-disbursement-workspace">
      <header className="loan-disbursement-workspace__heading">
        <span>LOAN OPERATIONS</span>
        <h1>Loan Disbursement</h1>
        <p>Review accepted applications that are waiting for disbursement.</p>
      </header>

      <section className="loan-table-panel loan-disbursement-workspace__panel" aria-label="Pending loan disbursements">
        <header className="loan-disbursement-workspace__panel-heading">
          <div><h2>Awaiting disbursement</h2><p>Personal and group loan applications approved for payout</p></div>
          <span>{loading ? 'Loading…' : `${total} pending`}</span>
        </header>
        {error && <div className="loan-account-load-error" role="alert"><CircleAlert size={16} />{error}<button type="button" onClick={() => { setError(''); setLoading(true); setReloadKey(current => current + 1) }}>Retry</button></div>}
        <div className="loan-table-scroll">
          <table className="loan-table">
            <thead><tr><th>Application</th><th>Member / group</th><th>Loan type</th><th>Branch</th><th>Requested amount</th><th>Application date</th><th>Action</th></tr></thead>
            <tbody>
              {applications.map(application => {
                const canDisburse = application.loanType === 'Personal' ? personalCanDisburse : groupCanDisburse
                return (
                  <tr key={`${application.loanType}-${application.id}`}>
                    <td><strong>{application.id}</strong><small>{application.purpose}</small></td>
                    <td><strong>{application.applicantName}</strong><small>{application.memberId}</small></td>
                    <td>{application.loanType}</td>
                    <td>{application.branch}</td>
                    <td>{formatLoanCurrency(application.requestedAmount)}</td>
                    <td>{application.applicationDate}</td>
                    <td>
                      {canDisburse
                        ? <button className="loan-primary loan-disbursement-workspace__action" type="button" disabled={busyId !== null} onClick={() => void handleDisburse(application)}>
                            {busyId === application.id ? <LoaderCircle className="loan-disbursement-workspace__spinner" size={15} /> : <HandCoins size={15} />}
                            Approve disbursement
                          </button>
                        : <span>Read only</span>}
                    </td>
                  </tr>
                )
              })}
              {loading && <tr><td colSpan={7} className="loan-account-empty"><LoaderCircle className="loan-disbursement-workspace__spinner" size={17} />Loading pending disbursements…</td></tr>}
              {!loading && !error && !applications.length && <tr><td colSpan={7} className="loan-account-empty">No applications are waiting for disbursement.</td></tr>}
            </tbody>
          </table>
        </div>
        <nav className="loan-member-list-pagination" aria-label="Disbursement pages">
          <span>Page {page} of {pageCount}</span>
          <div>
            <button type="button" disabled={loading || page <= 1} onClick={() => { setLoading(true); setError(''); setPage(current => current - 1) }}>Previous</button>
            <button type="button" disabled={loading || page >= pageCount} onClick={() => { setLoading(true); setError(''); setPage(current => current + 1) }}>Next</button>
          </div>
        </nav>
      </section>
      <p className="loan-disbursement-workspace__note"><ArrowRight size={14} /> Each action creates the loan account through the existing approval workflow.</p>
    </main>
  )
}
