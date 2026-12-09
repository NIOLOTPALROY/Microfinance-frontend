import { createMockDataset } from './mockTypes'
import type { BranchPerformanceRow } from '../types'

export const branchPerformanceMock = createMockDataset(
  { totalDisbursed: 2400000, totalCollected: 680000, totalOutstanding: 1720000 },
  [
    { id: 'BR-MAIN', branchId: 'BR-MAIN', branchName: 'Main Branch', periodDate: '2026-12-04', disbursedAmount: 980000, collectedAmount: 302000, outstandingAmount: 678000, collectionEfficiency: 91 },
    { id: 'BR-NORTH', branchId: 'BR-NORTH', branchName: 'North Branch', periodDate: '2026-12-04', disbursedAmount: 820000, collectedAmount: 218000, outstandingAmount: 602000, collectionEfficiency: 86 },
    { id: 'BR-SOUTH', branchId: 'BR-SOUTH', branchName: 'South Branch', periodDate: '2026-12-04', disbursedAmount: 600000, collectedAmount: 160000, outstandingAmount: 440000, collectionEfficiency: 88 },
  ] satisfies BranchPerformanceRow[],
)
