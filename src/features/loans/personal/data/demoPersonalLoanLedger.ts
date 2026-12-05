export type PersonalLoanLedgerEntry = {
  accountNo: string
  customerName: string
  loanDate: string
  amount: number
  interest: number
  payable: number
  payment: number
  due: number
}

export const demoPersonalLoanLedger: PersonalLoanLedgerEntry[] = [
  { accountNo: '600797', customerName: 'Ananya Roy', loanDate: '2026-09-20', amount: 20000, interest: 2394, payable: 22394, payment: 10800, due: 11594 },
  { accountNo: '600798', customerName: 'Rahul Das', loanDate: '2026-09-20', amount: 10000, interest: 1197, payable: 11197, payment: 4400, due: 6797 },
  { accountNo: '600801', customerName: 'Meera Nandi', loanDate: '2026-09-20', amount: 10000, interest: 1197, payable: 11197, payment: 4800, due: 6397 },
  { accountNo: '600802', customerName: 'Sanjay Ghosh', loanDate: '2026-09-20', amount: 10000, interest: 1197, payable: 11197, payment: 5400, due: 5797 },
  { accountNo: '600816', customerName: 'Priyanka Saha', loanDate: '2026-09-20', amount: 10000, interest: 1197, payable: 11197, payment: 5000, due: 6197 },
  { accountNo: '600817', customerName: 'Arjun Mondal', loanDate: '2026-09-20', amount: 20000, interest: 2394, payable: 22394, payment: 22394, due: 0 },
  { accountNo: '600818', customerName: 'Fatima Begum', loanDate: '2026-09-20', amount: 15000, interest: 1796, payable: 16796, payment: 6600, due: 10196 },
  { accountNo: '600819', customerName: 'Kaberi Saha', loanDate: '2026-09-20', amount: 15000, interest: 1796, payable: 16796, payment: 6300, due: 10496 },
  { accountNo: '600800', customerName: 'Amit Dutta', loanDate: '2026-09-21', amount: 20000, interest: 2394, payable: 22394, payment: 8400, due: 13994 },
  { accountNo: '600814', customerName: 'Piya Sen', loanDate: '2026-09-21', amount: 70000, interest: 8377, payable: 78377, payment: 37800, due: 40577 },
  { accountNo: '600815', customerName: 'Rina Paul', loanDate: '2026-09-21', amount: 10000, interest: 1197, payable: 11197, payment: 4500, due: 6697 },
  { accountNo: '600803', customerName: 'Debasis Roy', loanDate: '2026-09-22', amount: 7500, interest: 898, payable: 8398, payment: 8398, due: 0 },
  { accountNo: '600813', customerName: 'Sumit Naskar', loanDate: '2026-09-25', amount: 30000, interest: 3591, payable: 33591, payment: 13800, due: 19791 },
  { accountNo: '600804', customerName: 'Mita Dey', loanDate: '2026-09-27', amount: 10000, interest: 1197, payable: 11197, payment: 4600, due: 6597 },
  { accountNo: '600812', customerName: 'Alok Ghosh', loanDate: '2026-09-27', amount: 5000, interest: 599, payable: 5599, payment: 2100, due: 3499 },
  { accountNo: '600810', customerName: 'Rupa Mondal', loanDate: '2026-09-29', amount: 10000, interest: 1197, payable: 11197, payment: 3800, due: 7397 },
  { accountNo: '600811', customerName: 'Kunal Saha', loanDate: '2026-09-29', amount: 2500, interest: 300, payable: 2800, payment: 350, due: 2450 },
  { accountNo: '600805', customerName: 'Suman Paul', loanDate: '2026-09-30', amount: 15000, interest: 1796, payable: 16796, payment: 5700, due: 11096 },
  { accountNo: '600809', customerName: 'Arup Ghosh', loanDate: '2026-09-30', amount: 7500, interest: 898, payable: 8398, payment: 2700, due: 5698 },
  { accountNo: '600806', customerName: 'Jyoti Sen', loanDate: '2026-10-01', amount: 20000, interest: 2394, payable: 22394, payment: 6000, due: 16394 },
  { accountNo: '600807', customerName: 'Tapas Roy', loanDate: '2026-10-03', amount: 20000, interest: 2394, payable: 22394, payment: 5900, due: 16494 },
  { accountNo: '600808', customerName: 'Bimal Dutta', loanDate: '2026-10-06', amount: 10000, interest: 1197, payable: 11197, payment: 1600, due: 9597 },
  { accountNo: '600820', customerName: 'Salma Khatun', loanDate: '2026-10-11', amount: 40000, interest: 4787, payable: 44787, payment: 5600, due: 39187 },
  { accountNo: '600821', customerName: 'Anup Saha', loanDate: '2026-10-15', amount: 5000, interest: 599, payable: 5599, payment: 600, due: 4999 },
]
