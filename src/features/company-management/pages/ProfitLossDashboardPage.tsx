import { useState } from 'react'
import { Banknote, Building2, CircleDollarSign, FileCheck2, Landmark, Receipt, TrendingUp } from 'lucide-react'
import {
  CompanyMetricCards,
  CompanyNotice,
  CompanyPage,
  CompanyTable,
  type CompanyTableRow,
} from '../components/CompanyUI'

const financialLines = [
  { id: 'interest', category: 'Interest income', treatment: 'Recorded interest only; no estimate from principal' },
  { id: 'fees', category: 'Processing fee income (excluding GST)', treatment: 'Net of applicable GST' },
  { id: 'other-income', category: 'Other income', treatment: 'Must be supported by accounting entries' },
  { id: 'operating', category: 'Operating expenses', treatment: 'Expense ledger records' },
  { id: 'employee', category: 'Employee expenses', treatment: 'Payroll and approved employee costs' },
  { id: 'rent-admin', category: 'Rent and administrative expenses', treatment: 'Rent, utilities and administration' },
  { id: 'provisions', category: 'Loan-loss provisions', treatment: 'Accounting provisions, not principal repayments' },
  { id: 'depreciation', category: 'Depreciation', treatment: 'Accounting schedule' },
  { id: 'tax', category: 'Tax expenses', treatment: 'Recorded tax liabilities and payments' },
  { id: 'net-profit', category: 'Net profit', treatment: 'Calculated from the verified financial ledger' },
  { id: 'retained', category: 'Retained earnings', treatment: 'Opening retained earnings plus retained result' },
  { id: 'eligible', category: 'Eligible distributable profits', treatment: 'Requires applicable legal and accounting checks' },
]

export default function ProfitLossDashboardPage() {
  const [financialYear, setFinancialYear] = useState('')
  const rows: CompanyTableRow[] = financialLines.map(line => ({
    id: line.id,
    category: <strong>{line.category}</strong>,
    treatment: line.treatment,
    amount: <span className="company-unavailable">Awaiting verified accounting data</span>,
  }))

  return (
    <CompanyPage
      title="Profit & Loss"
      description="Review company performance by financial year. Values will come from verified accounting records, not loan principal repayments."
      icon={TrendingUp}
      actions={<label className="company-filter company-filter--year"><span>Financial year</span><select value={financialYear} onChange={event => setFinancialYear(event.target.value)} disabled><option value="">Awaiting financial-year data</option></select></label>}
    >
      <CompanyNotice tone="warning">
        No company accounting feed is connected. Interest, fee income excluding GST, expenses, retained earnings and distributable profits are not calculated in this demo.
      </CompanyNotice>
      <CompanyMetricCards metrics={[
        { label: 'Interest income', value: 'Not available', detail: 'Personal and group loan ledgers', icon: CircleDollarSign },
        { label: 'Fee income · ex-GST', value: 'Not available', detail: 'Verified accounting records', icon: Receipt, tone: 'violet' },
        { label: 'Operating expenses', value: 'Not available', detail: 'Expense ledger and payroll', icon: Building2, tone: 'amber' },
        { label: 'Net profit', value: 'Not calculated', detail: 'Awaiting full financial-year data', icon: TrendingUp, tone: 'green' },
        { label: 'Retained earnings', value: 'Not available', detail: 'Requires opening balances', icon: Landmark },
        { label: 'Eligible distributable profits', value: 'Not available', detail: 'Not available for dividend approval', icon: FileCheck2, tone: 'amber' },
      ]} />
      <section className="company-filter-summary">
        <span><Banknote size={15} aria-hidden="true" /> Selected financial year</span>
        <strong>{financialYear || 'No financial year selected'}</strong>
      </section>
      <CompanyTable
        columns={[
          { key: 'category', label: 'Financial line' },
          { key: 'treatment', label: 'Accounting treatment' },
          { key: 'amount', label: 'Amount' },
        ]}
        rows={rows}
        emptyMessage="Financial statement lines will appear when accounting data is connected."
      />
      <CompanyNotice>
        Loan principal repayments are not income. Gross loan interest or processing fees are not director profit; net profit and eligible distributable profits require the complete company accounts.
      </CompanyNotice>
    </CompanyPage>
  )
}
