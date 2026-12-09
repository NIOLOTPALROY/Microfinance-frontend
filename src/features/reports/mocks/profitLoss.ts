import { createMockDataset } from './mockTypes'
import type { ProfitLossRow } from '../types'

export const profitLossMock = createMockDataset(
  {
    totalInvestment: 'Not recorded',
    totalLoanAmountGiven: 415000,
    interestIncome: 282200,
    feeIncome: 34900,
    penaltyIncome: 3600,
    operatingExpenses: 200600,
    netProfit: 120100,
  },
  [
    { id: 'PL-2026-10', period: 'October 2026', periodDate: '2026-10-01', branchId: 'BR-MAIN', branchName: 'Main Branch', interestIncome: 90200, feeIncome: 10800, penaltyIncome: 0, operatingExpenses: 65000, netProfit: 36000 },
    { id: 'PL-2026-11', period: 'November 2026', periodDate: '2026-11-01', branchId: 'BR-NORTH', branchName: 'North Branch', interestIncome: 93400, feeIncome: 11600, penaltyIncome: 0, operatingExpenses: 67200, netProfit: 37800 },
    { id: 'PL-2026-12-MAIN', period: 'December 2026', periodDate: '2026-12-01', branchId: 'BR-MAIN', branchName: 'Main Branch', interestIncome: 34200, feeIncome: 4500, penaltyIncome: 1200, operatingExpenses: 0, netProfit: 39900 },
    { id: 'PL-2026-12-NORTH', period: 'December 2026', periodDate: '2026-12-01', branchId: 'BR-NORTH', branchName: 'North Branch', interestIncome: 38600, feeIncome: 5000, penaltyIncome: 1600, operatingExpenses: 0, netProfit: 45200 },
    { id: 'PL-2026-12-SOUTH', period: 'December 2026', periodDate: '2026-12-01', branchId: 'BR-SOUTH', branchName: 'South Branch', interestIncome: 25800, feeIncome: 3000, penaltyIncome: 800, operatingExpenses: 68400, netProfit: -38800 },
  ] satisfies ProfitLossRow[],
)
