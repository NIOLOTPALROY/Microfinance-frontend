import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  Building2,
  HandCoins,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CompanyMetricCards, CompanyPage, CompanyPanel, CompanyNotice } from '../components/CompanyUI'
import { companyManagementApi } from '../services/companyManagementApi'
import type { CompanyDashboard, CompanyDirector, DirectorDesignation } from '../types'
import { formatCompanyMoney } from '../utils/formatCompanyMoney'
import '../styles/company-dashboard.css'
import { notifyError, notifySuccess } from '../../../services/notifications'

type DirectorDraft = {
  id?: string
  name: string
  designation: DirectorDesignation
}

const chartColors = ['#2869d8', '#18a28d', '#f0a63b', '#8664d8', '#db6583']

function formatCompactMoney(amount: number) {
  if (amount >= 10_000_000) {
    return `₹${(amount / 10_000_000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`
  }
  if (amount >= 100_000) {
    return `₹${(amount / 100_000).toLocaleString('en-IN', { maximumFractionDigits: 1 })} Lakh`
  }
  return formatCompanyMoney(amount)
}

function investmentShare(director: CompanyDirector, total: number) {
  const amount = Number(director.investment)
  return total > 0 ? Math.round((amount / total) * 100) : 0
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(part => part[0] ?? '').join('').toUpperCase()
}

function makeDraft(director?: CompanyDirector): DirectorDraft {
  return director
    ? { id: director.id, name: director.name, designation: director.designation }
    : { name: '', designation: 'Director' }
}

function DirectorEditor({
  draft,
  onChange,
  onClose,
  onSubmit,
  isSaving,
  error,
}: {
  draft: DirectorDraft
  onChange: (draft: DirectorDraft) => void
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  isSaving: boolean
  error: string
}) {
  return (
    <div
      className="company-dashboard-dialog-backdrop"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="company-dashboard-dialog" role="dialog" aria-modal="true" aria-labelledby="company-director-editor-title">
        <header>
          <div>
            <span>COMPANY MANAGEMENT</span>
            <h2 id="company-director-editor-title">{draft.id ? 'Edit director' : 'Add director'}</h2>
          </div>
          <button type="button" className="company-icon-button" onClick={onClose} aria-label="Close director form"><X size={18} /></button>
        </header>
        <form onSubmit={onSubmit}>
          <label className="company-dashboard-field">
            Director name
            <input
              autoFocus
              required
              maxLength={150}
              value={draft.name}
              onChange={event => onChange({ ...draft, name: event.target.value })}
              placeholder="Enter full name"
            />
          </label>
          <label className="company-dashboard-field">
            Designation
            <select
              value={draft.designation}
              onChange={event => onChange({ ...draft, designation: event.target.value as DirectorDesignation })}
            >
              <option>Managing Director</option>
              <option>Director</option>
            </select>
          </label>
          <p>Verified contributions are recorded separately and do not determine shareholding.</p>
          {error && <p role="alert">{error}</p>}
          <footer>
            <button type="button" className="company-button--secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="company-button" disabled={isSaving}>{isSaving ? 'Saving…' : draft.id ? 'Save changes' : 'Add director'}</button>
          </footer>
        </form>
      </section>
    </div>
  )
}

