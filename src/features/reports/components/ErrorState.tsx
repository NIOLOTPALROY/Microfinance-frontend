import { AlertCircle, RefreshCw } from 'lucide-react'
import './report-components.css'

type Props = {
  message: string
  onRetry: () => void
}

export default function ErrorState({ message, onRetry }: Props) {
  return (
    <div className="reports-error-state" role="alert">
      <AlertCircle size={23} aria-hidden="true" />
      <strong>Unable to load this report</strong>
      <p>{message}</p>
      <button type="button" onClick={onRetry}><RefreshCw size={14} /> Try again</button>
    </div>
  )
}
