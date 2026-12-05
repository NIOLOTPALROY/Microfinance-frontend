import { createMockDataset } from './mockTypes'
import type { CashBookRow } from '../types'

export const cashBookMock = createMockDataset(
  { cashIn: 58100, cashOut: 23500, closingBalance: 184600 },
  [
    { id: 'CASH-MAIN-1201', date: '2026-12-01', branchId: 'BR-MAIN', branchName: 'Main Branch', openingBalance: 150000, cashIn: 18500, cashOut: 8000, closingBalance: 160500 },
    { id: 'CASH-NORTH-1202', date: '2026-12-02', branchId: 'BR-NORTH', branchName: 'North Branch', openingBalance: 160500, cashIn: 22000, cashOut: 9500, closingBalance: 173000 },
    { id: 'CASH-SOUTH-1204', date: '2026-12-04', branchId: 'BR-SOUTH', branchName: 'South Branch', openingBalance: 173000, cashIn: 17600, cashOut: 6000, closingBalance: 184600 },
  ] satisfies CashBookRow[],
)
