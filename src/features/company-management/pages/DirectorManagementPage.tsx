import { useMemo, useState } from 'react'
import { ContactRound, Pencil, Plus, Search, ShieldCheck } from 'lucide-react'
import { demoDirectors } from '../data/demoCompanyData'
import {
  CompanyActionDialog,
  CompanyField,
  CompanyMetricCards,
  CompanyPage,
  CompanyStatusBadge,
  CompanyTable,
  type CompanyTableRow,
} from '../components/CompanyUI'
import type { Director } from '../types'

function showValue(value?: string) {
  return value?.trim() || 'Not provided'
}

export default function DirectorManagementPage() {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [viewingDirector, setViewingDirector] = useState<Director | null>(null)

  const directors = useMemo(() => demoDirectors.filter(director => {
    const matchesText = `${director.directorId} ${director.fullName}`.toLowerCase().includes(query.trim().toLowerCase())
    return matchesText && (!statusFilter || director.status === statusFilter)
  }), [query, statusFilter])

  const rows: CompanyTableRow[] = directors.map(director => ({
    id: director.id,
    directorId: <strong>{director.directorId}</strong>,
    name: <span className="company-person"><i><ContactRound size={16} aria-hidden="true" /></i><b>{director.fullName}</b></span>,
    contact: 'Not provided',
    din: showValue(director.din),
    appointmentDate: showValue(director.appointmentDate),
    status: <CompanyStatusBadge tone="amber">Demo · unverified</CompanyStatusBadge>,
    actions: <span className="company-row-actions">
      <button type="button" className="company-text-button" onClick={() => setViewingDirector(director)}>View</button>
      <button type="button" className="company-text-button" disabled title="Editing is unavailable until backend integration"><Pencil size={13} /> Edit</button>
      <button type="button" className="company-text-button" disabled title="Deletion is unavailable until backend authorization and audit logging are connected">Delete</button>
    </span>,
  }))

  return (
    <CompanyPage
      title="Director Management"
      description="Maintain director profiles and appointment records. All records shown here are illustrative placeholders."
      icon={ContactRound}
      actions={<button type="button" className="company-button" onClick={() => setIsAdding(true)}><Plus size={16} /> Add director</button>}
    >
      <CompanyMetricCards metrics={[
        { label: 'Demo director profiles', value: String(demoDirectors.length), detail: 'Placeholders only; not verified', icon: ContactRound },
        { label: 'Verified appointments', value: 'Not available', detail: 'Requires official company records', icon: ShieldCheck, tone: 'amber' },
        { label: 'Identity documents', value: 'Not provided', detail: 'PAN and DIN are not present in demo data', icon: ShieldCheck, tone: 'violet' },
      ]} />
      <section className="company-toolbar" aria-label="Director filters">
        <label className="company-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search director name or ID" aria-label="Search directors" /></label>
        <label className="company-filter"><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="">All statuses</option><option value="Pending verification">Pending verification</option><option value="Active">Active</option><option value="Inactive">Inactive</option></select></label>
        <span className="company-result-count">{directors.length} demo profiles</span>
      </section>
      <CompanyTable
        columns={[
          { key: 'directorId', label: 'Director ID' },
          { key: 'name', label: 'Full name' },
          { key: 'contact', label: 'Contact' },
          { key: 'din', label: 'DIN' },
          { key: 'appointmentDate', label: 'Appointment date' },
          { key: 'status', label: 'Status' },
          { key: 'actions', label: 'Actions' },
        ]}
        rows={rows}
        emptyMessage="No placeholder director profiles match these filters."
      />
      <CompanyActionDialog
        open={isAdding}
        title="Add director"
        description="Enter a director profile for review. The form is a preview and cannot submit or save records yet."
        onClose={() => setIsAdding(false)}
        actionLabel="Create director"
      >
        <div className="company-form-grid">
          <CompanyField label="Director ID" placeholder="Assigned by the server" />
          <CompanyField label="Full name" placeholder="Legal name" required />
          <CompanyField label="Mobile number" type="tel" placeholder="Not collected in demo" />
          <CompanyField label="Email" type="email" placeholder="name@example.com" />
          <CompanyField label="PAN" placeholder="Enter only through a secure backend form" />
          <CompanyField label="DIN (if applicable)" placeholder="Enter DIN" />
          <CompanyField label="Appointment date" type="date" />
          <CompanyField label="Photograph" type="file" />
          <CompanyField label="Address" multiline />
          <CompanyField label="Notes" multiline />
        </div>
      </CompanyActionDialog>
      <CompanyActionDialog
        open={viewingDirector !== null}
        title="Director profile"
        description="Demo placeholder details. No real director information is stored in this preview."
        onClose={() => setViewingDirector(null)}
        readOnly
      >
        <dl className="company-details-list">
          <div><dt>Director ID</dt><dd>{showValue(viewingDirector?.directorId)}</dd></div>
          <div><dt>Full name</dt><dd>{showValue(viewingDirector?.fullName)}</dd></div>
          <div><dt>Mobile</dt><dd>{showValue(viewingDirector?.mobileNumber)}</dd></div>
          <div><dt>Email</dt><dd>{showValue(viewingDirector?.email)}</dd></div>
          <div><dt>Address</dt><dd>{showValue(viewingDirector?.address)}</dd></div>
          <div><dt>PAN</dt><dd>{showValue(viewingDirector?.pan)}</dd></div>
          <div><dt>DIN</dt><dd>{showValue(viewingDirector?.din)}</dd></div>
          <div><dt>Appointment date</dt><dd>{showValue(viewingDirector?.appointmentDate)}</dd></div>
          <div><dt>Photograph</dt><dd>{showValue(viewingDirector?.photographUrl)}</dd></div>
          <div><dt>Status</dt><dd>{showValue(viewingDirector?.status)}</dd></div>
          <div><dt>Notes</dt><dd>{showValue(viewingDirector?.notes)}</dd></div>
        </dl>
      </CompanyActionDialog>
    </CompanyPage>
  )
}
