import { createMockDataset } from './mockTypes'
import type { DueUpcomingEmiRow } from '../types'

export const dueUpcomingEmiMock = createMockDataset(
  { dueCount: 2, dueAmount: 8400, upcomingCount: 1, upcomingAmount: 4200 },
  [
    { id: 'EMI-PL-2508-08', dueDate: '2026-12-05', loanId: 'PL-2508', borrowerName: 'Ananya Das', loanType: 'Personal', branchId: 'BR-MAIN', branchName: 'Main Branch', employeeId: 'DT-EMP-1001', employeeName: 'Priya Sen', emiAmount: 4200, status: 'Due' },
    { id: 'EMI-GL-2512-06', dueDate: '2026-12-05', loanId: 'GL-2512', borrowerName: 'Uday Women Group', loanType: 'Group', branchId: 'BR-NORTH', branchName: 'North Branch', employeeId: 'DT-EMP-1002', employeeName: 'Amit Paul', emiAmount: 4200, status: 'Due' },
    { id: 'EMI-PL-2510-03', dueDate: '2026-12-08', loanId: 'PL-2510', borrowerName: 'Rina Ghosh', loanType: 'Personal', branchId: 'BR-SOUTH', branchName: 'South Branch', employeeId: 'DT-EMP-1003', employeeName: 'Debjani Roy', emiAmount: 4200, status: 'Upcoming' },
  ] satisfies DueUpcomingEmiRow[],
)
