export type ReportRowValue = string | number
export type ReportRow = Record<string, ReportRowValue>

export type LoanDisbursementRow = ReportRow & {
  id: string; disbursementDate: string; loanId: string; borrowerName: string; loanType: 'Personal' | 'Group'
  branchId: string; branchName: string; employeeId: string; employeeName: string; amount: number
}
export type MonthlyLoanDisbursementRow = ReportRow & {
  id: string; month: string; branchId: string; branchName: string; employeeId: string
  employeeName: string; loanType: 'Personal' | 'Group'; loanCount: number; amount: number
}
export type ActiveClosedLoanRow = ReportRow & {
  id: string; loanId: string; borrowerName: string; loanType: 'Personal' | 'Group'; branchId: string
  branchName: string; employeeId: string; employeeName: string; disbursementDate: string; principalAmount: number; outstandingAmount: number; status: 'Active' | 'Closed'
}
export type LoanApplicationStatusRow = ReportRow & {
  id: string; applicationId: string; applicantName: string; loanType: 'Personal' | 'Group'
  branchId: string; branchName: string; assignedEmployeeId: string; assignedEmployeeName: string; requestedAmount: number; applicationDate: string
  status: 'Pending' | 'Approved' | 'Rejected'
}
export type LoanTypeSummaryRow = ReportRow & {
  id: string; loanType: 'Personal' | 'Group'; branchId: string; branchName: string; periodDate: string
  applicationCount: number; approvedCount: number; disbursedAmount: number; outstandingAmount: number
}
export type OutstandingLoanRow = ReportRow & {
  id: string; loanId: string; borrowerName: string; loanType: 'Personal' | 'Group'
  branchId: string; branchName: string; employeeId: string; employeeName: string; asOfDate: string
  principalOutstanding: number; interestOutstanding: number; totalOutstanding: number
}
export type DailyCollectionRow = ReportRow & {
  id: string; collectionDate: string; receiptId: string; collectorId: string; collectorName: string
  branchId: string; branchName: string; loanId: string; amountCollected: number
}
export type DueUpcomingEmiRow = ReportRow & {
  id: string; dueDate: string; loanId: string; borrowerName: string; loanType: 'Personal' | 'Group'
  branchId: string; branchName: string; employeeId: string; employeeName: string; emiAmount: number
  status: 'Due' | 'Upcoming'
}
export type OverdueDefaulterRow = ReportRow & {
  id: string; loanId: string; borrowerName: string; mobileNumber: string; loanType: 'Personal' | 'Group'
  branchId: string; branchName: string; employeeId: string; employeeName: string; asOfDate: string
  daysOverdue: number; overdueInstallments: number; overdueAmount: number
}
export type CollectionEfficiencyRow = ReportRow & {
  id: string; branchId: string; branchName: string; employeeId: string; employeeName: string
  periodDate: string; amountDue: number; amountCollected: number; efficiencyPercent: number
}
export type BranchPerformanceRow = ReportRow & {
  id: string; branchId: string; branchName: string; asOfDate: string; disbursedAmount: number
  loansDisbursed: number; collectedAmount: number; amountDue: number; outstandingAmount: number
  activeAccounts: number; closedAccounts: number; collectionEfficiency: number
}
export type EmployeePerformanceRow = ReportRow & {
  id: string; employeeId: string; employeeName: string; branchId: string; branchName: string
  periodDate: string; targetAmount: number; achievedAmount: number; achievementPercent: number; loansServiced: number
}
export type IncomeReportRow = ReportRow & {
  id: string; incomeDate: string; branchId: string; branchName: string
  interestIncome: number; processingFees: number; penalties: number; totalIncome: number
}
export type CashBookRow = ReportRow & {
  id: string; date: string; branchId: string; branchName: string
  openingBalance: number; cashIn: number; cashOut: number; closingBalance: number
}
export type ProfitLossRow = ReportRow & {
  id: string; period: string; periodDate: string; branchId: string; branchName: string
  interestIncome: number; feeIncome: number; penaltyIncome: number; operatingExpenses: number; netProfit: number
}
