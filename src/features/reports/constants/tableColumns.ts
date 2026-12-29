import { createElement } from 'react'
import type { ReportColumn } from '../types/report'
import formatCurrency, { formatCollectionAmount } from '../utils/formatCurrency'
import formatDate from '../utils/formatDate'

type GenericReportRow = Record<string, unknown>

const dateFields = new Set(['date', 'disbursementDate', 'applicationDate', 'collectionDate', 'dueDate', 'incomeDate', 'periodDate', 'asOfDate'])
const monthFields = new Set(['month'])
const percentageFields = new Set(['efficiencyPercent', 'collectionEfficiency', 'achievementPercent'])
const statusFields = new Set(['status', 'paymentStatus'])
const currencyFields = new Set([
  'amount', 'disbursedAmount', 'outstandingAmount', 'principalAmount', 'requestedAmount',
  'principalOutstanding', 'interestOutstanding', 'totalOutstanding', 'amountCollected',
  'emiAmount', 'overdueAmount', 'amountDue', 'targetAmount', 'achievedAmount',
  'interestIncome', 'processingFees', 'penalties', 'totalIncome', 'openingBalance',
  'cashIn', 'cashOut', 'closingBalance', 'feeIncome', 'operatingExpenses', 'netProfit',
  'collectedAmount', 'penaltyIncome',
])

function column<Row extends GenericReportRow>(key: string, label: string): ReportColumn<Row> {
  return {
    key,
    label,
    sortable: true,
    getValue: row => {
      const value = row[key]
      if (value === null || value === undefined || value === '') return '—'
      if (statusFields.has(key)) {
        const status = String(value)
        const statusSlug = status.toLowerCase().replaceAll(' ', '-')
        return createElement('span', { className: `reports-status-badge reports-status-badge--${statusSlug}` }, status)
      }
      if (monthFields.has(key) && typeof value === 'string') {
        const [year, month] = value.split('-').map(Number)
        if (year && month) return new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
      }
      if (dateFields.has(key) && typeof value === 'string') return formatDate(value)
      if (currencyFields.has(key) && typeof value === 'number') return formatCurrency(value)
      if (percentageFields.has(key) && typeof value === 'number') return `${value}%`
      return String(value)
    },
    getExportValue: row => {
      const value = row[key]
      return value === null || value === undefined || value === '' ? '—' : String(value)
    },
  }
}

