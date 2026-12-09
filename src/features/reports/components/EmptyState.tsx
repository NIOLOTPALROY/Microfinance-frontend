import { FileSearch } from 'lucide-react'
import './report-components.css'

type Props = {
  title?: string
  description?: string
  action?: { label: string; onClick: () => void }
}

export default function EmptyState({
  title = 'No report data found',
  description = 'Try changing the filters or date range.',
  action,
}: Props) {
  return (
    <div className="reports-empty-state" role="status">
      <span><FileSearch size={22} aria-hidden="true" /></span>
      <strong>{title}</strong>
      <p>{description}</p>
      {action && <button type="button" onClick={action.onClick}>{action.label}</button>}
    </div>
  )
}
