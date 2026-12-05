import { createMockDataset } from './mockTypes'
import type { LoanApplicationStatusRow } from '../types'

export const loanApplicationStatusMock = createMockDataset(
  { totalApplications: 4, pending: 1, approved: 2, rejected: 1 },
  [
    { id: 'APP-2601', applicationId: 'APP-2601', applicantName: 'Ananya Das', loanType: 'Personal', branchId: 'BR-MAIN', branchName: 'Main Branch', assignedEmployeeId: 'DT-EMP-1001', assignedEmployeeName: 'Priya Sen', requestedAmount: 125000, applicationDate: '2026-11-18', status: 'Approved' },
    { id: 'APP-2602', applicationId: 'APP-2602', applicantName: 'Uday Women Group', loanType: 'Group', branchId: 'BR-NORTH', branchName: 'North Branch', assignedEmployeeId: 'DT-EMP-1002', assignedEmployeeName: 'Amit Paul', requestedAmount: 210000, applicationDate: '2026-11-22', status: 'Approved' },
    { id: 'APP-2603', applicationId: 'APP-2603', applicantName: 'Rina Ghosh', loanType: 'Personal', branchId: 'BR-SOUTH', branchName: 'South Branch', assignedEmployeeId: 'DT-EMP-1003', assignedEmployeeName: 'Debjani Roy', requestedAmount: 80000, applicationDate: '2026-12-02', status: 'Pending' },
    { id: 'APP-2604', applicationId: 'APP-2604', applicantName: 'Sanjay Pal', loanType: 'Personal', branchId: 'BR-MAIN', branchName: 'Main Branch', assignedEmployeeId: 'DT-EMP-1001', assignedEmployeeName: 'Priya Sen', requestedAmount: 90000, applicationDate: '2026-11-25', status: 'Rejected' },
  ] satisfies LoanApplicationStatusRow[],
)
