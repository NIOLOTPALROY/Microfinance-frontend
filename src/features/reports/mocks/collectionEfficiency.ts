import { createMockDataset } from './mockTypes'
import type { CollectionEfficiencyRow } from '../types'

export const collectionEfficiencyMock = createMockDataset(
  { amountDue: 85000, amountCollected: 74800, efficiencyPercent: 88 },
  [
    { id: 'EFF-BR-MAIN', branchId: 'BR-MAIN', branchName: 'Main Branch', employeeId: 'DT-EMP-1001', employeeName: 'Priya Sen', periodDate: '2026-12-04', amountDue: 35000, amountCollected: 32200, efficiencyPercent: 92 },
    { id: 'EFF-BR-NORTH', branchId: 'BR-NORTH', branchName: 'North Branch', employeeId: 'DT-EMP-1002', employeeName: 'Amit Paul', periodDate: '2026-12-04', amountDue: 30000, amountCollected: 24600, efficiencyPercent: 82 },
    { id: 'EFF-BR-SOUTH', branchId: 'BR-SOUTH', branchName: 'South Branch', employeeId: 'DT-EMP-1003', employeeName: 'Debjani Roy', periodDate: '2026-12-04', amountDue: 20000, amountCollected: 18000, efficiencyPercent: 90 },
  ] satisfies CollectionEfficiencyRow[],
)
