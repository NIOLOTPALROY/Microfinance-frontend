import { createMockDataset } from './mockTypes'
import type { LoanTypeSummaryRow } from '../types'

export const personalGroupSummaryMock = createMockDataset(
  { totalApplications: 25, totalDisbursed: 2150000, totalOutstanding: 1285000 },
  [
    { id: 'BR-MAIN-personal', loanType: 'Personal', branchId: 'BR-MAIN', branchName: 'Main Branch', periodDate: '2026-12-04', applicationCount: 8, approvedCount: 6, disbursedAmount: 450000, outstandingAmount: 240000 },
    { id: 'BR-MAIN-group', loanType: 'Group', branchId: 'BR-MAIN', branchName: 'Main Branch', periodDate: '2026-12-04', applicationCount: 3, approvedCount: 3, disbursedAmount: 550000, outstandingAmount: 320000 },
    { id: 'BR-NORTH-personal', loanType: 'Personal', branchId: 'BR-NORTH', branchName: 'North Branch', periodDate: '2026-12-04', applicationCount: 5, approvedCount: 4, disbursedAmount: 250000, outstandingAmount: 140000 },
    { id: 'BR-NORTH-group', loanType: 'Group', branchId: 'BR-NORTH', branchName: 'North Branch', periodDate: '2026-12-04', applicationCount: 2, approvedCount: 2, disbursedAmount: 350000, outstandingAmount: 230000 },
    { id: 'BR-SOUTH-personal', loanType: 'Personal', branchId: 'BR-SOUTH', branchName: 'South Branch', periodDate: '2026-12-04', applicationCount: 5, approvedCount: 4, disbursedAmount: 250000, outstandingAmount: 145000 },
    { id: 'BR-SOUTH-group', loanType: 'Group', branchId: 'BR-SOUTH', branchName: 'South Branch', periodDate: '2026-12-04', applicationCount: 2, approvedCount: 1, disbursedAmount: 300000, outstandingAmount: 210000 },
  ] satisfies LoanTypeSummaryRow[],
)
