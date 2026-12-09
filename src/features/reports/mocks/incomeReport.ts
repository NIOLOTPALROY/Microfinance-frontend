import { createMockDataset } from './mockTypes'
import type { IncomeReportRow } from '../types'

export const incomeReportMock = createMockDataset(
  { interestIncome: 98600, processingFees: 12500, penalties: 3600, totalIncome: 114700 },
  [
    { id: 'INC-1201', incomeDate: '2026-12-01', branchId: 'BR-MAIN', branchName: 'Main Branch', interestIncome: 34200, processingFees: 4500, penalties: 1200, totalIncome: 39900 },
    { id: 'INC-1202', incomeDate: '2026-12-02', branchId: 'BR-NORTH', branchName: 'North Branch', interestIncome: 38600, processingFees: 5000, penalties: 1600, totalIncome: 45200 },
    { id: 'INC-1203', incomeDate: '2026-12-04', branchId: 'BR-SOUTH', branchName: 'South Branch', interestIncome: 25800, processingFees: 3000, penalties: 800, totalIncome: 29600 },
  ] satisfies IncomeReportRow[],
)
