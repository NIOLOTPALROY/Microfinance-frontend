import { useState } from 'react'
import { ArrowLeft, ArrowRight, Download, FileSpreadsheet, FileText } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ExpenseField,
  ExpenseErrorState,
  ExpenseNotice,
  ExpensePage,
  ExpensePanel,
  ExpenseTable,
} from '../components/ExpenseUI'
import { demoBranches, demoExpenseCategories, expenseReportDefinitions } from '../data/demoExpenseData'
import type { ExpenseReportId } from '../types'

export default function ExpenseReportsPage() {
  const navigate = useNavigate()
  const { reportId } = useParams<{ reportId: string }>()
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [branchId, setBranchId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const report = expenseReportDefinitions.find(item => item.id === reportId)

  if (reportId && !report) {
    return <ExpensePage title="Expense Reports" description="Choose a report from the catalog.">
      <ExpenseErrorState message="This report type is not available. Return to the catalog and choose a supported report.">
        <button type="button" className="expense-button expense-button--secondary" onClick={() => navigate('/finance/expense-reports')}><ArrowLeft size={15} /> Report catalog</button>
      </ExpenseErrorState>
    </ExpensePage>
  }

  if (!report) {
    return <ExpensePage title="Expense Reports" description="Select a report to review its filters and export options.">
      <ExpenseNotice tone="warning">Report results and exports will be available when the verified reporting API is connected. No report totals or rows are invented in this frontend preview.</ExpenseNotice>
      <div className="expense-report-catalog">
        {expenseReportDefinitions.map(item => <button type="button" className="expense-report-card" key={item.id} onClick={() => navigate(`/finance/expense-reports/${item.id}`)}>
          <span className="expense-report-card__icon"><FileText size={18} /></span>
          <span className="expense-report-card__copy"><strong>{item.title}</strong><small>{item.description}</small></span>
          <ArrowRight size={17} className="expense-report-card__arrow" />
        </button>)}
      </div>
    </ExpensePage>
  }

  const selectedReportId: ExpenseReportId = report.id
  return <ExpensePage
    title={report.title}
    description={report.description}
    actions={<button type="button" className="expense-button expense-button--secondary" onClick={() => navigate('/finance/expense-reports')}><ArrowLeft size={15} /> All reports</button>}
  >
    <ExpenseNotice tone="warning">Report results, PDF export and Excel export are awaiting a verified backend response. The filters below are a frontend integration preview only.</ExpenseNotice>
    <ExpensePanel title="Report filters" description={`Selected report: ${selectedReportId}`}>
      <div className="expense-report-filters">
        <ExpenseField label="From date" type="date" value={fromDate} onChange={setFromDate} />
        <ExpenseField label="To date" type="date" value={toDate} onChange={setToDate} />
        <ExpenseField label="Branch / Head Office" value={demoBranches.find(branch => branch.id === branchId)?.name ?? ''} onChange={value => setBranchId(demoBranches.find(branch => branch.name === value)?.id ?? '')} options={demoBranches.map(branch => branch.name)} />
        <ExpenseField label="Expense category" value={demoExpenseCategories.find(category => category.id === categoryId)?.name ?? ''} onChange={value => setCategoryId(demoExpenseCategories.find(category => category.name === value)?.id ?? '')} options={demoExpenseCategories.map(category => category.name)} />
        <div className="expense-report-filters__actions">
          <button type="button" className="expense-button" disabled title="Report data is unavailable until API integration">Run report · Awaiting API</button>
        </div>
      </div>
    </ExpensePanel>
    <ExpensePanel title="Report results">
      <ExpenseTable
        columns={[{ key: 'message', label: 'Report data' }]}
        rows={[]}
        emptyMessage="No report data is available. Connect the expense reporting API to load verified results."
      />
      <div className="expense-report-export">
        <span>Export the verified report after data is connected.</span>
        <div>
          <button type="button" className="expense-button expense-button--secondary" disabled title="PDF export requires report data"><FileText size={15} /> PDF · Awaiting data</button>
          <button type="button" className="expense-button expense-button--secondary" disabled title="Excel export requires report data"><FileSpreadsheet size={15} /> Excel · Awaiting data</button>
          <button type="button" className="expense-icon-button" disabled aria-label="Export report" title="Export requires report data"><Download size={15} /></button>
        </div>
      </div>
    </ExpensePanel>
  </ExpensePage>
}
