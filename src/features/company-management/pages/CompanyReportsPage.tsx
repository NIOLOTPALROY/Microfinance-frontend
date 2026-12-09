import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Download, FileSpreadsheet, FileText, Search } from 'lucide-react'
import type { ReportColumn } from '../../reports/types'
import exportToExcel from '../../reports/utils/exportToExcel'
import exportToPdf from '../../reports/utils/exportToPdf'
import {
  CompanyNotice,
  CompanyPage,
  CompanyTable,
  type CompanyTableRow,
} from '../components/CompanyUI'
import type { CompanyReportId, CompanyReportRow } from '../types'

const companyReports: Array<{
  id: CompanyReportId
  title: string
  description: string
  columns: Array<{ key: string; label: string }>
}> = [
  {
    id: 'director-contributions',
    title: 'Director Contribution Report',
    description: 'Contribution amount, payment reference, date and verification status.',
    columns: [{ key: 'directorName', label: 'Director' }, { key: 'contributionDate', label: 'Date' }, { key: 'amount', label: 'Amount' }, { key: 'verificationStatus', label: 'Verification' }],
  },
  {
    id: 'shareholding',
    title: 'Shareholding Report',
    description: 'Verified shareholders, share classes, allotments and ownership history.',
    columns: [{ key: 'shareholderName', label: 'Shareholder' }, { key: 'shareClass', label: 'Share class' }, { key: 'numberOfShares', label: 'Shares' }, { key: 'ownershipPercentage', label: 'Ownership' }],
  },
  {
    id: 'dividend-distribution',
    title: 'Dividend Distribution Report',
    description: 'Declaration pool, verified rights, gross allocations and deductions.',
    columns: [{ key: 'financialYear', label: 'Financial year' }, { key: 'shareholderName', label: 'Shareholder' }, { key: 'rightsPercentage', label: 'Verified rights' }, { key: 'grossAmount', label: 'Gross allocation' }, { key: 'deductions', label: 'Deductions' }, { key: 'netAmount', label: 'Net amount' }],
  },
  {
    id: 'director-dividend-history',
    title: 'Director-wise Dividend History',
    description: 'Historical declarations and dividend payments by director.',
    columns: [{ key: 'directorName', label: 'Director' }, { key: 'financialYear', label: 'Financial year' }, { key: 'declarationDate', label: 'Declaration date' }, { key: 'netAmount', label: 'Net dividend' }, { key: 'paymentStatus', label: 'Payment status' }],
  },
  {
    id: 'company-profit-loss',
    title: 'Company Profit & Loss Report',
    description: 'Financial-year income, expenses, net profit and distributable profits.',
    columns: [{ key: 'financialYear', label: 'Financial year' }, { key: 'interestIncome', label: 'Interest income' }, { key: 'feeIncomeExcludingGst', label: 'Fees · ex-GST' }, { key: 'expenses', label: 'Expenses' }, { key: 'netProfit', label: 'Net profit' }, { key: 'eligibleDistributableProfit', label: 'Eligible profit' }],
  },
  {
    id: 'dividend-payments',
    title: 'Dividend Payment Report',
    description: 'Approved dividend allocations, payment references and settlement status.',
    columns: [{ key: 'shareholderName', label: 'Shareholder' }, { key: 'financialYear', label: 'Financial year' }, { key: 'amount', label: 'Amount' }, { key: 'paymentReference', label: 'Payment reference' }, { key: 'paymentDate', label: 'Payment date' }, { key: 'status', label: 'Status' }],
  },
  {
    id: 'financial-year-comparison',
    title: 'Financial Year Comparison',
    description: 'Compare verified income, expenses, retained earnings and eligible profits.',
    columns: [{ key: 'financialYear', label: 'Financial year' }, { key: 'totalIncome', label: 'Total income' }, { key: 'totalExpenses', label: 'Total expenses' }, { key: 'netProfit', label: 'Net profit' }, { key: 'retainedEarnings', label: 'Retained earnings' }],
  },
]

export default function CompanyReportsPage() {
  const navigate = useNavigate()
  const { reportId } = useParams()
  const [query, setQuery] = useState('')
  const [financialYear, setFinancialYear] = useState('')
  const reportRows: CompanyReportRow[] = []

  const filteredReports = useMemo(() => companyReports.filter(report =>
    `${report.title} ${report.description}`.toLowerCase().includes(query.trim().toLowerCase()),
  ), [query])
  const selectedReport = companyReports.find(report => report.id === reportId)
  const exportColumns: ReportColumn<CompanyReportRow>[] = selectedReport?.columns.map(column => ({
    ...column,
    sortable: false,
    getValue: row => String(row[column.key] ?? '—'),
    getExportValue: row => row[column.key] ?? '',
  })) ?? []
  const tableRows: CompanyTableRow[] = reportRows.map((row, index) => ({ ...row, id: String(row.id ?? `${reportId ?? 'company-report'}-${index}`) }))

  return (
    <CompanyPage
      title="Company Reports"
      description="Browse company ownership, contribution, profit and dividend reports. Exports remain disabled until verified backend records are available."
      icon={FileText}
    >
      <section className="company-toolbar" aria-label="Company report filters">
        <label className="company-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search company reports" aria-label="Search company reports" /></label>
        <label className="company-filter"><span>Financial year</span><input value={financialYear} onChange={event => setFinancialYear(event.target.value)} placeholder="Set after data is connected" aria-label="Financial year filter" disabled /></label>
        <span className="company-result-count">{filteredReports.length} reports</span>
      </section>
      {selectedReport ? (
        <section className="company-report-view">
          <div className="company-report-view__header">
            <div><button type="button" className="company-text-button" onClick={() => navigate('/company/reports')}><ArrowLeft size={14} /> All company reports</button><h2>{selectedReport.title}</h2><p>{selectedReport.description}</p></div>
            <div className="company-report-view__exports">
              <button type="button" className="company-button company-button--secondary" disabled={!reportRows.length} onClick={() => exportToExcel(selectedReport.id, exportColumns, reportRows)}><FileSpreadsheet size={15} /> Export Excel (CSV)</button>
              <button type="button" className="company-button company-button--secondary" disabled={!reportRows.length} onClick={() => exportToPdf(selectedReport.title, exportColumns, reportRows)}><FileText size={15} /> Export PDF</button>
            </div>
          </div>
          <CompanyNotice tone="warning">No verified report data is connected. Export is disabled; the demo will not produce an empty or misleading financial report.</CompanyNotice>
          <CompanyTable
            columns={selectedReport.columns}
            rows={tableRows}
            emptyMessage="Connect the company reporting API to load verified records for this report."
          />
        </section>
      ) : (
        reportId ? (
          <section className="company-report-view">
            <CompanyNotice tone="warning">This company report is not configured.</CompanyNotice>
            <button type="button" className="company-button company-button--secondary" onClick={() => navigate('/company/reports')}><ArrowLeft size={14} /> All company reports</button>
          </section>
        ) : (
          <section className="company-report-catalog" aria-label="Company report catalog">
            {filteredReports.map(report => (
              <article className="company-report-card" key={report.id}>
                <span><FileText size={17} aria-hidden="true" /></span>
                <div><h2>{report.title}</h2><p>{report.description}</p></div>
                <button type="button" className="company-text-button" onClick={() => navigate(`/company/reports/${report.id}`)}>Open report <Download size={13} /></button>
              </article>
            ))}
            {!filteredReports.length && <p className="company-empty-note">No company reports match your search.</p>}
          </section>
        )
      )}
    </CompanyPage>
  )
}
