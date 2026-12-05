import { createMockDataset } from './mockTypes'
import type { OverdueDefaulterRow } from '../types'

export const overdueDefaultersMock = createMockDataset(
  { overdueAccounts: 3, overdueInstallments: 5, overdueAmount: 21600 },
  [
    { id: 'PL-2416', loanId: 'PL-2416', borrowerName: 'Sanjay Pal', mobileNumber: '9000000201', loanType: 'Personal', branchId: 'BR-MAIN', branchName: 'Main Branch', employeeId: 'DT-EMP-1001', employeeName: 'Priya Sen', asOfDate: '2026-12-04', daysOverdue: 32, overdueInstallments: 2, overdueAmount: 8400 },
    { id: 'GL-2420', loanId: 'GL-2420', borrowerName: 'Naba Shakti Group', mobileNumber: '9000000202', loanType: 'Group', branchId: 'BR-NORTH', branchName: 'North Branch', employeeId: 'DT-EMP-1002', employeeName: 'Amit Paul', asOfDate: '2026-12-04', daysOverdue: 18, overdueInstallments: 2, overdueAmount: 8800 },
    { id: 'PL-2503', loanId: 'PL-2503', borrowerName: 'Mita Das', mobileNumber: '9000000203', loanType: 'Personal', branchId: 'BR-SOUTH', branchName: 'South Branch', employeeId: 'DT-EMP-1003', employeeName: 'Debjani Roy', asOfDate: '2026-12-04', daysOverdue: 7, overdueInstallments: 1, overdueAmount: 4400 },
  ] satisfies OverdueDefaulterRow[],
)
