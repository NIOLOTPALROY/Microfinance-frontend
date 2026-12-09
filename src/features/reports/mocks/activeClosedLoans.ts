import { createMockDataset } from './mockTypes'
import type { ActiveClosedLoanRow } from '../types'

export const activeClosedLoansMock = createMockDataset(
  { activeLoans: 2, closedLoans: 1, totalOutstanding: 186500 },
  [
    { id: 'PL-2508', loanId: 'PL-2508', borrowerName: 'Ananya Das', loanType: 'Personal', branchId: 'BR-MAIN', branchName: 'Main Branch', employeeId: 'DT-EMP-1001', employeeName: 'Priya Sen', disbursementDate: '2026-04-15', principalAmount: 150000, outstandingAmount: 112500, status: 'Active' },
    { id: 'GL-2512', loanId: 'GL-2512', borrowerName: 'Uday Women Group', loanType: 'Group', branchId: 'BR-NORTH', branchName: 'North Branch', employeeId: 'DT-EMP-1002', employeeName: 'Amit Paul', disbursementDate: '2026-06-02', principalAmount: 240000, outstandingAmount: 74000, status: 'Active' },
    { id: 'PL-2404', loanId: 'PL-2404', borrowerName: 'Mita Das', loanType: 'Personal', branchId: 'BR-SOUTH', branchName: 'South Branch', employeeId: 'DT-EMP-1003', employeeName: 'Debjani Roy', disbursementDate: '2025-03-10', principalAmount: 60000, outstandingAmount: 0, status: 'Closed' },
  ] satisfies ActiveClosedLoanRow[],
)
