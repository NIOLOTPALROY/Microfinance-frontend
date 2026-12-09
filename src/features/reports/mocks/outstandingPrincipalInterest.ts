import { createMockDataset } from './mockTypes'
import type { OutstandingLoanRow } from '../types'

export const outstandingPrincipalInterestMock = createMockDataset(
  { principalOutstanding: 186500, interestOutstanding: 12400, totalOutstanding: 198900 },
  [
    { id: 'PL-2508', loanId: 'PL-2508', borrowerName: 'Ananya Das', loanType: 'Personal', branchId: 'BR-MAIN', branchName: 'Main Branch', employeeId: 'DT-EMP-1001', employeeName: 'Priya Sen', asOfDate: '2026-12-04', principalOutstanding: 112500, interestOutstanding: 7500, totalOutstanding: 120000 },
    { id: 'GL-2512', loanId: 'GL-2512', borrowerName: 'Uday Women Group', loanType: 'Group', branchId: 'BR-NORTH', branchName: 'North Branch', employeeId: 'DT-EMP-1002', employeeName: 'Amit Paul', asOfDate: '2026-12-04', principalOutstanding: 74000, interestOutstanding: 4900, totalOutstanding: 78900 },
  ] satisfies OutstandingLoanRow[],
)
