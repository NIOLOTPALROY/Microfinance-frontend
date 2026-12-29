export const employeePermissionGroups = [
  {
    label: 'Dashboard',
    permissions: [{ value: 'dashboard.read', label: 'View dashboard' }],
  },
  {
    label: 'Members',
    permissions: [
      { value: 'members.read', label: 'View members' },
      { value: 'members.create', label: 'Register members' },
      { value: 'members.update', label: 'Update member profiles' },
      { value: 'members.deactivate', label: 'Delete members' },
    ],
  },
  {
    label: 'Member files',
    permissions: [
      { value: 'member_files.upload', label: 'Upload member files' },
      { value: 'member_files.download', label: 'Download member files' },
    ],
  },
  {
    label: 'Member assessment',
    permissions: [{ value: 'member_assessment.credit_check', label: 'Run credit checks' }],
  },
  {
    label: 'Personal loans',
    permissions: [
      { value: 'personal_loans.read', label: 'View personal loans' },
      { value: 'personal_loans.create', label: 'Create applications' },
      { value: 'personal_loans.update', label: 'Update loan records' },
      { value: 'personal_loans.verify', label: 'Verify applications' },
      { value: 'personal_loans.approve', label: 'Approve applications' },
      { value: 'personal_loans.disburse', label: 'Disburse or reject loans' },
      { value: 'personal_loans.disbursement_proof.read', label: 'View disbursement proof' },
      { value: 'personal_loans.disbursement_proof.upload', label: 'Upload disbursement proof' },
      { value: 'personal_loans.upi_claims.review', label: 'Review UPI payment claims' },
    ],
  },
  {
    label: 'EMI collections',
    permissions: [
      { value: 'collections.read', label: 'View collection schedule and history' },
      { value: 'collections.record', label: 'Record collections' },
    ],
  },
  {
    label: 'Mobile payments',
    permissions: [
      { value: 'mobile_payments.submit', label: 'Submit Android EMI payments for review (requires View personal loans)' },
      { value: 'mobile_payments.review', label: 'Accept or reject mobile payments in the panel' },
    ],
  },
  {
    label: 'Group loans',
    permissions: [
      { value: 'group_loans.read', label: 'View groups, applications, and accounts' },
      { value: 'group_loans.create', label: 'Create groups and applications' },
      { value: 'group_loans.update', label: 'Update group loan records' },
      { value: 'group_loans.verify', label: 'Verify group applications' },
      { value: 'group_loans.approve', label: 'Approve group applications' },
      { value: 'group_loans.disburse', label: 'Disburse group loans' },
      { value: 'group_loans.collect', label: 'Record group loan repayments' },
    ],
  },
  {
    label: 'Term deposits (RD)',
    permissions: [
      { value: 'term_deposits.read', label: 'View RD accounts' },
      { value: 'term_deposits.create', label: 'Open RD accounts' },
      { value: 'term_deposits.collect', label: 'Record RD collections' },
      { value: 'term_deposits.close', label: 'Close RD accounts' },
    ],
  },
  {
    label: 'Expenses',
    permissions: [
      { value: 'expenses.read', label: 'View expenses' },
      { value: 'expenses.create', label: 'Create expenses' },
      { value: 'expenses.update', label: 'Update expenses' },
      { value: 'expenses.approve', label: 'Approve or reject expenses' },
      { value: 'expenses.pay', label: 'Record expense payments' },
    ],
  },
  {
    label: 'Expense categories',
    permissions: [
      { value: 'expenses.categories.read', label: 'View categories and budgets' },
      { value: 'expenses.categories.create', label: 'Create categories' },
      { value: 'expenses.categories.update', label: 'Update categories and budgets' },
      { value: 'expenses.categories.deactivate', label: 'Deactivate categories' },
    ],
  },
  {
    label: 'Recurring expenses',
    permissions: [
      { value: 'expenses.recurring.read', label: 'View recurring schedules' },
      { value: 'expenses.recurring.create', label: 'Create schedules and draft expenses' },
      { value: 'expenses.recurring.update', label: 'Pause or resume schedules' },
    ],
  },
  {
    label: 'Branches',
    permissions: [
      { value: 'branches.read', label: 'View branches' },
      { value: 'branches.create', label: 'Create branches' },
      { value: 'branches.update', label: 'Update branches' },
      { value: 'branches.deactivate', label: 'Deactivate branches' },
    ],
  },
  {
    label: 'Employees',
    permissions: [
      { value: 'employees.read', label: 'View employee profiles' },
      { value: 'employees.create', label: 'Create employees' },
      { value: 'employees.update', label: 'Update employee profiles' },
      { value: 'employees.deactivate', label: 'Deactivate employees' },
      { value: 'employees.status.manage', label: 'Change employee account status' },
      { value: 'employees.permissions.manage', label: 'Assign employee permissions' },
    ],
  },
  {
    label: 'HR templates',
    permissions: [
      { value: 'hr.templates.read', label: 'View templates' },
      { value: 'hr.templates.manage', label: 'Upload and configure templates' },
    ],
  },
  {
    label: 'Offer letters',
    permissions: [
      { value: 'hr.offer_letters.read', label: 'View offer letters' },
      { value: 'hr.offer_letters.create', label: 'Create offer letters' },
      { value: 'hr.offer_letters.update', label: 'Update offer letter status' },
    ],
  },
  {
    label: 'Joining letters',
    permissions: [
      { value: 'hr.joining_letters.read', label: 'View joining letters' },
      { value: 'hr.joining_letters.create', label: 'Issue joining letters' },
      { value: 'hr.joining_letters.update', label: 'Acknowledge joining letters' },
    ],
  },
  {
    label: 'Attendance',
    permissions: [
      { value: 'hr.attendance.read', label: 'View attendance' },
      { value: 'hr.attendance.manage', label: 'Mark or update attendance' },
    ],
  },
  {
    label: 'Leave requests',
    permissions: [
      { value: 'hr.leave_requests.read', label: 'View leave requests' },
      { value: 'hr.leave_requests.create', label: 'Record leave requests' },
      { value: 'hr.leave_requests.review', label: 'Approve or reject leave' },
    ],
  },
  {
    label: 'Salary records',
    permissions: [
      { value: 'hr.salary_records.read', label: 'View salary records' },
      { value: 'hr.salary_records.create', label: 'Create salary records' },
      { value: 'hr.salary_records.update', label: 'Update salary records' },
    ],
  },
  {
    label: 'Salary slips',
    permissions: [
      { value: 'hr.salary_slips.read', label: 'View salary slips' },
      { value: 'hr.salary_slips.generate', label: 'Generate salary slips' },
      { value: 'hr.salary_slips.update', label: 'Approve or mark slips paid' },
    ],
  },
  {
    label: 'HR reports',
    permissions: [{ value: 'hr.reports.read', label: 'View HR reports' }],
  },
  {
    label: 'Company dashboard',
    permissions: [{ value: 'company.dashboard.read', label: 'View company dashboard' }],
  },
  {
    label: 'Company directors',
    permissions: [
      { value: 'company.directors.read', label: 'View directors' },
      { value: 'company.directors.create', label: 'Add directors' },
      { value: 'company.directors.update', label: 'Update or deactivate directors' },
    ],
  },
  {
    label: 'Capital contributions',
    permissions: [
      { value: 'company.contributions.read', label: 'View contributions' },
      { value: 'company.contributions.create', label: 'Record contributions' },
      { value: 'company.contributions.verify', label: 'Verify or reject contributions' },
    ],
  },
  {
    label: 'Reports',
    permissions: [{ value: 'reports.read', label: 'View reports' }],
  },
] as const

export const allEmployeePermissions = employeePermissionGroups.flatMap(
  group => group.permissions.map(permission => permission.value),
)
