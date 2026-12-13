export const hrWorkflowPageNames = [
  'Offer Letters',
  'Joining Letters',
  'Attendance',
  'Leave Management',
  'Salary Management',
  'Salary Slips',
  'HR Reports',
] as const

export type HrWorkflowPageName = (typeof hrWorkflowPageNames)[number]
