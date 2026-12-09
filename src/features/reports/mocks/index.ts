import { activeClosedLoansMock } from './activeClosedLoans'
import { branchPerformanceMock } from './branchPerformance'
import { cashBookMock } from './cashBook'
import { collectionEfficiencyMock } from './collectionEfficiency'
import { dailyCollectionMock } from './dailyCollection'
import { dueUpcomingEmiMock } from './dueUpcomingEmi'
import { employeePerformanceMock } from './employeePerformance'
import { incomeReportMock } from './incomeReport'
import { loanApplicationStatusMock } from './loanApplicationStatus'
import { loanDisbursementMock } from './loanDisbursement'
import { outstandingPrincipalInterestMock } from './outstandingPrincipalInterest'
import { overdueDefaultersMock } from './overdueDefaulters'
import { personalGroupSummaryMock } from './personalGroupSummary'
import { profitLossMock } from './profitLoss'
import type { ReportRow } from '../types'
import type { MockReportDataset } from './mockTypes'

export const mockReportDatasets: Record<string, MockReportDataset<ReportRow>> = {
  'loan-disbursement': loanDisbursementMock,
  'active-closed-loans': activeClosedLoansMock,
  'loan-application-status': loanApplicationStatusMock,
  'personal-group-summary': personalGroupSummaryMock,
  'outstanding-principal-interest': outstandingPrincipalInterestMock,
  'daily-collection': dailyCollectionMock,
  'due-upcoming-emi': dueUpcomingEmiMock,
  'overdue-defaulters': overdueDefaultersMock,
  'collection-efficiency': collectionEfficiencyMock,
  'branch-performance': branchPerformanceMock,
  'employee-performance': employeePerformanceMock,
  'income-report': incomeReportMock,
  'cash-book': cashBookMock,
  'profit-loss': profitLossMock,
}

export const demoReportFilterOptions = {
  branches: [
    { id: 'BR-MAIN', name: 'Main Branch' },
    { id: 'BR-NORTH', name: 'North Branch' },
    { id: 'BR-SOUTH', name: 'South Branch' },
  ],
  employees: [
    { id: 'DT-EMP-1001', name: 'Priya Sen' },
    { id: 'DT-EMP-1002', name: 'Amit Paul' },
    { id: 'DT-EMP-1003', name: 'Debjani Roy' },
  ],
}
