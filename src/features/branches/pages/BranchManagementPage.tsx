import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Building2, Check, CircleAlert, LoaderCircle, Plus, RotateCcw, Search } from 'lucide-react'
import branchService, { type BranchRecord } from '../services/branchService'
import BranchPerformancePage from './BranchPerformancePage'
import '../styles/branch-management.css'

type FormState = { code: string; name: string }
const emptyForm = (): FormState => ({ code: '', name: '' })

function BranchDirectoryPage() {
  const [branches, setBranches] = useState<BranchRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<BranchRecord | null>(null)
  const [deleteError, setDeleteError] = useState('')

  const loadBranches = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setError('')
    try {
      const data = await branchService.list(signal)
      if (!signal?.aborted) setBranches(data)
    } catch (requestError) {
      if (!signal?.aborted) {
        setError(requestError instanceof Error ? requestError.message : 'Could not load branches.')
      }
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    branchService.list(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setBranches(data)
      })
      .catch(requestError => {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : 'Could not load branches.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  const operationalBranches = useMemo(() => branches.filter(branch => !branch.is_default), [branches])
  const filteredBranches = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return operationalBranches.filter(branch => {
      const matchesStatus = statusFilter === 'all'
        || (statusFilter === 'active' ? branch.is_active : !branch.is_active)
      const matchesQuery = !normalizedQuery
        || `${branch.name} ${branch.code} ${branch.is_default ? 'default' : ''} ${branch.is_active ? 'active' : 'inactive'}`
          .toLowerCase()
          .includes(normalizedQuery)
      return matchesStatus && matchesQuery
    })
  }, [operationalBranches, query, statusFilter])
  const activeCount = operationalBranches.filter(branch => branch.is_active).length
  const defaultBranch = branches.find(branch => branch.is_default)

  function resetForm() {
    setForm(emptyForm())
    setEditingId(null)
  }

  function startEdit(branch: BranchRecord) {
    setEditingId(branch.id)
    setForm({ code: branch.code, name: branch.name })
    setError('')
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (editingId) {
        await branchService.update(editingId, form)
        setNotice('Branch details updated.')
      } else {
        await branchService.create(form)
        setNotice('Branch created.')
      }
      resetForm()
      await loadBranches()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save this branch.')
    } finally {
      setSaving(false)
    }
  }

  async function setActive(branch: BranchRecord, isActive: boolean) {
    if (!isActive) {
      setDeleteTarget(branch)
      setDeleteError('')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (isActive) await branchService.update(branch.id, { is_active: true })
      else await branchService.delete(branch.id)
      setNotice(isActive ? `${branch.name} reactivated.` : `${branch.name} deleted (deactivated).`)
      await loadBranches()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not update this branch.')
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setSaving(true)
    setDeleteError('')
    try {
      await branchService.delete(deleteTarget.id)
      setNotice(`${deleteTarget.name} deleted (deactivated).`)
      setDeleteTarget(null)
      await loadBranches()
    } catch (requestError) {
      setDeleteError(requestError instanceof Error ? requestError.message : 'Could not delete this branch.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="branch-page">
      <header className="branch-page__header">
        <div>
          <p>ORGANIZATION</p>
          <h1>All branches</h1>
          <span>View, create, edit, or deactivate operational branches. Microfinance stays the permanent root.</span>
        </div>
        <div className="branch-page__header-actions">
          <button className="branch-button branch-button--primary" type="button" onClick={() => {
            resetForm()
            document.getElementById('branch-create-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }}>
            <Plus size={15} /> Create branch
          </button>
          <span className="branch-page__tag"><Building2 size={15} /> LIVE BRANCH DATA</span>
        </div>
      </header>

      {error && <div className="branch-alert branch-alert--error" role="alert"><CircleAlert size={16} /><span>{error}</span><button type="button" onClick={() => void loadBranches()}>Retry</button></div>}
      {notice && <div className="branch-alert branch-alert--success" role="status"><Check size={16} /><span>{notice}</span></div>}

      <section className="branch-summary" aria-label="Branch summary">
        <article><span>Total branches</span><strong>{operationalBranches.length}</strong></article>
        <article><span>Active branches</span><strong>{activeCount}</strong></article>
        <article><span>Default branch</span><strong>{defaultBranch?.name ?? (loading ? 'Loading…' : 'Not set')}</strong></article>
      </section>

      <section className="branch-card">
        <header className="branch-card__header">
          <div><h2>{editingId ? 'Edit branch' : 'Add branch'}</h2><p>{editingId ? 'Update its code or name.' : 'New branches are added as non-default branches.'}</p></div>
        </header>
        <form id="branch-create-form" className="branch-form" onSubmit={submit}>
          <label>Branch code
            <input required minLength={1} maxLength={30} pattern="[A-Za-z0-9][A-Za-z0-9_-]*"
              title="Start with a letter or number; then use letters, numbers, hyphens, or underscores."
              value={form.code} onChange={event => setForm(current => ({ ...current, code: event.target.value }))} />
          </label>
          <label>Branch name
            <input required minLength={1} maxLength={150} value={form.name}
              onChange={event => setForm(current => ({ ...current, name: event.target.value }))} />
          </label>
          <div className="branch-form__actions">
            <button className="branch-button branch-button--primary" disabled={saving} type="submit">
              {saving ? <LoaderCircle size={15} className="branch-spinner" /> : <Plus size={15} />}
              {editingId ? 'Save changes' : 'Create branch'}
            </button>
            {editingId && <button className="branch-button" disabled={saving} type="button" onClick={resetForm}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="branch-card branch-card--list">
        <header className="branch-card__header branch-card__header--list">
          <div><h2>All branches</h2><p>{filteredBranches.length} matching · {activeCount} active</p></div>
          <div className="branch-card__filters">
            <label className="branch-filter"><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value as typeof statusFilter)}><option value="all">All branches</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
            <label className="branch-search"><Search size={15} /><input type="search" aria-label="Search branches" placeholder="Search name or code" value={query} onChange={event => setQuery(event.target.value)} /></label>
          </div>
        </header>
        {loading ? <div className="branch-state" role="status"><LoaderCircle size={18} className="branch-spinner" /> Loading branches…</div>
          : filteredBranches.length === 0 ? <div className="branch-state"><Building2 size={22} /><strong>{operationalBranches.length ? 'No matching branches' : 'No branches yet'}</strong><span>{operationalBranches.length ? 'Try another name or code.' : 'Create a branch using the form above. Microfinance root is not listed here.'}</span></div>
            : <div className="branch-table-scroll"><table className="branch-table">
              <thead><tr><th>Branch</th><th>Code</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{filteredBranches.map(branch => <tr key={branch.id}>
                <td><strong>{branch.name}</strong><small>Created {new Date(branch.created_at).toLocaleDateString()}</small></td>
                <td><code>{branch.code}</code></td>
                <td><span className={`branch-status ${branch.is_active ? 'branch-status--active' : 'branch-status--inactive'}`}>{branch.is_active ? 'Active' : 'Inactive'}</span></td>
                <td className="branch-actions">
                  <button type="button" disabled={saving} onClick={() => startEdit(branch)}>Edit</button>
                  {branch.is_active && <button className="branch-actions__danger" type="button" disabled={saving} onClick={() => void setActive(branch, false)}>Delete</button>}
                  {!branch.is_active && <button type="button" disabled={saving} onClick={() => void setActive(branch, true)}><RotateCcw size={13} /> Reactivate</button>}
                </td>
              </tr>)}</tbody>
            </table></div>}
      </section>
      <p className="branch-page__note">Microfinance is the permanent root branch and cannot be renamed, deactivated, or deleted. Other deactivated branches remain available for historical records.</p>
      {deleteTarget && (
        <div
          className="branch-confirm-backdrop"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !saving) {
              setDeleteTarget(null)
              setDeleteError('')
            }
          }}
        >
          <section
            className="branch-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="branch-confirm-title"
            aria-describedby="branch-confirm-description"
          >
            <div className="branch-confirm-dialog__body">
              <span className="branch-confirm-dialog__icon"><CircleAlert size={20} /></span>
              <div>
                <h2 id="branch-confirm-title">Deactivate {deleteTarget.name}?</h2>
                <p id="branch-confirm-description">This branch will no longer be available for new assignments. Existing records will be kept.</p>
              </div>
            </div>
            {deleteError && <p className="branch-confirm-dialog__error" role="alert">{deleteError}</p>}
            <footer>
              <button
                className="branch-confirm-dialog__cancel"
                type="button"
                disabled={saving}
                autoFocus
                onClick={() => {
                  setDeleteTarget(null)
                  setDeleteError('')
                }}
              >
                Cancel
              </button>
              <button
                className="branch-confirm-dialog__delete"
                type="button"
                disabled={saving}
                onClick={() => void confirmDelete()}
              >
                {saving ? <LoaderCircle size={15} className="branch-spinner" /> : null}
                Deactivate branch
              </button>
            </footer>
          </section>
        </div>
      )}
    </section>
  )
}

export default function BranchManagementPage({
  activePage = 'All branches',
  onNavigate,
}: {
  activePage?: string
  onNavigate: (page: string) => void
}) {
  return activePage === 'Branch performance'
    ? <BranchPerformancePage onNavigate={onNavigate} />
    : <BranchDirectoryPage />
}
