import { useMemo, useState } from 'react'
import { BadgePercent, FilePlus2, Plus, Search, ShieldCheck, UsersRound } from 'lucide-react'
import { proposedDividendRights } from '../data/demoCompanyData'
import {
  CompanyActionDialog,
  CompanyField,
  CompanyMetricCards,
  CompanyNotice,
  CompanyPanel,
  CompanyPage,
  CompanyTable,
  type CompanyTableRow,
} from '../components/CompanyUI'
import type { Shareholder } from '../types'

const demoShareholders: Shareholder[] = []

export default function ShareholderEquityPage() {
  const [query, setQuery] = useState('')
  const [isAddingShareholder, setIsAddingShareholder] = useState(false)
  const [isRecordingAllotment, setIsRecordingAllotment] = useState(false)
  const [isAddingShareClass, setIsAddingShareClass] = useState(false)

  const shareholders = useMemo(() => demoShareholders.filter(shareholder =>
    `${shareholder.shareholderId} ${shareholder.legalName}`.toLowerCase().includes(query.trim().toLowerCase()),
  ), [query])
  const rows: CompanyTableRow[] = shareholders.map(shareholder => ({
    id: shareholder.id,
    shareholderId: shareholder.shareholderId,
    name: shareholder.legalName,
    type: shareholder.shareholderType,
    shareClass: 'Not recorded',
    shares: 'Not recorded',
    ownership: 'Not calculated',
    dividendRights: 'Not verified',
    status: shareholder.verificationStatus,
  }))

  return (
    <CompanyPage
      title="Shareholder & Equity"
      description="Review legally verified shareholders, share classes and allotments. Contributions do not establish or calculate share ownership."
      icon={UsersRound}
      actions={<>
        <button type="button" className="company-button company-button--secondary" onClick={() => setIsAddingShareClass(true)}><Plus size={15} /> Add share class</button>
        <button type="button" className="company-button company-button--secondary" onClick={() => setIsRecordingAllotment(true)}><FilePlus2 size={15} /> Record allotment</button>
        <button type="button" className="company-button" onClick={() => setIsAddingShareholder(true)}><Plus size={16} /> Add shareholder</button>
      </>}
    >
      <CompanyMetricCards metrics={[
        { label: 'Verified shareholders', value: '0', detail: 'No legal records loaded', icon: UsersRound },
        { label: 'Verified allotments', value: '0', detail: 'Share register integration pending', icon: FilePlus2, tone: 'violet' },
        { label: 'Ownership percentages', value: 'Not calculated', detail: 'Requires verified allotments', icon: BadgePercent, tone: 'amber' },
      ]} />
      <CompanyNotice tone="warning">
        The proposed 50% / 50% dividend rights below are illustrative only. They are not verified ownership, do not imply equal shareholding, and are not used to calculate any dividend.
      </CompanyNotice>
      <section className="company-proposed-rights" aria-label="Unverified proposed dividend rights">
        <div className="company-proposed-rights__heading"><span><BadgePercent size={17} aria-hidden="true" /></span><div><h2>Proposed dividend rights</h2><p>Subject to legal verification and applicable share-class rights</p></div><CompanyStatusPill /></div>
        <div className="company-proposed-rights__items">
          {proposedDividendRights.map(({ name, percentage }) => (
            <article key={name}><span>{name}</span><strong>{percentage}</strong><small>Proposal only · not applied</small></article>
          ))}
        </div>
      </section>
      <section className="company-toolbar" aria-label="Shareholder filters">
        <label className="company-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name or shareholder ID" aria-label="Search shareholders" /></label>
        <span className="company-result-count">{shareholders.length} verified records</span>
      </section>
      <CompanyTable
        columns={[
          { key: 'shareholderId', label: 'Shareholder ID' },
          { key: 'name', label: 'Legal name' },
          { key: 'type', label: 'Type' },
          { key: 'shareClass', label: 'Share class' },
          { key: 'shares', label: 'Number of shares' },
          { key: 'ownership', label: 'Ownership' },
          { key: 'dividendRights', label: 'Dividend rights' },
          { key: 'status', label: 'Verification' },
        ]}
        rows={rows}
        emptyMessage="No verified shareholder or share allotment records are available. Do not infer equity from contribution amounts."
      />
      <CompanyPanel title="Ownership and allotment history" description="Historical ownership changes must be retained with verified legal documents.">
        <CompanyTable
          columns={[
            { key: 'change', label: 'Ownership / allotment change' },
            { key: 'effectiveDate', label: 'Effective date' },
            { key: 'previous', label: 'Previous record' },
            { key: 'updated', label: 'Updated record' },
            { key: 'document', label: 'Legal document' },
            { key: 'verification', label: 'Verification' },
          ]}
          rows={[]}
          emptyMessage="No historical ownership or allotment changes are loaded. The connected backend must preserve each verified change."
        />
      </CompanyPanel>
      <CompanyActionDialog
        open={isAddingShareholder}
        title="Add shareholder"
        description="Shareholder records require secure backend validation and legal-document checks."
        onClose={() => setIsAddingShareholder(false)}
        actionLabel="Create shareholder"
      >
        <div className="company-form-grid">
          <CompanyField label="Shareholder ID" placeholder="Assigned by the server" />
          <CompanyField label="Legal name" required />
          <label className="company-field"><span>Shareholder type</span><select defaultValue=""><option value="" disabled>Select type</option><option>Director</option><option>Individual</option><option>Entity</option></select></label>
          <CompanyField label="Supporting document" type="file" />
        </div>
      </CompanyActionDialog>
      <CompanyActionDialog
        open={isRecordingAllotment}
        title="Record share allotment"
        description="Ownership and dividend rights must be sourced from verified legal records, never from contributions."
        onClose={() => setIsRecordingAllotment(false)}
        actionLabel="Record allotment"
      >
        <div className="company-form-grid">
          <CompanyField label="Shareholder ID" required />
          <CompanyField label="Share class" required />
          <CompanyField label="Number of shares" type="number" required />
          <CompanyField label="Face value per share" type="number" required />
          <CompanyField label="Issue price per share" type="number" required />
          <CompanyField label="Allotment date" type="date" required />
          <CompanyField label="Ownership percentage" type="number" />
          <CompanyField label="Dividend rights percentage" type="number" />
          <CompanyField label="Share certificate reference" />
          <CompanyField label="Supporting document" type="file" />
        </div>
      </CompanyActionDialog>
      <CompanyActionDialog
        open={isAddingShareClass}
        title="Add share class"
        description="Share-class rights must be approved and verified before ownership or dividend calculations can use them."
        onClose={() => setIsAddingShareClass(false)}
        actionLabel="Create share class"
      >
        <div className="company-form-grid">
          <CompanyField label="Share class name" required />
          <CompanyField label="Face value per share" type="number" required />
          <label className="company-field"><span>Dividend eligible</span><select defaultValue=""><option value="" disabled>Select status</option><option>Yes</option><option>No</option></select></label>
          <CompanyField label="Legal approval reference" required />
          <CompanyField label="Supporting document" type="file" />
        </div>
      </CompanyActionDialog>
    </CompanyPage>
  )
}

function CompanyStatusPill() {
  return <span className="company-status company-status--amber"><ShieldCheck size={12} aria-hidden="true" /> Unverified</span>
}
