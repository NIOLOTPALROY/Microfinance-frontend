import type { AgentRecord, CollectionPayment, CollectionRecord, OverdueRecord } from '../types'

export const emiBranches = ['Main Branch', 'North Branch', 'South Branch', 'East Branch']
export const emiAgents = ['Rahul Sen', 'Priya Das', 'Arjun Patel', 'Meera Nair', 'Karan Singh']

export const demoCollections: CollectionRecord[] = [
  { id: 'EC-1001', memberId: 'M-1041', memberName: 'Riya Sharma', mobile: '9876500101', loanAccount: 'PL-2026-0141', loanType: 'Personal Loan', branch: 'Main Branch', agent: 'Rahul Sen', dueDate: '2026-12-07', installmentNumber: 8, scheduledEmi: 5200, previouslyPaid: 0, outstanding: 5200, lateFeeDue: 0, advanceBalance: 0, status: 'Overdue', paidAmount: 0 },
  { id: 'EC-1002', memberId: 'M-1088', memberName: 'Ananya Roy', mobile: '9876500108', loanAccount: 'GL-2026-0088', loanType: 'Group Loan', branch: 'North Branch', agent: 'Priya Das', dueDate: '2026-12-07', installmentNumber: 12, scheduledEmi: 3800, previouslyPaid: 1800, outstanding: 2000, lateFeeDue: 0, advanceBalance: 0, status: 'Partially Paid', paidAmount: 1800 },
  { id: 'EC-1003', memberId: 'M-1124', memberName: 'Suman Das', mobile: '9876500124', loanAccount: 'BL-2026-0224', loanType: 'Business Loan', branch: 'South Branch', agent: 'Arjun Patel', dueDate: '2026-12-08', installmentNumber: 6, scheduledEmi: 7500, previouslyPaid: 0, outstanding: 7500, lateFeeDue: 0, advanceBalance: 0, status: 'Pending', paidAmount: 0 },
  { id: 'EC-1004', memberId: 'M-1192', memberName: 'Kabir Khan', mobile: '9876500192', loanAccount: 'PL-2026-0192', loanType: 'Personal Loan', branch: 'East Branch', agent: 'Meera Nair', dueDate: '2026-12-07', installmentNumber: 10, scheduledEmi: 4600, previouslyPaid: 4600, outstanding: 0, lateFeeDue: 0, advanceBalance: 0, status: 'Paid', paidAmount: 4600 },
  { id: 'EC-1005', memberId: 'M-1218', memberName: 'Neha Gupta', mobile: '9876500218', loanAccount: 'GL-2026-0318', loanType: 'Group Loan', branch: 'Main Branch', agent: 'Karan Singh', dueDate: '2026-12-09', installmentNumber: 4, scheduledEmi: 2900, previouslyPaid: 0, outstanding: 2900, lateFeeDue: 0, advanceBalance: 0, status: 'Pending', paidAmount: 0 },
  { id: 'EC-1006', memberId: 'M-1255', memberName: 'Farhan Ali', mobile: '9876500255', loanAccount: 'BL-2026-0255', loanType: 'Business Loan', branch: 'North Branch', agent: 'Rahul Sen', dueDate: '2026-12-06', installmentNumber: 9, scheduledEmi: 6100, previouslyPaid: 0, outstanding: 6100, lateFeeDue: 0, advanceBalance: 0, status: 'Overdue', paidAmount: 0 },
]

export const demoPayments: CollectionPayment[] = [
  {
    transactionId: 'TXN-EMI-260001', receiptNumber: 'RCP-260001', recordId: 'EC-1002', memberId: 'M-1088', memberName: 'Ananya Roy',
    loanAccount: 'GL-2026-0088', branch: 'North Branch', installmentNumber: 12, scheduledEmi: 3800, amount: 1800,
    paymentDate: '2026-12-07', paymentMethod: 'UPI', transactionReference: 'UPI2607H441', agent: 'Priya Das',
    remarks: 'Partial EMI collection', verificationStatus: 'Verified', allocations: [{ installmentNumber: 12, scheduledAmount: 3800, appliedAmount: 1800, remainingAmount: 2000 }],
    advanceAmount: 0, remainingBalance: 2000, submittedAt: '2026-12-07 10:18', submittedBy: 'Priya Das',
    verificationHistory: ['2026-12-07 10:18 Submitted', '2026-12-07 11:05 Verified by Branch Manager'],
  },
  {
    transactionId: 'TXN-EMI-260002', receiptNumber: 'RCP-260002', recordId: 'EC-1004', memberId: 'M-1192', memberName: 'Kabir Khan',
    loanAccount: 'PL-2026-0192', branch: 'East Branch', installmentNumber: 10, scheduledEmi: 4600, amount: 4600,
    paymentDate: '2026-12-07', paymentMethod: 'Cash', transactionReference: 'CASH-260702', agent: 'Meera Nair',
    remarks: 'Cash EMI collection', verificationStatus: 'Pending Verification', allocations: [{ installmentNumber: 10, scheduledAmount: 4600, appliedAmount: 4600, remainingAmount: 0 }],
    advanceAmount: 0, remainingBalance: 0, submittedAt: '2026-12-07 12:32', submittedBy: 'Meera Nair',
    verificationHistory: ['2026-12-07 12:32 Submitted for verification'],
  },
]

export const demoAgents: AgentRecord[] = [
  { id: 'AG-01', name: 'Rahul Sen', employeeId: 'EMP-014', branch: 'Main Branch', area: 'Central Zone', members: 38, dailyTarget: 25000, collected: 22150, pending: 2850, transactions: 14 },
  { id: 'AG-02', name: 'Priya Das', employeeId: 'EMP-027', branch: 'North Branch', area: 'North Market', members: 31, dailyTarget: 22000, collected: 23850, pending: 0, transactions: 16 },
  { id: 'AG-03', name: 'Arjun Patel', employeeId: 'EMP-031', branch: 'South Branch', area: 'South Colony', members: 42, dailyTarget: 30000, collected: 18200, pending: 11800, transactions: 11 },
]

export const demoOverdues: OverdueRecord[] = [
  { id: 'OD-1', memberId: 'M-1041', memberName: 'Riya Sharma', loanAccount: 'PL-2026-0141', branch: 'Main Branch', agent: 'Rahul Sen', dueInstallment: 8, dueDate: '2026-12-01', daysOverdue: 6, outstanding: 5200, previousCollection: 0, followUpStatus: 'Follow-up Required' },
  { id: 'OD-2', memberId: 'M-1255', memberName: 'Farhan Ali', loanAccount: 'BL-2026-0255', branch: 'North Branch', agent: 'Rahul Sen', dueInstallment: 9, dueDate: '2026-12-04', daysOverdue: 3, outstanding: 6100, previousCollection: 1000, followUpStatus: 'Contacted' },
  { id: 'OD-3', memberId: 'M-1301', memberName: 'Mira Sen', loanAccount: 'GL-2026-0401', branch: 'East Branch', agent: 'Meera Nair', dueInstallment: 5, dueDate: '2026-11-28', daysOverdue: 9, outstanding: 3400, previousCollection: 0, followUpStatus: 'Promise to Pay' },
]
