import {
  Banknote,
  Building2,
  ChartNoAxesCombined,
  HandCoins,
  type LucideIcon,
} from 'lucide-react'
import type { ReportCategory, ReportFilterConfig } from '../types/report'

export const reportCategories: Array<{
  id: string
  title: string
  description: string
  icon: LucideIcon
  reports: Array<{ id: string; name: string; endpoint: string; description: string; filters: ReportFilterConfig }>
}> = [
  {
    id: 'loan-reports',
    title: 'Loan Reports',
    description: 'Track loan origination, portfolio status, and outstanding balances.',
    icon: HandCoins,
    reports: [
      { id: 'loan-disbursement', name: 'Loan Disbursement Report', endpoint: '/reports/loans/disbursement', description: 'Daily or monthly disbursements by branch and employee.', filters: { from: true, to: true, branchId: true, employeeId: true, loanType: true, groupBy: true } },
      { id: 'active-closed-loans', name: 'Active and Closed Loans', endpoint: '/reports/loans/portfolio', description: 'Review active and closed loan accounts.', filters: { from: true, to: true, branchId: true, employeeId: true, loanType: true } },
      { id: 'loan-application-status', name: 'Loan Application Status', endpoint: '/reports/loans/applications/status', description: 'Applications grouped by pending, approved, and rejected status.', filters: { from: true, to: true, branchId: true, employeeId: true, loanType: true } },
      { id: 'personal-group-summary', name: 'Personal Loan vs Group Loan Summary', endpoint: '/reports/loans/type-summary', description: 'Personal-loan figures are live. Group-loan figures are unavailable until group loans are implemented.', filters: { from: true, to: true, branchId: true } },
      { id: 'outstanding-principal-interest', name: 'Outstanding Principal and Interest', endpoint: '/reports/loans/outstanding', description: 'Outstanding principal and interest by account.', filters: { from: true, to: true, branchId: true, employeeId: true, loanType: true } },
    ],
  },
  {
    id: 'collection-reports',
    title: 'Collection Reports',
    description: 'Monitor EMI collection, upcoming dues, overdue accounts, and efficiency.',
    icon: Banknote,
    reports: [
      { id: 'daily-collection', name: 'Daily Collection Report', endpoint: '/reports/collection/daily', description: 'EMI collected per collector for a selected period.', filters: { from: true, to: true, branchId: true, employeeId: true } },
      { id: 'due-upcoming-emi', name: 'Due and Upcoming EMI Report', endpoint: '/reports/collection/emi-schedule', description: 'Installments due or coming due within the selected period.', filters: { from: true, to: true, branchId: true, employeeId: true, loanType: true } },
      { id: 'overdue-defaulters', name: 'Overdue / Defaulters List', endpoint: '/reports/collection/overdue', description: 'Accounts with overdue installments and outstanding dues.', filters: { from: true, to: true, branchId: true, employeeId: true, loanType: true } },
      { id: 'collection-efficiency', name: 'Collection Efficiency', endpoint: '/reports/collection/efficiency', description: 'Compare collected amounts against amounts due.', filters: { from: true, to: true, branchId: true, employeeId: true } },
    ],
  },
  {
    id: 'branch-employee-reports',
    title: 'Branch and Employee Reports',
    description: 'Compare branch outcomes and employee or collector performance.',
    icon: Building2,
    reports: [
      { id: 'branch-performance', name: 'Branch-wise Performance', endpoint: '/reports/branches/performance', description: 'Compare personal and group loan disbursements, collections, scheduled dues, current outstanding balances, and collection efficiency by branch.', filters: { from: true, to: true, branchId: true } },
      { id: 'employee-performance', name: 'Employee / Collector Performance', endpoint: '/reports/employees/performance', description: 'Employee targets compared with achieved results.', filters: { from: true, to: true, branchId: true, employeeId: true } },
    ],
  },
  {
    id: 'financial-reports',
    title: 'Financial Reports',
    description: 'Review income, cash movements, and summarized profit and loss.',
    icon: ChartNoAxesCombined,
    reports: [
      { id: 'income-report', name: 'Income Report', endpoint: '/reports/financial/income', description: 'Interest, processing fees, and penalty income.', filters: { from: true, to: true, branchId: true } },
      { id: 'cash-book', name: 'Cash Book / Daily Cash Summary', endpoint: '/reports/financial/cash-book', description: 'Daily cash inflows, outflows, and closing balance.', filters: { from: true, to: true, branchId: true } },
      { id: 'profit-loss', name: 'Profit and Loss Summary', endpoint: '/reports/financial/profit-loss', description: 'Period income and expenditure summary.', filters: { from: true, to: true, branchId: true } },
    ],
  },
]

export const reportList: ReportCategory[] = reportCategories.map(category => ({
  id: category.id,
  title: category.title,
  description: category.description,
  reports: category.reports.map(report => ({
    ...report,
    path: `/reports/${category.id}/${report.id}`,
  })),
}))

export const allReports = reportList.flatMap(category =>
  category.reports.map(report => ({ ...report, categoryId: category.id, categoryTitle: category.title })),
)

export function getReportById(reportId: string) {
  return allReports.find(report => report.id === reportId)
}

export function getReportByPath(path: string) {
  return allReports.find(report => report.path === path)
}
