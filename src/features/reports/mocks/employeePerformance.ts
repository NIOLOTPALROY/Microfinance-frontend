import { createMockDataset } from './mockTypes'
import type { EmployeePerformanceRow } from '../types'

export const employeePerformanceMock = createMockDataset(
  { totalTarget: 480000, totalAchieved: 418000, achievementPercent: 87 },
  [
    { id: 'DT-EMP-1001', employeeId: 'DT-EMP-1001', employeeName: 'Priya Sen', branchId: 'BR-MAIN', branchName: 'Main Branch', periodDate: '2026-12-04', targetAmount: 180000, achievedAmount: 164000, achievementPercent: 91, loansServiced: 42 },
    { id: 'DT-EMP-1002', employeeId: 'DT-EMP-1002', employeeName: 'Amit Paul', branchId: 'BR-NORTH', branchName: 'North Branch', periodDate: '2026-12-04', targetAmount: 160000, achievedAmount: 132000, achievementPercent: 83, loansServiced: 38 },
    { id: 'DT-EMP-1003', employeeId: 'DT-EMP-1003', employeeName: 'Debjani Roy', branchId: 'BR-SOUTH', branchName: 'South Branch', periodDate: '2026-12-04', targetAmount: 140000, achievedAmount: 122000, achievementPercent: 87, loansServiced: 31 },
  ] satisfies EmployeePerformanceRow[],
)
