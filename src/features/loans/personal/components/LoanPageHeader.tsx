import type { ReactNode } from 'react'

export function LoanPageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <header className="loan-page-header">
      <div>
        {eyebrow && <p>{eyebrow}</p>}
        <h1>{title}</h1>
        <span>{description}</span>
      </div>
      {action}
    </header>
  )
}

export function LoanStatusBadge({ status }: { status: string }) {
  const tone = status.toLowerCase().replaceAll(' ', '-')
  return <span className={`loan-status loan-status--${tone}`}>{status}</span>
}
