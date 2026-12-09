import type { CapitalContribution, Director } from '../types'

export const demoDirectors: Director[] = [
  { id: 'demo-director-1', directorId: 'DEMO-DIR-001', fullName: 'Director 1', status: 'Pending verification' },
  { id: 'demo-director-2', directorId: 'DEMO-DIR-002', fullName: 'Director 2', status: 'Pending verification' },
]

export const demoCapitalContributions: CapitalContribution[] = [
  {
    id: 'demo-contribution-1',
    directorId: 'DEMO-DIR-001',
    directorName: 'Director 1',
    amount: '400000',
    contributionType: 'Not classified',
    verificationStatus: 'Not verified',
    remarks: 'Illustrative amount only; transaction details are not provided.',
  },
  {
    id: 'demo-contribution-2',
    directorId: 'DEMO-DIR-002',
    directorName: 'Director 2',
    amount: '600000',
    contributionType: 'Not classified',
    verificationStatus: 'Not verified',
    remarks: 'Illustrative amount only; transaction details are not provided.',
  },
]

export const proposedDividendRights = [
  { name: 'Director 1', percentage: '50%' },
  { name: 'Director 2', percentage: '50%' },
] as const