export const reportTableColumns = {
  'loan-disbursement': [
    column('disbursementDate', 'Date'),
    column('loanId', 'Loan ID'),
    column('borrowerName', 'Borrower'),
    column('loanType', 'Loan type'),
    column('branchName', 'Branch'),
    column('employeeName', 'Employee'),
    column('amount', 'Disbursed amount'),
  ],
  'active-closed-loans': [
    column('loanId', 'Loan ID'),
    column('borrowerName', 'Borrower'),
    column('loanType', 'Loan type'),
    column('branchName', 'Branch'),
    column('employeeName', 'Assigned employee'),
    column('principalAmount', 'Principal'),
    column('outstandingAmount', 'Outstanding'),
    column('status', 'Status'),
  ],
  'loan-application-status': [
    column('applicationId', 'Application ID'),
    column('applicantName', 'Applicant'),
    column('loanType', 'Loan type'),
    column('branchName', 'Branch'),
    column('assignedEmployeeName', 'Assigned employee'),
    column('requestedAmount', 'Requested amount'),
    column('applicationDate', 'Application date'),
    column('status', 'Status'),
  ],
  'personal-group-summary': [
    column('branchName', 'Branch'),
    column('loanType', 'Loan type'),
    column('applicationCount', 'Applications'),
    column('approvedCount', 'Approved'),
    column('disbursedAmount', 'Disbursed'),
    column('outstandingAmount', 'Outstanding'),
  ],
  'outstanding-principal-interest': [
    column('loanId', 'Loan ID'),
    column('borrowerName', 'Borrower'),
    column('branchName', 'Branch'),
    column('employeeName', 'Assigned employee'),
    column('principalOutstanding', 'Principal outstanding'),
    column('interestOutstanding', 'Interest outstanding'),
    column('totalOutstanding', 'Total outstanding'),
  ],
  'daily-collection': [
    column('collectionDate', 'Date'),
    column('receiptId', 'Receipt ID'),
    column('collectorName', 'Collector'),
    column('branchName', 'Branch'),
    column('loanId', 'Loan ID'),
    column('amountCollected', 'Amount collected'),
  ],
  'due-upcoming-emi': [
    column('dueDate', 'Due date'),
    column('loanId', 'Loan ID'),
    column('borrowerName', 'Borrower'),
    column('branchName', 'Branch'),
    column('employeeName', 'Assigned employee'),
    column('emiAmount', 'EMI amount'),
    column('status', 'Status'),
  ],
  'overdue-defaulters': [
    column('loanId', 'Loan ID'),
    column('borrowerName', 'Borrower'),
    column('mobileNumber', 'Mobile'),
    column('branchName', 'Branch'),
    column('employeeName', 'Assigned employee'),
    column('daysOverdue', 'Days overdue'),
    column('overdueInstallments', 'Overdue installments'),
    column('overdueAmount', 'Overdue amount'),
  ],
  'collection-efficiency': [
    column('branchName', 'Branch'),
    column('employeeName', 'Collector'),
    column('amountDue', 'Amount due'),
    column('amountCollected', 'Amount collected'),
    column('efficiencyPercent', 'Efficiency'),
  ],
  'branch-performance': [
    column('branchName', 'Branch'),
    column('loansDisbursed', 'Loans disbursed'),
    column('disbursedAmount', 'Disbursed'),
    column('collectedAmount', 'Collected'),
    column('amountDue', 'Amount due'),
    column('outstandingAmount', 'Outstanding'),
    column('activeAccounts', 'Active accounts'),
    column('closedAccounts', 'Closed accounts'),
    column('collectionEfficiency', 'Efficiency'),
    column('asOfDate', 'Outstanding as of'),
  ],
  'employee-performance': [
    column('employeeName', 'Employee'),
    column('branchName', 'Branch'),
    column('targetAmount', 'Target'),
    column('achievedAmount', 'Achieved'),
    column('achievementPercent', 'Achievement'),
    column('loansServiced', 'Loans serviced'),
  ],
  'income-report': [
    column('incomeDate', 'Date'),
    column('branchName', 'Branch'),
    column('interestIncome', 'Interest'),
    column('processingFees', 'Processing fees'),
    column('penalties', 'Penalties'),
    column('totalIncome', 'Total income'),
    column('recordedCollections', 'Recorded repayments'),
  ],
  'cash-book': [
    column('date', 'Date'),
    column('branchName', 'Branch'),
    column('openingBalance', 'Opening balance'),
    column('cashIn', 'Cash in'),
    column('cashOut', 'Cash out'),
    column('closingBalance', 'Closing balance'),
  ],
  'profit-loss': [
    column('period', 'Period'),
    column('branchName', 'Branch'),
    column('interestIncome', 'Interest from loans'),
    column('feeIncome', 'Processing fees'),
    column('penaltyIncome', 'Penalties'),
    column('totalLoanAmountGiven', 'Loan amount given'),
    column('operatingExpenses', 'Office expenses'),
    column('netProfit', 'Profit / loss'),
  ],
} satisfies Record<string, ReportColumn<GenericReportRow>[]>

export const collectorColumns: ReportColumn<GenericReportRow>[] = [
  column('collectorName', 'Collector'),
  column('branchName', 'Branch'),
  column('paymentCount', 'Payments'),
  {
    ...column('amountCollected', 'Amount collected'),
    getValue: row => formatCollectionAmount(Number(row.amountCollected)),
  },
]

export const monthlyDisbursementColumns: ReportColumn<GenericReportRow>[] = [
  column('month', 'Month'),
  column('branchName', 'Branch'),
  column('employeeName', 'Employee'),
  column('loanType', 'Loan type'),
  column('loanCount', 'Disbursed loans'),
  column('amount', 'Disbursed amount'),
]
