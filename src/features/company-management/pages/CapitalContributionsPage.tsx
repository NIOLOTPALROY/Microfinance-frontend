import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Banknote, FilePlus2, Plus, Search, ShieldCheck } from 'lucide-react'
import {
  CompanyActionDialog,
  CompanyField,
  CompanyMetricCards,
  CompanyNotice,
  CompanyPage,
  CompanyStatusBadge,
  CompanyTable,
  type CompanyTableRow,
} from '../components/CompanyUI'
import { companyManagementApi } from '../services/companyManagementApi'
import type { CapitalContribution, CapitalContributionInput, CompanyDirector, VerificationStatus } from '../types'
import { formatCompanyMoney } from '../utils/formatCompanyMoney'
import { notifyError, notifySuccess } from '../../../services/notifications'

const emptyDraft: CapitalContributionInput = {
  directorId: '',
  amount: '',
  contributionDate: '',
  contributionType: 'Share capital',
  bankTransactionReference: '',
  paymentMethod: 'Bank transfer',
  supportingDocumentReference: '',
  remarks: '',
}

function statusTone(status: VerificationStatus) {
  if (status === 'Verified') return 'green'
  if (status === 'Rejected') return 'red'
  return 'amber'
}

export default function CapitalContributionsPage() {
  const [query, setQuery] = useState('')
  const [verificationFilter, setVerificationFilter] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [contributions, setContributions] = useState<CapitalContribution[]>([])
  const [directors, setDirectors] = useState<CompanyDirector[]>([])
  const [draft, setDraft] = useState<CapitalContributionInput>(emptyDraft)
  const [reviewTarget, setReviewTarget] = useState<CapitalContribution | null>(null)
  const [reviewStatus, setReviewStatus] = useState<Exclude<VerificationStatus, 'Pending'>>('Verified')
  const [reviewRemarks, setReviewRemarks] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setError('')
    try {
      const [contributionRows, directorRows] = await Promise.all([
        companyManagementApi.listCapitalContributions(signal),
        companyManagementApi.listDirectors(signal),
      ])
      setContributions(contributionRows)
      setDirectors(directorRows)
    } catch (loadError) {
      if (loadError instanceof Error && loadError.name === 'CanceledError') return
      setError(loadError instanceof Error ? loadError.message : 'Unable to load capital contribution records.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void loadData(controller.signal)
    })
    return () => controller.abort()
  }, [loadData])

  const filteredContributions = useMemo(() => contributions.filter(contribution => {
    const matchesText = `${contribution.directorName} ${contribution.directorId} ${contribution.bankTransactionReference}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
    return matchesText && (!verificationFilter || contribution.verificationStatus === verificationFilter)
  }), [contributions, query, verificationFilter])
  const verified = contributions.filter(item => item.verificationStatus === 'Verified')
  const verifiedTotal = verified.reduce((sum, item) => sum + Number(item.amount), 0)
  const pendingCount = contributions.filter(item => item.verificationStatus === 'Pending').length

  const rows: CompanyTableRow[] = filteredContributions.map(contribution => ({
    id: contribution.id,
    director: <span className="company-person"><i><Banknote size={15} aria-hidden="true" /></i><b>{contribution.directorName}</b></span>,
    amount: <strong>{formatCompanyMoney(contribution.amount)}</strong>,
    date: contribution.contributionDate,
    type: contribution.contributionType,
    reference: contribution.bankTransactionReference,
    method: contribution.paymentMethod,
    document: contribution.supportingDocumentReference ?? 'Not provided',
    verification: <CompanyStatusBadge tone={statusTone(contribution.verificationStatus)}>{contribution.verificationStatus}</CompanyStatusBadge>,
    remarks: contribution.remarks ?? '—',
    actions: contribution.verificationStatus === 'Pending'
      ? <button type="button" className="company-text-button" onClick={() => {
          setReviewTarget(contribution)
          setReviewStatus('Verified')
          setReviewRemarks('')
        }}>Review</button>
      : <span>{contribution.verifiedBy ? `Reviewed by ${contribution.verifiedBy}` : 'Reviewed'}</span>,
  }))

  async function submitContribution(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    try {
      await companyManagementApi.createCapitalContribution({
        ...draft,
        amount: draft.amount.trim(),
        bankTransactionReference: draft.bankTransactionReference.trim(),
        supportingDocumentReference: draft.supportingDocumentReference?.trim() || undefined,
        remarks: draft.remarks?.trim() || undefined,
      })
      setIsAdding(false)
      setDraft(emptyDraft)
      notifySuccess('Contribution recorded and submitted for verification.')
      await loadData()
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Unable to record the contribution.'
      setError(message)
      notifyError(message)
    } finally {
      setIsSaving(false)
    }
  }

  async function submitVerification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reviewTarget) return
    setIsSaving(true)
    setError('')
    try {
      await companyManagementApi.verifyCapitalContribution(reviewTarget.id, {
        status: reviewStatus,
        remarks: reviewRemarks.trim(),
      })
      setReviewTarget(null)
      notifySuccess(`Contribution ${reviewStatus.toLowerCase()}.`)
      await loadData()
    } catch (reviewError) {
      const message = reviewError instanceof Error ? reviewError.message : 'Unable to review the contribution.'
      setError(message)
      notifyError(message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <CompanyPage
      title="Capital Contributions"
      description="Track capital contributions separately from share ownership. Contribution amounts never determine shareholding automatically."
      icon={Banknote}
      actions={<button type="button" className="company-button" onClick={() => {
        setError('')
        setDraft(emptyDraft)
        setIsAdding(true)
      }}><Plus size={16} /> Record contribution</button>}
    >
      {error && <CompanyNotice tone="warning">{error} <button type="button" onClick={() => void loadData()}>Retry</button></CompanyNotice>}
      <CompanyMetricCards metrics={[
        { label: 'Verified contributions', value: formatCompanyMoney(verifiedTotal), detail: `${verified.length} verified records`, icon: Banknote, tone: 'green' },
        { label: 'Pending verification', value: String(pendingCount), detail: 'Awaiting administrator review', icon: ShieldCheck, tone: 'amber' },
        { label: 'Shareholding impact', value: 'None inferred', detail: 'Equity is managed separately', icon: FilePlus2, tone: 'violet' },
      ]} />
      <section className="company-toolbar" aria-label="Capital contribution filters">
        <label className="company-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search director, ID, or transaction reference" aria-label="Search contributions" /></label>
        <label className="company-filter"><span>Verification</span><select value={verificationFilter} onChange={event => setVerificationFilter(event.target.value)}><option value="">All statuses</option><option value="Pending">Pending</option><option value="Verified">Verified</option><option value="Rejected">Rejected</option></select></label>
        <span className="company-result-count">{isLoading ? 'Loading…' : `${filteredContributions.length} records`}</span>
      </section>
      <CompanyTable
        columns={[
          { key: 'director', label: 'Director' },
          { key: 'amount', label: 'Contribution' },
          { key: 'date', label: 'Date' },
          { key: 'type', label: 'Type' },
          { key: 'reference', label: 'Bank reference' },
          { key: 'method', label: 'Payment method' },
          { key: 'document', label: 'Document reference' },
          { key: 'verification', label: 'Verification' },
          { key: 'remarks', label: 'Remarks' },
          { key: 'actions', label: 'Actions' },
        ]}
        rows={rows}
        emptyMessage={isLoading ? 'Loading persisted contribution records.' : 'No contribution records match these filters.'}
      />

      <CompanyActionDialog
        open={isAdding}
        title="Record capital contribution"
        description="New records remain pending until reviewed. A bank transaction reference is required."
        onClose={() => setIsAdding(false)}
        onSubmit={submitContribution}
        actionLabel="Submit contribution"
        isSubmitting={isSaving}
        error={error}
      >
        <label className="company-field">
          <span>Director *</span>
          <select required value={draft.directorId} onChange={event => setDraft(current => ({ ...current, directorId: event.target.value }))}>
            <option value="">Select director</option>
            {directors.map(director => <option value={director.id} key={director.id}>{director.name}</option>)}
          </select>
        </label>
        <CompanyField label="Contribution amount (INR)" type="number" required value={draft.amount} onChange={value => setDraft(current => ({ ...current, amount: value }))} />
        <CompanyField label="Contribution date" type="date" required value={draft.contributionDate} onChange={value => setDraft(current => ({ ...current, contributionDate: value }))} />
        <CompanyField label="Contribution type" value={draft.contributionType} onChange={value => setDraft(current => ({ ...current, contributionType: value as CapitalContributionInput['contributionType'] }))} options={['Share capital', 'Other legally approved category']} />
        <CompanyField label="Bank transaction reference" required value={draft.bankTransactionReference} onChange={value => setDraft(current => ({ ...current, bankTransactionReference: value }))} />
        <CompanyField label="Payment method" value={draft.paymentMethod} onChange={value => setDraft(current => ({ ...current, paymentMethod: value as CapitalContributionInput['paymentMethod'] }))} options={['Bank transfer', 'Cheque', 'Other approved method']} />
        <CompanyField label="Supporting document reference" value={draft.supportingDocumentReference ?? ''} onChange={value => setDraft(current => ({ ...current, supportingDocumentReference: value }))} />
        <CompanyField label="Remarks" multiline value={draft.remarks ?? ''} onChange={value => setDraft(current => ({ ...current, remarks: value }))} />
      </CompanyActionDialog>

      <CompanyActionDialog
        open={reviewTarget !== null}
        title="Review capital contribution"
        description={reviewTarget ? `${reviewTarget.directorName} · ${formatCompanyMoney(reviewTarget.amount)} · ${reviewTarget.bankTransactionReference}` : ''}
        onClose={() => setReviewTarget(null)}
        onSubmit={submitVerification}
        actionLabel="Record decision"
        isSubmitting={isSaving}
        error={error}
      >
        <CompanyField label="Decision" value={reviewStatus} onChange={value => setReviewStatus(value as Exclude<VerificationStatus, 'Pending'>)} options={['Verified', 'Rejected']} />
        <CompanyField label="Review remarks" required multiline value={reviewRemarks} onChange={setReviewRemarks} />
      </CompanyActionDialog>
    </CompanyPage>
  )
}
