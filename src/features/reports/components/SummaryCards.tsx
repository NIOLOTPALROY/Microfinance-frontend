import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import './report-components.css'

export type ReportSummaryCard = {
  label: string
  value: string | number
  detail?: string
  icon?: LucideIcon
  tone?: 'blue' | 'green' | 'orange' | 'red' | 'purple'
}

type Props = {
  cards: ReportSummaryCard[]
  renderValue?: (value: string | number) => ReactNode
}

export default function SummaryCards({ cards, renderValue }: Props) {
  return (
    <section className="reports-summary-cards" aria-label="Report summary">
      {cards.map(({ label, value, detail, icon: Icon, tone = 'blue' }) => (
        <article className={`reports-summary-card reports-summary-card--${tone}`} key={label}>
          <div className="reports-summary-card__top">
            <span>{label}</span>
            {Icon && <i><Icon size={16} aria-hidden="true" /></i>}
          </div>
          <strong>{renderValue ? renderValue(value) : value}</strong>
          {detail && <small>{detail}</small>}
        </article>
      ))}
    </section>
  )
}
