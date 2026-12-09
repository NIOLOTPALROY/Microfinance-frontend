import { useMemo, useState } from 'react'
import { Banknote, FilePlus2, Plus, Search, ShieldCheck } from 'lucide-react'
import { demoCapitalContributions } from '../data/demoCompanyData'
import {
  CompanyActionDialog,
  CompanyField,
  CompanyMetricCards,
  CompanyPage,
  CompanyStatusBadge,
  CompanyTable,
  type CompanyTableRow,
} from '../components/CompanyUI'
import { formatCompanyMoney } from '../utils/formatCompanyMoney'

export default function CapitalContributionsPage() {
  const [query, setQuery] = useState('')
  const [verificationFilter, setVerificationFilter] = useState('')
  const [isAdding, setIsAdding] = useState(false)

  const contributions = useMemo(() => demoCapitalContributions.filter(contribution => {
    const matchesText = `${contribution.directorName} ${contribution.directorId}`.toLowerCase().includes(query.trim().toLowerCase())
    return matchesText && (!verificationFilter || contribution.verificationStatus === verificationFilter)
  }), [query, verificationFilter])
  const total = demoCapitalContributions.reduce((sum, contribution) => sum + Number(contribution.amount), 0)

  const rows: CompanyTableRow[] = contributions.map(contribution => ({
    id: contribution.id,
    director: <span className="company-person"><i><Banknote size={15} aria-hidden="true" /></i><b>{contribution.directorName}</b></span>,
    amount: <strong>{formatCompanyMoney(contribution.amount)}</strong>,
    date: contribution.contributionDate ?? 'Not provided',
    type: contribution.contributionType ?? 'Not classified',
    reference: contribution.bankTransactionReference ?? 'Not provided',
    method: contribution.paymentMethod ?? 'Not provided',
    document: contribution.supportingDocumentUrl ? 'Attached' : 'Not attached',
    verification: <CompanyStatusBadge tone="amber">Demo · unverified</CompanyStatusBadge>,
    remarks: contribution.remarks ?? '—',
    actions: <button type="button" className="company-text-button" disabled title="Verification is unavailable until the backend records the review">Verify</button>,
  }))

  return (
    <CompanyPage
      title="Capital Contributions"
      description="Track actual capital contributions separately from share ownership. Contribution amounts never determine shareholding automatically."
      icon={Banknote}
      actions={<button type="button" className="company-button" onClick={() => setIsAdding(true)}><Plus size={16} /> Record contribution</button>}
    >
      <CompanyMetricCards metrics={[
        { label: 'Illustrative contributions', value: formatCompanyMoney(total), detail: 'Director 1 and Director 2 · demo only', icon: Banknote, tone: 'green' },
        { label: 'Verified contributions', value: '0', detail: 'No bank references or documents verified', icon: ShieldCheck, tone: 'amber' },
        { label: 'Shareholding impact', value: 'None inferred', detail: 'Equity is managed separately', icon: FilePlus2, tone: 'violet' },
      ]} />
      <section className="company-toolbar" aria-label="Capital contribution filters">
        <label className="company-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search director or ID" aria-label="Search contributions" /></label>
        <label className="company-filter"><span>Verification</span><select value={verificationFilter} onChange={event => setVerificationFilter(event.target.value)}><option value="">All statuses</option><option value="Not verified">Not verified</option><option value="Pending">Pending</option><option value="Verified">Verified</option><option value="Rejected">Rejected</option></select></label>
        <span className="company-result-count">{contributions.length} illustrative records</span>
      </section>
      <CompanyTable
        columns={[
          { key: 'director', label: 'Director' },
          { key: 'amount', label: 'Contribution' },
          { key: 'date', label: 'Date' },
          { key: 'type', label: 'Type' },
          { key: 'reference', label: 'Bank reference' },
          { key: 'method', label: 'Payment method' },
          { key: 'document', label: 'Supporting document' },
          { key: 'verification', label: 'Verification' },
          { key: 'remarks', label: 'Remarks' },
          { key: 'actions', label: 'Actions' },
        ]}
        rows={rows}
        emptyMessage="No illustrative contribution records match these filters."
      />
      <p className="company-table-footnote">These two example amounts total {formatCompanyMoney(total)}. Dates, transaction references, payment methods, legal classification and supporting records were not supplied.</p>
      <CompanyActionDialog
        open={isAdding}
        title="Record capital contribution"
        description="A contribution must be backed by transaction evidence and admin verification. This preview will not save a record."
        onClose={() => setIsAdding(false)}
        actionLabel="Submit contribution"
      >
        <div className="company-form-grid">
          <label className="company-field"><span>Director</span><select defaultValue=""><option value="" disabled>Select director</option><option>Director 1</option><option>Director 2</option></select></label>
          <CompanyField label="Contribution amount (INR)" type="number" required />
          <CompanyField label="Contribution date" type="date" required />
          <label className="company-field"><span>Contribution type</span><select defaultValue=""><option value="" disabled>Select approved category</option><option>Share capital</option><option>Other legally approved category</option></select></label>
          <CompanyField label="Bank transaction reference" required />
          <label className="company-field"><span>Payment method</span><select defaultValue=""><option value="" disabled>Select method</option><option>Bank transfer</option><option>Cheque</option><option>Other approved method</option></select></label>
          <CompanyField label="Supporting document" type="file" />
          <CompanyField label="Remarks" multiline />
        </div>
      </CompanyActionDialog>
    </CompanyPage>
  )
}