export default function ConnectedCompanyDashboardPage() {
  const [dashboard, setDashboard] = useState<CompanyDashboard | null>(null)
  const [error, setError] = useState('')
  const [editorError, setEditorError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [editor, setEditor] = useState<DirectorDraft | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CompanyDirector | null>(null)

  const loadDashboard = useCallback(async (signal?: AbortSignal) => {
    setError('')
    try {
      setDashboard(await companyManagementApi.getDashboard(signal))
    } catch (loadError) {
      if (loadError instanceof Error && loadError.name === 'CanceledError') return
      setError(loadError instanceof Error ? loadError.message : 'Unable to load company records.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void loadDashboard(controller.signal)
    })
    return () => controller.abort()
  }, [loadDashboard])

  const directors = dashboard?.directors ?? []
  const totalInvestment = Number(dashboard?.metrics.verifiedCapital ?? 0)

  async function saveDirector(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor || !editor.name.trim()) return
    setIsSaving(true)
    setEditorError('')
    try {
      if (editor.id) {
        await companyManagementApi.updateDirector(editor.id, {
          name: editor.name.trim(),
          designation: editor.designation,
        })
      } else {
        await companyManagementApi.createDirector({
          name: editor.name.trim(),
          designation: editor.designation,
        })
      }
      setEditor(null)
      notifySuccess(editor.id ? 'Director details updated.' : 'Director added.')
      await loadDashboard()
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Unable to save the director.'
      setEditorError(message)
      notifyError(message)
    } finally {
      setIsSaving(false)
    }
  }

  async function deactivateDirector() {
    if (!deleteTarget) return
    setIsSaving(true)
    setError('')
    try {
      await companyManagementApi.updateDirector(deleteTarget.id, { isActive: false })
      notifySuccess(`${deleteTarget.name} deactivated.`)
      setDeleteTarget(null)
      await loadDashboard()
    } catch (deleteError) {
      const message = deleteError instanceof Error ? deleteError.message : 'Unable to deactivate this director.'
      setError(message)
      notifyError(message)
    } finally {
      setIsSaving(false)
    }
  }

  const metrics = dashboard ? [
    {
      label: 'Verified capital',
      value: formatCompactMoney(totalInvestment),
      detail: 'Verified contributions only',
      icon: Wallet,
      tone: 'blue' as const,
    },
    {
      label: 'Active directors',
      value: dashboard.metrics.activeDirectors.toLocaleString('en-IN'),
      detail: 'Persisted director records',
      icon: Users,
      tone: 'green' as const,
    },
    {
      label: 'Loans disbursed',
      value: dashboard.metrics.loansDisbursed.toLocaleString('en-IN'),
      detail: 'Recorded personal-loan accounts',
      icon: HandCoins,
      tone: 'amber' as const,
    },
    {
      label: 'Approved clients',
      value: dashboard.metrics.activeClients.toLocaleString('en-IN'),
      detail: 'Approved member records',
      icon: UserRound,
      tone: 'violet' as const,
    },
  ] : []

  return (
    <div className="company-dashboard-shell">
      <CompanyPage
        title="Company Dashboard"
        description="A live overview of recorded directors, verified capital contributions, loans and approved clients."
        icon={Building2}
      >
        {error && <CompanyNotice tone="warning">{error} <button type="button" onClick={() => void loadDashboard()}>Retry</button></CompanyNotice>}
        {isLoading && <p role="status">Loading company records…</p>}
        {!isLoading && !error && dashboard && <div className="company-dashboard">
          <section className="company-dashboard-overview" aria-label="Company overview">
            <div className="company-dashboard-overview__identity">
              <span className="company-dashboard-overview__logo"><Building2 size={29} aria-hidden="true" /></span>
              <div>
                <span>COMPANY OVERVIEW</span>
                <h2>{dashboard.name}</h2>
                <p>Contribution totals include verified records only.</p>
              </div>
            </div>
            <div className="company-dashboard-overview__facts">
              <div><span>Directors</span><strong>{dashboard.metrics.activeDirectors}</strong></div>
              <div><span>Verified capital</span><strong>{formatCompactMoney(totalInvestment)}</strong></div>
            </div>
          </section>

          <CompanyMetricCards metrics={metrics} />

          <CompanyPanel
            title="Directors and verified contributions"
            description="Contribution amounts are not an ownership or shareholding calculation."
            actions={(
              <button type="button" className="company-button" onClick={() => { setEditorError(''); setEditor(makeDraft()) }}>
                <Plus size={17} aria-hidden="true" /> Add director
              </button>
            )}
          >
            <div className="company-dashboard-flow">
              <div className="company-dashboard-flow__canvas" style={{ minWidth: `${Math.max(directors.length, 1) * 230}px` }}>
                <article className="company-dashboard-flow__company">
                  <span className="company-dashboard-flow__company-icon"><Building2 size={23} aria-hidden="true" /></span>
                  <div>
                    <span>COMPANY</span>
                    <h3>{dashboard.name}</h3>
                    <strong>{formatCompactMoney(totalInvestment)} <small>verified capital</small></strong>
                  </div>
                </article>

                {directors.length > 0 ? <>
                  <svg className="company-dashboard-flow__connectors company-dashboard-flow__connectors--desktop" viewBox="0 0 1000 64" preserveAspectRatio="none" aria-hidden="true">
                    <line x1="500" y1="0" x2="500" y2="22" />
                    {directors.length > 1 && <line x1={500 / directors.length} y1="22" x2={1000 - 500 / directors.length} y2="22" />}
                    {directors.map((director, index) => {
                      const center = ((index + 0.5) / directors.length) * 1000
                      return <line key={director.id} x1={center} y1="22" x2={center} y2="64" />
                    })}
                  </svg>
                  <svg className="company-dashboard-flow__connectors company-dashboard-flow__connectors--mobile" viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M50 0V24H7V48" />
                  </svg>
                  <div className="company-dashboard-flow__directors" style={{ gridTemplateColumns: `repeat(${directors.length}, minmax(0, 1fr))` }}>
                    {directors.map((director, index) => (
                      <article className="company-dashboard-director" key={director.id}>
                        <div className="company-dashboard-director__top">
                          <span className="company-dashboard-director__avatar" aria-hidden="true">{initials(director.name)}</span>
                          <div>
                            <span className="company-dashboard-director__role">{director.designation}</span>
                            <h3>{director.name}</h3>
                          </div>
                          <div className="company-dashboard-director__actions">
                            <button type="button" onClick={() => { setEditorError(''); setEditor(makeDraft(director)) }} aria-label={`Edit ${director.name}`}>
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => setDeleteTarget(director)} aria-label={`Deactivate ${director.name}`}>
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        <div className="company-dashboard-director__investment">
                          <span>Verified contributions</span>
                          <strong>{formatCompactMoney(Number(director.investment))}</strong>
                        </div>
                        <div className="company-dashboard-director__share">
                          <span>Share of verified total</span>
                          <strong>{investmentShare(director, totalInvestment)}%</strong>
                        </div>
                        <div className="company-dashboard-director__progress" aria-hidden="true">
                          <i style={{ width: `${totalInvestment > 0 ? (Number(director.investment) / totalInvestment) * 100 : 0}%`, backgroundColor: chartColors[index % chartColors.length] }} />
                        </div>
                      </article>
                    ))}
                  </div>
                </> : (
                  <div className="company-dashboard-flow__empty">
                    No active directors have been recorded yet.
                  </div>
                )}
              </div>
            </div>
          </CompanyPanel>

          <div className="company-dashboard-charts">
            <CompanyPanel title="Verified capital by director" description="Verified contributions only; not a shareholding chart.">
              <div className="company-dashboard-chart-content company-dashboard-investment-chart">
                {directors.length > 0 && totalInvestment > 0 ? <>
                  <div className="company-dashboard-donut">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={directors.filter(director => Number(director.investment) > 0)} dataKey="investment" nameKey="name" innerRadius={66} outerRadius={94} paddingAngle={4} stroke="none">
                          {directors.map((director, index) => <Cell key={director.id} fill={chartColors[index % chartColors.length]} />)}
                        </Pie>
                        <Tooltip formatter={value => formatCompanyMoney(Number(value ?? 0))} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="company-dashboard-donut__center">
                      <span>Verified capital</span>
                      <strong>{formatCompactMoney(totalInvestment)}</strong>
                    </div>
                  </div>
                  <ul className="company-dashboard-legend">
                    {directors.map((director, index) => (
                      <li key={director.id}>
                        <i style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                        <div><strong>{director.name}</strong><span>{formatCompactMoney(Number(director.investment))}</span></div>
                        <b>{investmentShare(director, totalInvestment)}%</b>
                      </li>
                    ))}
                  </ul>
                </> : <p className="company-dashboard-chart-empty">Verified contribution data will appear here when available.</p>}
              </div>
            </CompanyPanel>

            <CompanyPanel title="Monthly loan disbursements" description="Recorded personal-loan account disbursements · INR.">
              <div className="company-dashboard-chart-content company-dashboard-growth-chart">
                {dashboard.monthlyDisbursements.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboard.monthlyDisbursements} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="#e9eef6" strokeDasharray="4 4" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#77879b', fontSize: 11 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#77879b', fontSize: 11 }} tickFormatter={value => `₹${Number(value).toLocaleString('en-IN')}`} />
                      <Tooltip formatter={value => [formatCompanyMoney(Number(value ?? 0)), 'Disbursed']} />
                      <Bar dataKey="growth" fill="#326ed0" radius={[6, 6, 0, 0]} maxBarSize={34} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="company-dashboard-chart-empty">No personal-loan disbursements are recorded for the last 12 months.</p>}
              </div>
            </CompanyPanel>
          </div>
        </div>}
      </CompanyPage>

      {editor && (
        <DirectorEditor
          draft={editor}
          onChange={setEditor}
          onClose={() => setEditor(null)}
          onSubmit={saveDirector}
          isSaving={isSaving}
          error={editorError}
        />
      )}
      {deleteTarget && (
        <div className="company-dashboard-dialog-backdrop" role="presentation" onMouseDown={event => {
          if (event.target === event.currentTarget) setDeleteTarget(null)
        }}>
          <section className="company-dashboard-dialog company-dashboard-dialog--confirm" role="dialog" aria-modal="true" aria-labelledby="company-director-delete-title">
            <header>
              <div><span>COMPANY MANAGEMENT</span><h2 id="company-director-delete-title">Deactivate director?</h2></div>
              <button type="button" className="company-icon-button" onClick={() => setDeleteTarget(null)} aria-label="Close confirmation"><X size={18} /></button>
            </header>
            <p>Deactivate {deleteTarget.name}? Existing contribution records will be retained.</p>
            <footer>
              <button type="button" className="company-button--secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="company-button--danger" disabled={isSaving} onClick={() => void deactivateDirector()}>
                <Trash2 size={16} aria-hidden="true" /> {isSaving ? 'Saving…' : 'Deactivate director'}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}
