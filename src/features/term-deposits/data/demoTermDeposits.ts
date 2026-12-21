import { addFrequencyPeriods, addMonthsToDate, calculateRDMaturity, getDaysUntil, getLocalDateInputValue } from '../utils/rdCalculations'
import type { RDAccount, RDFrequency, RDMember } from '../types'

export const demoRDMembers: RDMember[] = [
  { id: 'MEM-10482', name: 'Ananya Roy', mobile: '9876543210', branch: 'Main Branch', groupName: 'Udaya Women’s Group', kycStatus: 'Verified' },
  { id: 'MEM-10461', name: 'Rahul Das', mobile: '9830012345', branch: 'North Branch', groupName: 'Shakti Sangha', kycStatus: 'Verified' },
  { id: 'MEM-10398', name: 'Meera Nandi', mobile: '9903128745', branch: 'South Branch', groupName: 'Pragati Mahila Dal', kycStatus: 'Verified' },
  { id: 'MEM-10288', name: 'Priyanka Saha', mobile: '9830782154', branch: 'Main Branch', groupName: 'Udaya Women’s Group', kycStatus: 'Verified' },
  { id: 'MEM-10486', name: 'Rupa Nandi', mobile: '9007123486', branch: 'Main Branch', groupName: 'Udaya Women’s Group', kycStatus: 'Pending' },
]

const today = getLocalDateInputValue()

function createDemoAccount(
  id: string,
  member: RDMember,
  installmentAmount: number,
  annualRate: number,
  tenurePeriods: number,
  frequency: RDFrequency,
  monthsSinceStart: number,
  paidInstallments: number,
  status: RDAccount['status'],
  daysOverdue = 0,
): RDAccount {
  const startDate = addMonthsToDate(today, -monthsSinceStart)
  const maturityDate = addFrequencyPeriods(startDate, tenurePeriods, frequency)
  const maturity = calculateRDMaturity(installmentAmount, annualRate, tenurePeriods, frequency, startDate)
  const nextDueDate = addFrequencyPeriods(startDate, paidInstallments, frequency)
  const calculatedDaysOverdue = status === 'Overdue'
    ? Math.max(daysOverdue, Math.max(0, -getDaysUntil(nextDueDate, today)))
    : daysOverdue
  return {
    id,
    member,
    nomineeName: member.name === 'Ananya Roy' ? 'Subir Roy' : 'Family nominee',
    nomineeRelationship: member.name === 'Ananya Roy' ? 'Husband' : 'Spouse',
    nomineeDateOfBirth: '1985-03-14',
    nomineeProof: 'Aadhaar (on file)',
    productName: 'Term Deposit (RD)',
    installmentAmount,
    frequency,
    annualRate,
    tenurePeriods,
    lockPeriod: Math.min(3, tenurePeriods),
    lockPeriodFrequency: 'Monthly',
    gracePeriodDays: 5,
    startDate,
    maturityDate,
    maturityAmount: maturity.maturityAmount,
    interestEarned: maturity.interestEarned,
    paidInstallments,
    collectedBy: 'Anwar Hossain',
    status,
    daysOverdue: calculatedDaysOverdue,
  }
}

export const demoRDAccounts: RDAccount[] = [
  createDemoAccount('RD-2026-00128', demoRDMembers[0], 1000, 6.5, 12, 'Monthly', 11, 11, 'Active'),
  createDemoAccount('RD-2026-00119', demoRDMembers[1], 1500, 7, 12, 'Monthly', 8, 7, 'Overdue', 8),
  createDemoAccount('RD-2026-00094', demoRDMembers[2], 2000, 6.5, 6, 'Monthly', 9, 6, 'Matured'),
  createDemoAccount('RD-2026-00110', demoRDMembers[3], 750, 7, 24, 'Monthly', 4, 4, 'Active'),
]
