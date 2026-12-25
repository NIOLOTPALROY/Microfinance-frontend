import { ArrowUpRight, BarChart3, Calculator, FileText, UserPlus, Zap } from 'lucide-react'

const actions = [
  { label: 'Add Member', icon: UserPlus, tone: 'blue', target: 'Register Member' },
  { label: 'Apply Loan', icon: FileText, tone: 'green', target: 'New Loan Application' },
  { label: 'Loan Calculator', icon: Calculator, tone: 'orange', target: 'Loan Calculator' },
  { label: 'View Reports', icon: BarChart3, tone: 'purple', target: 'Loan Reports' },
]

type QuickActionsProps = {
  onNavigate: (label: string) => void
}

function QuickActions({ onNavigate }: QuickActionsProps) {
  return (
    <article className="overview-card quick-card">
      <div className="overview-card__heading"><h2><Zap className="quick-bolt" size={19} /> Quick Actions</h2></div>
      <div className="quick-grid">
        {actions.map(({ label, icon: Icon, tone, target }) => (
          <button
            type="button"
            className={`quick-action quick-action--${tone}`}
            key={label}
            onClick={() => onNavigate(target)}
          >
            <Icon size={18} strokeWidth={2} />
            <strong>{label}</strong>
            <ArrowUpRight className="quick-action__arrow" size={15} />
          </button>
        ))}
      </div>
    </article>
  )
}

export default QuickActions
