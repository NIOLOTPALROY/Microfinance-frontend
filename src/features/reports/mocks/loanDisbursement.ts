import { createMockDataset } from './mockTypes'
import type { LoanDisbursementRow } from '../types'

export const loanDisbursementMock = createMockDataset(
  { totalDisbursed: 415000, loanCount: 3, personalCount: 2, groupCount: 1 },
  [
    { id: 'DIS-2601', disbursementDate: '2026-12-01', loanId: 'PL-2601', borrowerName: 'Ananya Das', loanType: 'Personal', branchId: 'BR-MAIN', branchName: 'Main Branch', employeeId: 'DT-EMP-1001', employeeName: 'Priya Sen', amount: 125000 },
    { id: 'DIS-2602', disbursementDate: '2026-12-02', loanId: 'GL-2602', borrowerName: 'Uday Women Group', loanType: 'Group', branchId: 'BR-NORTH', branchName: 'North Branch', employeeId: 'DT-EMP-1002', employeeName: 'Amit Paul', amount: 210000 },
    { id: 'DIS-2603', disbursementDate: '2026-12-04', loanId: 'PL-2603', borrowerName: 'Rina Ghosh', loanType: 'Personal', branchId: 'BR-SOUTH', branchName: 'South Branch', employeeId: 'DT-EMP-1003', employeeName: 'Debjani Roy', amount: 80000 },
  ] satisfies LoanDisbursementRow[],
)
