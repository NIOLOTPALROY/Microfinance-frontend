import { useMemo, useState } from 'react'
import { BadgeCheck, Download, Eye, FileText, Pencil, Search, Trash2, X } from 'lucide-react'
import { demoApplications, type LoanApplication } from '../data/demoPersonalLoans'
import { LoanPageHeader, LoanStatusBadge } from './LoanPageHeader'
import { exportLoanCsv, formatLoanCurrency } from '../utils/loanFormatting'

export default function LoanApplicationsTable({ overdue = false }: { overdue?: boolean }) {
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('All branches')
  const [status, setStatus] = useState('')
  const [amount, setAmount] = useState('All amounts')
  const [selected, setSelected] = useState<LoanApplication | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<LoanApplication | null>(null)
  const [rows, setRows] = useState(demoApplications)
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => rows.filter(row => {
    const text = `${row.id} ${row.memberId} ${row.memberName}`.toLowerCase()
    if (query && !text.includes(query.toLowerCase())) return false
    if (branch !== 'All branches' && row.branch !== branch) return false
    if (status && row.status !== status) return false
    if (overdue && row.status !== 'Overdue') return false
    if (amount === 'Under ₹50K' && row.amount >= 50000) return false
    if (amount === '₹50K–₹1L' && (row.amount < 50000 || row.amount > 100000)) return false
    if (amount === 'Above ₹1L' && row.amount <= 100000) return false
    return true
  }), [amount, branch, overdue, query, rows, status])

  const pageRows = filtered.slice((page - 1) * 5, page * 5)

  function removeDraft() {
    if (!deleteTarget) return
    setRows(current => current.filter(row => row.id !== deleteTarget.id))
    setDeleteTarget(null)
  }

  const title = overdue ? 'Overdue loans' : 'All loan applications'

  return (
    <>
      <LoanPageHeader
        eyebrow={overdue ? 'COLLECTION MONITORING' : 'APPLICATION PIPELINE'}
        title={title}
        description={overdue ? 'Prioritize collection activity by aging bucket.' : 'Search, review and manage personal loan records.'}
        action={
          <button
            className="loan-primary"
            type="button"
            onClick={() => exportLoanCsv('personal-loans.csv', filtered.map(row => ({
              ApplicationID: row.id,
              MemberID: row.memberId,
              MemberName: row.memberName,
              Branch: row.branch,
              Amount: row.amount,
              Status: row.status,
            })))}
          >
            <Download size={15} /> Export CSV
          </button>
        }
      />
      {overdue ? (
        <section className="loan-summary-strip loan-summary-strip--overdue" aria-label="Overdue loan summary">
          <article><span>Total overdue</span><strong>₹18.42 L</strong><small>34 accounts</small></article>
          <article><span>1–30 days</span><strong>₹7.12 L</strong><small>12 accounts</small></article>
          <article><span>31–60 days</span><strong>₹5.28 L</strong><small>9 accounts</small></article>
          <article><span>61–90 days</span><strong>₹3.74 L</strong><small>8 accounts</small></article>
          <article><span>Above 90 days</span><strong>₹2.28 L</strong><small>5 accounts</small></article>
        </section>
      ) : (
        <section className="loan-summary-strip" aria-label="Application summary">
          <article><span>All applications</span><strong>{rows.length}</strong><small>Current portfolio</small></article>
          <article><span>Pending review</span><strong>{rows.filter(row => row.status === 'Pending').length}</strong><small>Awaiting decision</small></article>
          <article><span>Approved</span><strong>{rows.filter(row => row.status === 'Approved').length}</strong><small>Ready to proceed</small></article>
          <article><span>Application value</span><strong>{formatLoanCurrency(rows.reduce((total, row) => total + row.amount, 0))}</strong><small>Requested principal</small></article>
        </section>
      )}
      <section className="loan-table-panel">
        <div className="loan-toolbar">
          <label className="loan-search">
            <Search size={15} />
            <input
              value={query}
              onChange={event => { setQuery(event.target.value); setPage(1) }}
              placeholder="Search name, member ID or application ID"
            />
          </label>
          <label><span>Branch</span><select value={branch} onChange={event => setBranch(event.target.value)}><option>All branches</option><option>Main Branch</option><option>North Branch</option><option>South Branch</option><option>East Branch</option></select></label>
          <label><span>Status</span><select value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option><option>Pending</option><option>Approved</option><option>Disbursed</option><option>Active</option><option>Overdue</option><option>Closed</option><option>Draft</option></select></label>
          <label><span>Amount</span><select value={amount} onChange={event => setAmount(event.target.value)}><option>All amounts</option><option>Under ₹50K</option><option>₹50K–₹1L</option><option>Above ₹1L</option></select></label>
        </div>
        <div className="loan-table-scroll">
          <table className="loan-table">
            <thead>
              <tr><th>Application ID</th><th>Member</th><th>Branch</th><th>Product</th><th>Amount</th><th>Tenure</th><th>Date</th><th>Status</th><th aria-label="Actions" /></tr>
            </thead>
            <tbody>
              {pageRows.map(row => (
                <tr key={row.id}>
                  <td><b>{row.id}</b><small>{row.memberId}</small></td>
                  <td>{row.memberName}</td>
                  <td>{row.branch}</td>
                  <td>{row.product}</td>
                  <td>{formatLoanCurrency(row.amount)}</td>
                  <td>{row.tenure}</td>
                  <td>{row.date}</td>
                  <td><LoanStatusBadge status={row.status} /></td>
                  <td>
                    <div className="loan-row-actions">
                      <button type="button" aria-label={`View ${row.id}`} onClick={() => setSelected(row)}><Eye size={15} /></button>
                      {row.status === 'Draft' && <>
                        <button type="button" aria-label={`Edit ${row.id}`}><Pencil size={15} /></button>
                        <button type="button" aria-label={`Delete ${row.id}`} onClick={() => setDeleteTarget(row)}><Trash2 size={15} /></button>
                      </>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!pageRows.length && <div className="loan-empty"><Search size={24} /><strong>No matching loan records</strong><span>Adjust your search or filters.</span></div>}
        </div>
        <footer className="loan-table-footer">
          <span>{filtered.length} records</span>
          <div>
            <button type="button" disabled={page === 1} onClick={() => setPage(value => value - 1)}>Previous</button>
            <b>{page}</b>
            <button type="button" disabled={page * 5 >= filtered.length} onClick={() => setPage(value => value + 1)}>Next</button>
          </div>
        </footer>
      </section>
      {selected && <LoanDetailsDrawer loan={selected} onClose={() => setSelected(null)} />}
      {deleteTarget && (
        <dialog className="loan-dialog" open>
          <div>
            <Trash2 size={24} />
            <h2>Delete draft application?</h2>
            <p>{deleteTarget.id} will be removed from this demo session.</p>
            <div>
              <button type="button" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="danger" onClick={removeDraft}>Delete draft</button>
            </div>
          </div>
        </dialog>
      )}
    </>
  )
}

function LoanDetailsDrawer({ loan, onClose }: { loan: LoanApplication; onClose: () => void }) {
  const [tab, setTab] = useState('Overview')

  return (
    <div className="loan-drawer-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <aside className="loan-drawer" aria-label="Loan details">
        <header>
          <div><p>{loan.id}</p><h2>{loan.memberName}</h2></div>
          <button type="button" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <nav className="loan-tabs">
          {['Overview', 'Repayment Schedule', 'Payment History', 'Documents', 'Statement', 'Audit History'].map(name => (
            <button type="button" className={tab === name ? 'active' : ''} key={name} onClick={() => setTab(name)}>{name}</button>
          ))}
        </nav>
        <div className="loan-drawer-body">
          {tab === 'Overview' ? (
            <>
              <div className="loan-profile-grid">
                <article><span>Member ID</span><b>{loan.memberId}</b></article>
                <article><span>Branch</span><b>{loan.branch}</b></article>
                <article><span>Loan Officer</span><b>{loan.officer}</b></article>
                <article><span>Requested Amount</span><b>{formatLoanCurrency(loan.amount)}</b></article>
              </div>
              <div className="loan-info-box"><BadgeCheck size={18} /><div><b>KYC and documents verified</b><span>Last checked 02 Dec 2026</span></div></div>
            </>
          ) : tab === 'Repayment Schedule' ? (
            <div className="loan-empty"><FileText size={24} /><strong>Schedule data unavailable</strong><span>This sample application does not include the repayment rate and frequency needed to build an accurate schedule.</span></div>
          ) : tab === 'Documents' ? (
            <div className="loan-document-list"><span><FileText size={17} />Identity Proof.pdf</span><span><FileText size={17} />Address Proof.pdf</span><span><FileText size={17} />Income Proof.pdf</span></div>
          ) : (
            <div className="loan-empty"><FileText size={24} /><strong>{tab}</strong><span>Demo records are available for preview.</span></div>
          )}
        </div>
      </aside>
    </div>
  )
}
