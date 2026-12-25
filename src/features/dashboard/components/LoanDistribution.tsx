import { useState } from 'react'
import { ChartPie } from 'lucide-react'
import type { DashboardSummary } from '../services/dashboardService'

const loanColors: Record<'blue' | 'green' | 'orange', string> = {
  blue: '#0782ff',
  green: '#05b95b',
  orange: '#ffac19',
}

type LoanType = { label: string; value: number; tone: 'blue' | 'green' | 'orange' }

function LoanDistribution({ data, loading }: { data?: DashboardSummary['loanDistribution']; loading?: boolean }) {
  const counts = data ?? { personal: 0, group: 0, business: 0 }
  const total = counts.personal + counts.group + counts.business
  const loanDistribution: LoanType[] = [
    { label: 'Personal Loan', value: total ? counts.personal / total * 100 : 0, tone: 'green' },
    { label: 'Group Loan', value: total ? counts.group / total * 100 : 0, tone: 'blue' },
    { label: 'Business Loan', value: total ? counts.business / total * 100 : 0, tone: 'orange' },
  ]
  const [selectedLabel, setSelectedLabel] = useState(loanDistribution[0].label)
  const selectedLoan = loanDistribution.find(loan => loan.label === selectedLabel) ?? loanDistribution[0]
  const chartBackground = loanDistribution.reduce<{ stops: string[]; total: number }>(
    (result, loan) => ({
      stops: [...result.stops, `${loanColors[loan.tone]} ${result.total}% ${result.total + loan.value}%`],
      total: result.total + loan.value,
    }),
    { stops: [], total: 0 },
  ).stops.join(', ')

  return (
    <article className="overview-card loan-card">
      <div className="overview-card__heading">
        <h2><ChartPie size={19} /> Loan Distribution</h2>
      </div>
      {total === 0 ? (
        <div className="chart-empty" role="status">{loading ? 'Loading loans…' : 'No loans to display'}</div>
      ) : (
        <div className="loan-card__body">
          <div
            className="loan-donut"
            style={{ background: `conic-gradient(${chartBackground})` }}
            aria-label={`Loan distribution. ${Math.round(selectedLoan.value)}% ${selectedLoan.label} selected.`}
          >
            <div><strong>{Math.round(selectedLoan.value)}%</strong><span>{selectedLoan.label}</span></div>
          </div>
          <div className="loan-legend" aria-label="Select loan type">
            {loanDistribution.map((loan) => (
              <button
                className={`loan-legend__item${selectedLoan.label === loan.label ? ' loan-legend__item--selected' : ''}`}
                type="button"
                key={loan.label}
                onClick={() => setSelectedLabel(loan.label)}
                aria-pressed={selectedLoan.label === loan.label}
              >
                <i className="legend-dot" style={{ backgroundColor: loanColors[loan.tone] }} />
                <span>{loan.label}<strong>{Math.round(loan.value)}%</strong></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  )
}

export default LoanDistribution
