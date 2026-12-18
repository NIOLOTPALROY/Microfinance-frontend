import { useEffect, useState, type FormEvent } from 'react'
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
import {
  demoCompanyDirectors,
  demoCompanyGrowth,
  demoCompanyOverview,
  demoDirectorPortraits,
  type CompanyDashboardDirector,
} from '../data/companyDashboardData'
import { CompanyMetricCards, CompanyPage, CompanyPanel } from '../components/CompanyUI'
import { formatCompanyMoney } from '../utils/formatCompanyMoney'
import '../styles/company-dashboard.css'

type DirectorDraft = {
  id?: string
  name: string
  designation: CompanyDashboardDirector['designation']
  investment: string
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

function investmentShare(director: CompanyDashboardDirector, total: number) {
  return total > 0 ? Math.round((director.investment / total) * 100) : 0
}

function makeDraft(director?: CompanyDashboardDirector): DirectorDraft {
  return director
    ? {
        id: director.id,
        name: director.name,
        designation: director.designation,
        investment: String(director.investment),
      }
    : { name: '', designation: 'Director', investment: '' }
}

function DirectorEditor({
  draft,
  onChange,
  onClose,
  onSubmit,
}: {
  draft: DirectorDraft
  onChange: (draft: DirectorDraft) => void
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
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
            <span>LOCAL DEMO DATA</span>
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
              maxLength={100}
              value={draft.name}
              onChange={event => onChange({ ...draft, name: event.target.value })}
              placeholder="Enter full name"
            />
          </label>
          <label className="company-dashboard-field">
            Designation
            <select
              value={draft.designation}
              onChange={event => onChange({
                ...draft,
                designation: event.target.value === 'Managing Director' ? 'Managing Director' : 'Director',
              })}
            >
              <option>Managing Director</option>
              <option>Director</option>
            </select>
          </label>
          <label className="company-dashboard-field">
            Investment amount (₹)
            <input
              required
              type="number"
              min="1"
              step="1"
              value={draft.investment}
              onChange={event => onChange({ ...draft, investment: event.target.value })}
              placeholder="e.g. 6000000"
            />
          </label>
          <p>Changes are held in this page only and will reset when it is refreshed.</p>
          <footer>
            <button type="button" className="company-button--secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="company-button">{draft.id ? 'Save changes' : 'Add director'}</button>
          </footer>
        </form>
      </section>
    </div>
  )
}

export default function CompanyDashboardPage() {
  const [directors, setDirectors] = useState(() => demoCompanyDirectors.map(director => ({ ...director })))
  const [editor, setEditor] = useState<DirectorDraft | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CompanyDashboardDirector | null>(null)
  const totalInvestment = directors.reduce((total, director) => total + director.investment, 0)
  const dialogOpen = Boolean(editor || deleteTarget)

  useEffect(() => {
    if (!dialogOpen) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setEditor(null)
        setDeleteTarget(null)
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [dialogOpen])

  function saveDirector(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) return

    const investment = Number(editor.investment)
    if (!editor.name.trim() || !Number.isFinite(investment) || investment <= 0) return

    if (editor.id) {
      setDirectors(current => current.map(director => (
        director.id === editor.id
          ? { ...director, name: editor.name.trim(), designation: editor.designation, investment }
          : director
      )))
    } else {
      setDirectors(current => [...current, {
        id: `demo-director-${Date.now()}`,
        name: editor.name.trim(),
        designation: editor.designation,
        investment,
        portrait: demoDirectorPortraits[current.length % demoDirectorPortraits.length],
      }])
    }
    setEditor(null)
  }

  const metrics = [
    {
      label: 'Total Investment',
      value: formatCompactMoney(totalInvestment),
      detail: 'Director contributions · demo data',
      icon: Wallet,
      tone: 'blue' as const,
    },
    {
      label: 'Total Directors',
      value: directors.length.toLocaleString('en-IN'),
      detail: 'Current leadership team',
      icon: Users,
      tone: 'green' as const,
    },
    {
      label: 'Total Loans Issued',
      value: demoCompanyOverview.totalLoansIssued.toLocaleString('en-IN'),
      detail: 'Illustrative company total',
      icon: HandCoins,
      tone: 'amber' as const,
    },
    {
      label: 'Total Clients',
      value: demoCompanyOverview.totalClients.toLocaleString('en-IN'),
      detail: 'Illustrative company total',
      icon: UserRound,
      tone: 'violet' as const,
    },
  ]

  return (
    <div className="company-dashboard-shell">
      <CompanyPage
        title="Company Dashboard"
        description="A clear overview of company ownership, investment and growth."
        icon={Building2}
      >
        <div className="company-dashboard">
          <section className="company-dashboard-overview" aria-label="Company overview">
            <div className="company-dashboard-overview__identity">
              <span className="company-dashboard-overview__logo"><Building2 size={29} aria-hidden="true" /></span>
              <div>
                <span>COMPANY OVERVIEW</span>
                <h2>{demoCompanyOverview.name}</h2>
                <p>{demoCompanyOverview.tagline}</p>
              </div>
            </div>
            <div className="company-dashboard-overview__facts">
              <div><span>Founded</span><strong>{demoCompanyOverview.foundedYear}</strong></div>
              <div><span>Directors</span><strong>{directors.length}</strong></div>
              <div><span>Total investment</span><strong>{formatCompactMoney(totalInvestment)}</strong></div>
            </div>
          </section>

          <CompanyMetricCards metrics={metrics} />

          <CompanyPanel
            title="Directors & investment overview"
            description="Illustrative ownership structure and director contributions."
            actions={(
              <button type="button" className="company-button" onClick={() => setEditor(makeDraft())}>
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
                    <h3>{demoCompanyOverview.name}</h3>
                    <strong>{formatCompactMoney(totalInvestment)} <small>total investment</small></strong>
                  </div>
                </article>

                {directors.length > 0 && (
                  <>
                    <svg className="company-dashboard-flow__connectors company-dashboard-flow__connectors--desktop" viewBox="0 0 1000 64" preserveAspectRatio="none" aria-hidden="true">
                      <line x1="500" y1="0" x2="500" y2="22" />
                      {directors.length > 1 && (
                        <line
                          x1={500 / directors.length}
                          y1="22"
                          x2={1000 - 500 / directors.length}
                          y2="22"
                        />
                      )}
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
                            <img src={director.portrait} alt={`${director.name} portrait`} />
                            <div>
                              <span className="company-dashboard-director__role">{director.designation}</span>
                              <h3>{director.name}</h3>
                            </div>
                            <div className="company-dashboard-director__actions">
                              <button type="button" onClick={() => setEditor(makeDraft(director))} aria-label={`Edit ${director.name}`}>
                                <Pencil size={15} aria-hidden="true" />
                              </button>
                              <button type="button" onClick={() => setDeleteTarget(director)} aria-label={`Delete ${director.name}`}>
                                <Trash2 size={15} aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                          <div className="company-dashboard-director__investment">
                            <span>Investment</span>
                            <strong>{formatCompactMoney(director.investment)}</strong>
                          </div>
                          <div className="company-dashboard-director__share">
                            <span>Investment share</span>
                            <strong>{investmentShare(director, totalInvestment)}%</strong>
                          </div>
                          <div className="company-dashboard-director__progress" aria-hidden="true">
                            <i style={{ width: `${totalInvestment > 0 ? (director.investment / totalInvestment) * 100 : 0}%`, backgroundColor: chartColors[index % chartColors.length] }} />
                          </div>
                        </article>
                      ))}
                    </div>
                  </>
                )}
                {directors.length === 0 && (
                  <div className="company-dashboard-flow__empty">
                    No directors added yet. Add a director to build the company ownership chart.
                  </div>
                )}
              </div>
            </div>
          </CompanyPanel>

          <div className="company-dashboard-charts">
            <CompanyPanel title="Investment share" description="Director contribution and share of total capital.">
              <div className="company-dashboard-chart-content company-dashboard-investment-chart">
                {directors.length > 0 ? (
                  <>
                    <div className="company-dashboard-donut">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={directors}
                            dataKey="investment"
                            nameKey="name"
                            innerRadius={66}
                            outerRadius={94}
                            paddingAngle={4}
                            stroke="none"
                          >
                            {directors.map((director, index) => (
                              <Cell key={director.id} fill={chartColors[index % chartColors.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={value => formatCompanyMoney(Number(value ?? 0))} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="company-dashboard-donut__center">
                        <span>Total investment</span>
                        <strong>{formatCompactMoney(totalInvestment)}</strong>
                      </div>
                    </div>
                    <ul className="company-dashboard-legend">
                      {directors.map((director, index) => (
                        <li key={director.id}>
                          <i style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                          <div><strong>{director.name}</strong><span>{formatCompactMoney(director.investment)}</span></div>
                          <b>{investmentShare(director, totalInvestment)}%</b>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="company-dashboard-chart-empty">Add a director to see the investment distribution.</p>
                )}
              </div>
            </CompanyPanel>

            <CompanyPanel title="Company growth" description="Illustrative monthly portfolio growth · ₹ lakh.">
              <div className="company-dashboard-chart-content company-dashboard-growth-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={demoCompanyGrowth} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#e9eef6" strokeDasharray="4 4" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#77879b', fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#77879b', fontSize: 11 }} tickFormatter={value => `${value}`} />
                    <Tooltip formatter={value => [`₹${Number(value ?? 0)} Lakh`, 'Growth']} />
                    <Bar dataKey="growth" fill="#326ed0" radius={[6, 6, 0, 0]} maxBarSize={34} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CompanyPanel>
          </div>
        </div>
      </CompanyPage>

      {editor && (
        <DirectorEditor
          draft={editor}
          onChange={setEditor}
          onClose={() => setEditor(null)}
          onSubmit={saveDirector}
        />
      )}
      {deleteTarget && (
        <div
          className="company-dashboard-dialog-backdrop"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) setDeleteTarget(null)
          }}
        >
          <section className="company-dashboard-dialog company-dashboard-dialog--confirm" role="dialog" aria-modal="true" aria-labelledby="company-director-delete-title">
            <header>
              <div><span>LOCAL DEMO DATA</span><h2 id="company-director-delete-title">Remove director?</h2></div>
              <button type="button" className="company-icon-button" onClick={() => setDeleteTarget(null)} aria-label="Close delete confirmation"><X size={18} /></button>
            </header>
            <p>Remove {deleteTarget.name} from this dashboard? This only changes the local demo view.</p>
            <footer>
              <button type="button" className="company-button--secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button
                type="button"
                className="company-button--danger"
                onClick={() => {
                  setDirectors(current => current.filter(director => director.id !== deleteTarget.id))
                  setDeleteTarget(null)
                }}
              >
                <Trash2 size={16} aria-hidden="true" /> Remove director
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}
