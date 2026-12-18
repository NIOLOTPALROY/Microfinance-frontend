import { useEffect, type FormEvent, type ReactNode } from 'react'
import { Building2, CircleAlert, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type CompanyTableColumn = { key: string; label: string }
export type CompanyTableRow = { id: string; [key: string]: ReactNode }

type CompanyPageProps = {
  title: string
  description: string
  icon?: LucideIcon
  actions?: ReactNode
  children: ReactNode
}

export function CompanyPage({ title, description, icon: Icon = Building2, actions, children }: CompanyPageProps) {
  return (
    <main className="company-page">
      <header className="company-page__header">
        <div className="company-page__title">
          <span className="company-page__eyebrow">COMPANY MANAGEMENT</span>
          <div className="company-page__title-row">
            <span className="company-page__title-icon"><Icon size={20} aria-hidden="true" /></span>
            <h1>{title}</h1>
          </div>
          <p>{description}</p>
        </div>
        {actions && <div className="company-page__actions">{actions}</div>}
      </header>
      <div className="company-page__content">{children}</div>
    </main>
  )
}

export type CompanyMetric = {
  label: string
  value: string
  detail: string
  icon: LucideIcon
  tone?: 'blue' | 'green' | 'amber' | 'violet'
}

export function CompanyMetricCards({ metrics }: { metrics: CompanyMetric[] }) {
  return (
    <section className="company-metrics" aria-label="Company management summary">
      {metrics.map(({ label, value, detail, icon: Icon, tone = 'blue' }) => (
        <article className={`company-metric company-metric--${tone}`} key={label}>
          <div className="company-metric__top"><span>{label}</span><i><Icon size={17} aria-hidden="true" /></i></div>
          <strong>{value}</strong>
          <small>{detail}</small>
        </article>
      ))}
    </section>
  )
}

export function CompanyPanel({ title, description, actions, children }: {
  title: string
  description?: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="company-panel">
      <header className="company-panel__header">
        <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
        {actions && <div className="company-panel__actions">{actions}</div>}
      </header>
      {children}
    </section>
  )
}

export function CompanyTable({ columns, rows, emptyMessage }: {
  columns: CompanyTableColumn[]
  rows: CompanyTableRow[]
  emptyMessage: string
}) {
  return (
    <div className="company-table-scroll">
      <table className="company-table">
        <thead><tr>{columns.map(column => <th key={column.key} scope="col">{column.label}</th>)}</tr></thead>
        <tbody>
          {rows.length ? rows.map(row => (
            <tr key={row.id}>{columns.map(column => <td key={column.key}>{row[column.key] ?? '—'}</td>)}</tr>
          )) : (
            <tr><td className="company-table__empty" colSpan={columns.length}>
              <span><CircleAlert size={18} aria-hidden="true" /></span>
              <strong>No records to display</strong>
              <small>{emptyMessage}</small>
            </td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function CompanyStatusBadge({ children, tone = 'neutral' }: {
  children: ReactNode
  tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue'
}) {
  return <span className={`company-status company-status--${tone}`}>{children}</span>
}

export function CompanyNotice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warning' }) {
  return <div className={`company-notice company-notice--${tone}`} role="note"><CircleAlert size={16} aria-hidden="true" /><span>{children}</span></div>
}

export function CompanyField({
  label,
  type = 'text',
  placeholder,
  required = false,
  multiline = false,
  value,
  onChange,
  options,
  disabled = false,
}: {
  label: string
  type?: string
  placeholder?: string
  required?: boolean
  multiline?: boolean
  value: string
  onChange: (value: string) => void
  options?: string[]
  disabled?: boolean
}) {
  return (
    <label className="company-field">
      <span>{label}{required && <i aria-hidden="true"> *</i>}</span>
      {multiline
        ? <textarea placeholder={placeholder} required={required} rows={3} value={value} onChange={event => onChange(event.target.value)} disabled={disabled} />
        : options
          ? <select required={required} value={value} onChange={event => onChange(event.target.value)} disabled={disabled}>
              <option value="">Select</option>
              {options.map(option => <option key={option}>{option}</option>)}
            </select>
          : <input type={type} placeholder={placeholder} required={required} value={value} onChange={event => onChange(event.target.value)} disabled={disabled} />}
    </label>
  )
}

export function CompanyActionDialog({
  open,
  title,
  description,
  onClose,
  onSubmit,
  actionLabel = 'Save',
  isSubmitting = false,
  error,
  children,
}: {
  open: boolean
  title: string
  description: string
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  actionLabel?: string
  isSubmitting?: boolean
  error?: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="company-dialog-backdrop">
      <section className="company-dialog" role="dialog" aria-modal="true" aria-labelledby="company-dialog-title">
        <header className="company-dialog__header">
          <div><span>COMPANY MANAGEMENT</span><h2 id="company-dialog-title">{title}</h2></div>
          <button type="button" className="company-icon-button" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
        </header>
        <p className="company-dialog__description">{description}</p>
        <form onSubmit={onSubmit}>
          <div className="company-dialog__fields">{children}</div>
          {error && <CompanyNotice tone="warning">{error}</CompanyNotice>}
          <footer className="company-dialog__footer">
            <button type="button" className="company-button company-button--secondary" onClick={onClose}>Close</button>
            <button type="submit" className="company-button" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : actionLabel}</button>
          </footer>
        </form>
      </section>
    </div>
  )
}
