import './report-components.css'

type Props = {
  summaryCards?: number
  rows?: number
  columns?: number
}

export default function LoadingSkeleton({ summaryCards = 4, rows = 7, columns = 6 }: Props) {
  return (
    <div className="reports-loading" role="status" aria-label="Loading report">
      <span className="reports-sr-only">Loading report data</span>
      <div className="reports-loading__summary" aria-hidden="true">
        {Array.from({ length: summaryCards }, (_, index) => <i key={index} />)}
      </div>
      <div className="reports-loading__table" aria-hidden="true">
        {Array.from({ length: rows }, (_, row) => <div key={row}>
          {Array.from({ length: columns }, (_, column) => <i key={column} />)}
        </div>)}
      </div>
    </div>
  )
}
