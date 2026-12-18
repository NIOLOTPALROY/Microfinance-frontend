import { useEffect, type ComponentType, type FormEvent, type ReactNode } from 'react'
import { CircleAlert, ReceiptText, ShieldCheck, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { expenseNavigation } from '../data/expenseNavigation'

export type ExpenseTableColumn = { key: string; label: string }
export type ExpenseTableRow = { id: string; [key: string]: ReactNode }

export function ExpensePage({ title, description, actions, children }: {
  title: string
  description: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <main className="expense-page">
      <nav className="expense-workspace-nav" aria-label="Finance Management">
        {expenseNavigation.map(({ label, path }) => (
          <NavLink key={path} to={path} end className={({ isActive }) => isActive ? 'is-active' : ''}>
            {label}
          </NavLink>
        ))}
      </nav>
      <header className="expense-page__header">
        <div><span className="expense-page__eyebrow">FINANCE MANAGEMENT</span><h1>{title}</h1><p>{description}</p></div>
        {actions && <div className="expense-page__actions">{actions}</div>}
      </header>
      <div className="expense-demo-banner" role="note">
        <ShieldCheck size={19} aria-hidden="true" />
        <span><strong>DEMO PREVIEW</strong> — Expense records use frontend demo data. Changes stay in local module state and are not saved to the server.</span>
      </div>
      <div className="expense-page__content">{children}</div>
    </main>
  )
}

export type ExpenseMetric = {
  label: string
  value: string
  detail: string
  icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }>
  tone?: 'blue' | 'green' | 'amber' | 'violet' | 'red'
}

export function ExpenseMetricCards({ metrics }: { metrics: ExpenseMetric[] }) {
  return (
    <section className={`expense-metrics${metrics.length === 1 ? ' expense-metrics--single' : ''}`} aria-label="Expense dashboard summary">
      {metrics.map(({ label, value, detail, icon: Icon, tone = 'blue' }) => (
        <article className={`expense-metric expense-metric--${tone}`} key={label}>
          <div className="expense-metric__top"><span>{label}</span><i><Icon size={20} aria-hidden={true} /></i></div>
          <strong>{value}</strong><small>{detail}</small>
        </article>
      ))}
    </section>
  )
}

export function ExpensePanel({ title, description, actions, children }: {
  title: string
  description?: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="expense-panel">
      <header className="expense-panel__header"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{actions}</header>
      {children}
    </section>
  )
}

export function ExpenseTable({ columns, rows, emptyMessage }: {
  columns: ExpenseTableColumn[]
  rows: ExpenseTableRow[]
  emptyMessage: string
}) {
  return (
    <div className="expense-table-scroll">
      <table className="expense-table">
        <thead><tr>{columns.map(column => <th scope="col" key={column.key}>{column.label}</th>)}</tr></thead>
        <tbody>
          {rows.length ? rows.map(row => <tr key={row.id}>{columns.map(column => <td key={column.key}>{row[column.key] ?? '—'}</td>)}</tr>) : (
            <tr><td className="expense-table__empty" colSpan={columns.length}>
              <ReceiptText size={24} aria-hidden="true" /><strong>Nothing to display</strong><small>{emptyMessage}</small>
            </td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function ExpenseStatus({ children, tone = 'neutral' }: {
  children: ReactNode
  tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue'
}) {
  return <span className={`expense-status expense-status--${tone}`}>{children}</span>
}

export function ExpenseNotice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warning' }) {
  return <div className={`expense-notice expense-notice--${tone}`} role="note"><CircleAlert size={19} aria-hidden="true" /><span>{children}</span></div>
}

export function ExpenseErrorState({ message, children }: { message: string; children?: ReactNode }) {
  return <div className="expense-error-state" role="alert">
    <CircleAlert size={18} aria-hidden="true" />
    <div><strong>Unable to open this expense view</strong><p>{message}</p></div>
    {children}
  </div>
}

export function ExpenseField({ label, value, onChange, type = 'text', placeholder, required = false, min, options, multiline = false, disabled = false }: {
  label: string
  value?: string
  onChange?: (value: string) => void
  type?: string
  placeholder?: string
  required?: boolean
  min?: string
  options?: string[]
  multiline?: boolean
  disabled?: boolean
}) {
  const fileInput = type === 'file'
  return (
    <label className="expense-field">
      <span>{label}{required && <i aria-hidden="true"> *</i>}</span>
      {options
        ? <select value={value ?? ''} onChange={event => onChange?.(event.target.value)} required={required} disabled={disabled}>
            <option value="">Select</option>{options.map(option => <option key={option}>{option}</option>)}
          </select>
        : multiline
          ? <textarea value={value} onChange={event => onChange?.(event.target.value)} placeholder={placeholder} rows={3} disabled={disabled} />
          : <input type={type} {...(fileInput ? {} : { value })} onChange={event => onChange?.(fileInput ? event.target.files?.[0]?.name ?? '' : event.target.value)} placeholder={placeholder} required={required} min={min} disabled={disabled} />}
    </label>
  )
}

export function ExpenseDialog({ open, title, description, onClose, children, footer }: {
  open: boolean
  title: string
  description: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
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

  function preventSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  return (
    <div className="expense-dialog-backdrop">
      <section className="expense-dialog" role="dialog" aria-modal="true" aria-labelledby="expense-dialog-title">
        <header className="expense-dialog__header"><div><span>FINANCE MANAGEMENT · DEMO</span><h2 id="expense-dialog-title">{title}</h2></div><button type="button" className="expense-icon-button" onClick={onClose} aria-label="Close dialog"><X size={18} /></button></header>
        <p className="expense-dialog__description">{description}</p>
        <form onSubmit={preventSubmit}>
          <div className="expense-dialog__fields">{children}</div>
          <footer className="expense-dialog__footer">
            {footer ?? <>
              <button type="button" className="expense-button expense-button--secondary" onClick={onClose}>Close</button>
              <button type="submit" className="expense-button" disabled title="Saving is unavailable until backend integration">Save · Awaiting integration</button>
            </>}
          </footer>
        </form>
      </section>
    </div>
  )
}

export function ExpenseConfirmDialog({ open, title, description, onCancel, onConfirm }: {
  open: boolean
  title: string
  description: string
  onCancel: () => void
  onConfirm: () => void
}) {
  if (!open) return null
  return (
    <div className="expense-dialog-backdrop expense-dialog-backdrop--confirm">
      <section className="expense-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="expense-confirm-title">
        <h2 id="expense-confirm-title">{title}</h2><p>{description}</p>
        <footer><button type="button" className="expense-button expense-button--secondary" onClick={onCancel}>Continue editing</button><button type="button" className="expense-button expense-button--danger" onClick={onConfirm}>Discard preview</button></footer>
      </section>
    </div>
  )
}
