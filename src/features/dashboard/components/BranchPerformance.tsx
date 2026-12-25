import { ArrowRight, Building2 } from 'lucide-react'

type BranchPerformanceProps = {
  onViewDetails: () => void
  branches?: Array<{ name: string; amount: number }>
  loading?: boolean
}

function BranchPerformance({ onViewDetails, branches = [], loading }: BranchPerformanceProps) {
  const maxAmount = Math.max(1, ...branches.map(({ amount }) => amount))
  const colors = ['blue', 'green', 'purple', 'orange'] as const

  return (
    <article className="overview-card branch-performance-card" id="branch-performance">
      <div className="overview-card__heading">
        <h2><Building2 size={19} /> Branch Performance</h2>
        <button className="text-link" type="button" onClick={onViewDetails}>View Details <ArrowRight size={14} /></button>
      </div>
      <div className="branch-chart" role="img" aria-label="Branch performance chart in lakhs">
        {loading && <small>Loading branch totals…</small>}
        {!loading && !branches.length && <small>No disbursed loans yet.</small>}
        {!loading && branches.map(({ name, amount }, index) => {
          const color = colors[index % colors.length]
          return (
            <div className="branch-column" key={name}>
              <strong>₹{amount >= 1_00_000 ? `${(amount / 1_00_000).toFixed(2)}L` : amount.toLocaleString('en-IN')}</strong>
              <span
                className={`branch-column__bar branch-column__bar--${color}`}
                style={{ height: `${(amount / maxAmount) * 78}%` }}
              />
              <small>{name}</small>
            </div>
          )
        })}
      </div>
    </article>
  )
}

export default BranchPerformance
