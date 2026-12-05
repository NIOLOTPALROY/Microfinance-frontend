import { useState } from 'react'
import { BadgeIndianRupee, CalendarDays, CircleDollarSign, FilePlus2, Plus, ShieldCheck } from 'lucide-react'
import {
  CompanyActionDialog,
  CompanyField,
  CompanyMetricCards,
  CompanyNotice,
  CompanyPage,
  CompanyStatusBadge,
  CompanyTable,
} from '../components/CompanyUI'

export default function DividendManagementPage() {
  const [isCreating, setIsCreating] = useState(false)

  return (
    <CompanyPage
      title="Dividend Management"
      description="Prepare declarations only after company profits, shareholder rights and mandatory approvals are verified."
      icon={BadgeIndianRupee}
      actions={<button type="button" className="company-button" onClick={() => setIsCreating(true)}><Plus size={16} /> New declaration</button>}
    >
      <CompanyMetricCards metrics={[
        { label: 'Eligible distributable profits', value: 'Not available', detail: 'No verified company accounts', icon: CircleDollarSign, tone: 'amber' },
        { label: 'Dividend declarations', value: '0', detail: 'No declarations in this demo', icon: FilePlus2 },
        { label: 'Verified shareholder rights', value: '0', detail: 'No eligible allocation records', icon: ShieldCheck, tone: 'violet' },
        { label: 'Payments processed', value: '0', detail: 'Payment processing is disabled', icon: CalendarDays, tone: 'green' },
      ]} />
      <CompanyNotice tone="warning">
        Dividend amounts and allocations are not calculated in this preview. A live declaration must not exceed eligible distributable profits and must use verified legal dividend rights.
      </CompanyNotice>
      <CompanyNotice>
        Per-share and rights-based allocations must be calculated by the backend from verified share and dividend-right records. The proposed 50% / 50% example is not an allocation input.
      </CompanyNotice>
      <CompanyTable
        columns={[
          { key: 'financialYear', label: 'Financial year' },
          { key: 'declarationDate', label: 'Declaration date' },
          { key: 'eligibleProfit', label: 'Eligible distributable profit' },
          { key: 'proposedAmount', label: 'Proposed dividend' },
          { key: 'shareClass', label: 'Share class' },
          { key: 'status', label: 'Workflow status' },
        ]}
        rows={[]}
        emptyMessage="No dividend declarations are loaded. Creating, approving and paying declarations require the backend workflow."
      />
      <div className="company-status-summary">
        <span>Workflow status</span>
        <CompanyStatusBadge tone="blue">No active declaration · awaiting backend</CompanyStatusBadge>
      </div>
      <CompanyActionDialog
        open={isCreating}
        title="Create dividend declaration"
        description="This form previews the required declaration fields. It cannot create or submit a financial record."
        onClose={() => setIsCreating(false)}
        actionLabel="Save draft"
      >
        <div className="company-form-grid">
          <CompanyField label="Financial year" placeholder="Select a verified financial year" required />
          <CompanyField label="Declaration date" type="date" required />
          <CompanyField label="Eligible distributable profit" type="number" placeholder="Loaded from verified accounts" required />
          <CompanyField label="Proposed dividend amount" type="number" required />
          <CompanyField label="Dividend percentage" type="number" />
          <CompanyField label="Amount per share" type="number" />
          <CompanyField label="Applicable share class" placeholder="Select a verified share class" required />
          <CompanyField label="Board approval reference" required />
          <CompanyField label="Shareholder approval reference (if required)" />
          <label className="company-field"><span>RBI compliance verification</span><select defaultValue=""><option value="" disabled>Select status</option><option>Verified</option><option>Pending</option></select></label>
          <CompanyField label="Tax and statutory deductions" type="number" />
          <CompanyField label="Supporting documents" type="file" />
        </div>
      </CompanyActionDialog>
    </CompanyPage>
  )
}
