import type {
  LoanAccount,
  LoanAccountSummary,
} from '../../loans/personal/services/personalLoanAccountService'

const demoLoanSeeds: [string, string, string, string, string, string, string][] = [
  ['600801', '222', 'Samar Majhi', '9876543210', 'Jamalpur', 'Personal Loan', 'Small business'],
  ['600843', '223', 'Anima Das', '9876543211', 'Jamalpur', 'Vehicle Loan', 'Two-wheeler'],
  ['600914', '224', 'Mina Khatun', '9876543212', 'Kalna', 'Gold Loan', 'Family expenses'],
  ['600928', '225', 'Rina Mondal', '9876543213', 'Jamalpur', 'Property Loan', 'Home repair'],
  ['600942', '226', 'Rahul Ghosh', '9876543214', 'Kalna', 'Personal Loan', 'Medical expenses'],
  ['600956', '227', 'Sujata Roy', '9876543215', 'Jamalpur', 'Vehicle Loan', 'Three-wheeler'],
  ['600970', '228', 'Imran Sk', '9876543216', 'Kalna', 'Gold Loan', 'Education'],
  ['600984', '229', 'Puja Dey', '9876543217', 'Jamalpur', 'Personal Loan', 'Small business'],
  ['600998', '230', 'Biplab Saha', '9876543218', 'Kalna', 'Property Loan', 'Home repair'],
  ['601012', '231', 'Kavita Bibi', '9876543219', 'Jamalpur', 'Personal Loan', 'Agriculture'],
  ['601026', '232', 'Arup Das', '9876543220', 'Kalna', 'Vehicle Loan', 'Two-wheeler'],
  ['601040', '233', 'Nasima Begum', '9876543221', 'Jamalpur', 'Gold Loan', 'Family expenses'],
  ['601054', '234', 'Manoj Pal', '9876543222', 'Kalna', 'Personal Loan', 'Medical expenses'],
  ['601068', '235', 'Soma Bala', '9876543223', 'Jamalpur', 'Property Loan', 'Home repair'],
  ['601082', '236', 'Jamal Mondal', '9876543224', 'Kalna', 'Personal Loan', 'Small business'],
  ['601096', '237', 'Purnima Koley', '9876543225', 'Jamalpur', 'Vehicle Loan', 'Two-wheeler'],
  ['601110', '238', 'Tapan Das', '9876543226', 'Kalna', 'Gold Loan', 'Agriculture'],
  ['601124', '239', 'Farida Khatun', '9876543227', 'Jamalpur', 'Personal Loan', 'Education'],
  ['601138', '240', 'Pradip Ghosh', '9876543228', 'Kalna', 'Property Loan', 'Home repair'],
  ['601152', '241', 'Lata Mondal', '9876543229', 'Jamalpur', 'Personal Loan', 'Small business'],
  ['601166', '242', 'Rakesh Saha', '9876543230', 'Kalna', 'Vehicle Loan', 'Three-wheeler'],
  ['601180', '243', 'Ayesha Bibi', '9876543231', 'Jamalpur', 'Gold Loan', 'Family expenses'],
  ['601194', '244', 'Nirmal Roy', '9876543232', 'Kalna', 'Personal Loan', 'Agriculture'],
  ['601208', '245', 'Mousumi Das', '9876543233', 'Jamalpur', 'Property Loan', 'Home repair'],
]

function createDemoAccount(seed: typeof demoLoanSeeds[number], index: number): LoanAccount {
  const [accountNo, memberId, customerName, mobileNumber, branch, product, purpose] = seed
  const amount = 10000 + index * 1500
  const interest = Math.round(amount * 0.12)
  const payable = amount + interest
  const installmentAmount = Math.round(payable / 12)
  const paidInstallmentCount = 3 + index % 6
  const schedule = Array.from({ length: 12 }, (_, installmentIndex) => {
    const installmentAmountForRow = installmentIndex === 11
      ? payable - installmentAmount * 11
      : installmentAmount
    const paidAmount = installmentIndex < paidInstallmentCount ? installmentAmountForRow : 0
    const dueDate = new Date(2026, installmentIndex, 15).toISOString().slice(0, 10)
    return {
      installmentNumber: installmentIndex + 1,
      dueDate,
      amount: installmentAmountForRow,
      paidAmount,
      status: paidAmount === installmentAmountForRow ? 'Paid' as const : 'Pending' as const,
    }
  })
  const payment = schedule.reduce((total, installment) => total + installment.paidAmount, 0)

  return {
    id: accountNo,
    accountNo,
    applicationId: `DEMO-APP-${accountNo}`,
    memberRecordId: `demo-member-${memberId}`,
    memberId,
    customerName,
    mobileNumber,
    branch,
    loanDate: '2026-01-15',
    amount,
    interest,
    payable,
    payment,
    due: payable - payment,
    status: 'Active',
    product,
    purpose,
    guarantor: {
      name: `${customerName.split(' ')[0]} Guardian`,
      relationship: 'Family',
      mobileNumber,
      address: branch,
      identityVerificationStatus: 'Verified',
    },
    schedule,
    transactions: schedule
      .filter(installment => installment.paidAmount > 0)
      .map(installment => ({
        id: `${accountNo}-PAY-${installment.installmentNumber}`,
        date: installment.dueDate,
        amount: installment.paidAmount,
        paymentMethod: 'Cash' as const,
        reference: null,
        receivedBy: 'Demo Teller',
      })),
  }
}

export const demoEmiLoanAccounts = demoLoanSeeds.map(createDemoAccount)

export const demoCollectionEmployees = [
  { id: 'DT-EMP-1001', name: 'Priya Sen' },
  { id: 'DT-EMP-1002', name: 'Amit Paul' },
  { id: 'DT-EMP-1003', name: 'Debjani Roy' },
]

export function createDemoAccountFromLedger(summary: LoanAccountSummary): LoanAccount {
  const baseDate = new Date(`${summary.loanDate}T00:00:00`)
  const scheduleStart = Number.isNaN(baseDate.getTime()) ? new Date(2026, 0, 15) : baseDate
  const installmentAmount = Math.round(summary.payable * 100 / 12) / 100
  let paidAmountRemaining = summary.payment
  const schedule = Array.from({ length: 12 }, (_, index) => {
    const amount = index === 11
      ? Math.round((summary.payable - installmentAmount * 11) * 100) / 100
      : installmentAmount
    const paidAmount = Math.min(amount, Math.max(0, paidAmountRemaining))
    paidAmountRemaining -= paidAmount
    const dueDate = new Date(
      scheduleStart.getFullYear(),
      scheduleStart.getMonth() + index + 1,
      scheduleStart.getDate(),
    ).toISOString().slice(0, 10)
    return {
      installmentNumber: index + 1,
      dueDate,
      amount,
      paidAmount,
      status: paidAmount >= amount ? 'Paid' as const : paidAmount > 0 ? 'Partial' as const : 'Pending' as const,
    }
  })

  return {
    ...summary,
    product: summary.product || 'Personal Loan',
    purpose: summary.purpose || 'Loan repayment',
    guarantor: summary.guarantor ?? {
      name: 'Demo guarantor',
      relationship: 'Family',
      mobileNumber: summary.mobileNumber,
      address: summary.branch,
      identityVerificationStatus: 'Pending',
    },
    schedule,
    transactions: [],
  }
}
