import { createMockDataset } from './mockTypes'
import type { DailyCollectionRow } from '../types'

export const dailyCollectionMock = createMockDataset(
  { totalCollected: 20700, collectionCount: 3, collectorCount: 2 },
  [
    { id: 'RCPT-8701', collectionDate: '2026-12-04', receiptId: 'RCPT-8701', collectorId: 'DT-EMP-1002', collectorName: 'Amit Paul', branchId: 'BR-NORTH', branchName: 'North Branch', loanId: 'PL-2508', amountCollected: 8500 },
    { id: 'RCPT-8702', collectionDate: '2026-12-04', receiptId: 'RCPT-8702', collectorId: 'DT-EMP-1001', collectorName: 'Priya Sen', branchId: 'BR-MAIN', branchName: 'Main Branch', loanId: 'GL-2512', amountCollected: 7200 },
    { id: 'RCPT-8703', collectionDate: '2026-12-04', receiptId: 'RCPT-8703', collectorId: 'DT-EMP-1002', collectorName: 'Amit Paul', branchId: 'BR-NORTH', branchName: 'North Branch', loanId: 'PL-2510', amountCollected: 5000 },
  ] satisfies DailyCollectionRow[],
)
