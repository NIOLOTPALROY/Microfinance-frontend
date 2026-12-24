type PermissionRequirement = readonly string[] | {
  all: readonly string[]
  any?: readonly string[]
}

const dashboardItemPermissions: Record<string, PermissionRequirement> = {
  Dashboard: ['dashboard.read'],
  Members: ['members.read', 'members.create'],
  'Register Member': { all: ['members.create', 'branches.read'] },
  'View Member': ['members.read'],
  'Personal Loans': ['personal_loans.read', 'personal_loans.create'],
  'All Loan Accounts': ['personal_loans.read'],
  'Loan Ledger': ['personal_loans.read'],
  'New Loan Application': { all: ['personal_loans.create', 'members.read'] },
  'Overdue Loans': ['personal_loans.read'],
  'Loan Calculator': ['personal_loans.read', 'personal_loans.create'],
  'Group Loans': ['group_loans.read', 'group_loans.create', 'group_loans.collect'],
  'Group Loan Dashboard': ['group_loans.read'],
  'Group Creation': { all: ['group_loans.create', 'members.read', 'branches.read'] },
  'View Group': ['group_loans.read'],
  'Group Loan Application': { all: ['group_loans.create', 'group_loans.read', 'members.read'] },
  'All Group Loans': ['group_loans.read'],
  'Overdue Group Loans': ['group_loans.read'],
  'Group Loan Calculator': ['group_loans.read', 'group_loans.create'],
  'Term Deposits (RD)': ['term_deposits.read', 'term_deposits.create'],
  'RD Dashboard': ['term_deposits.read'],
  'Open RD Account': { all: ['term_deposits.create', 'members.read'] },
  'RD Accounts': ['term_deposits.read'],
  'RD Collection': { all: ['term_deposits.read', 'term_deposits.collect'] },
  'Overdue RD': ['term_deposits.read'],
  'Maturity and Closure': { all: ['term_deposits.read', 'term_deposits.close'] },
  'RD Calculator': ['term_deposits.read', 'term_deposits.create'],
  'Loan Applications': {
    all: ['personal_loans.read', 'group_loans.read'],
  },
  'Pending Verification': {
    all: ['personal_loans.read', 'group_loans.read'],
  },
  'Loan Approval Queue': {
    all: ['personal_loans.read', 'group_loans.read'],
  },
  'Personal Loan Applications': { all: ['personal_loans.read'] },
  'Group Loan Applications': { all: ['group_loans.read'] },
  'Loan Disbursement': {
    all: ['personal_loans.read', 'group_loans.read'],
    any: ['personal_loans.disburse', 'group_loans.disburse'],
  },
  'EMI Collection': ['collections.read', 'collections.record'],
  'Collection Dashboard': ['collections.read'],
  'EMI Payment Entry': { all: ['collections.record', 'personal_loans.read'] },
  'Collect / Demand': { all: ['collections.read', 'collections.record', 'personal_loans.read'] },
  'Member Collection History': { all: ['collections.read', 'personal_loans.read'] },
  'Expenses Management': [
    'expenses.read',
    'expenses.create',
    'expenses.approve',
    'expenses.categories.read',
    'expenses.recurring.read',
  ],
  'Expense Dashboard': ['expenses.read'],
  'Add Expenses': ['expenses.create'],
  'All Expenses': ['expenses.read'],
  'Pending Approval': ['expenses.approve'],
  'Categories & Budgets': ['expenses.categories.read', 'expenses.categories.create', 'expenses.categories.update'],
  'Recurring Expenses': ['expenses.recurring.read'],
  'Expense Reports': ['expenses.read'],
  'Branch Management': ['branches.read', 'branches.create'],
  'All branches': ['branches.read'],
  'Branch performance': ['branches.read'],
  'Employee Management': [
    'employees.read',
    'employees.create',
    'hr.attendance.read',
    'hr.salary_records.read',
    'hr.salary_slips.read',
  ],
  'HR Dashboard': ['employees.read'],
  'All Employees': ['employees.read'],
  'Add Employee': { all: ['employees.read', 'employees.create', 'employees.permissions.manage', 'branches.read'] },
  'Offer Letters': { all: ['employees.read', 'hr.offer_letters.read'] },
  'Joining Letters': { all: ['employees.read', 'hr.joining_letters.read'] },
  Attendance: { all: ['employees.read', 'hr.attendance.read'] },
  'Leave Management': { all: ['employees.read', 'hr.leave_requests.read'] },
  'Salary Management': { all: ['employees.read', 'hr.salary_records.read'] },
  'Salary Slips': { all: ['employees.read', 'hr.salary_slips.read'] },
  'HR Reports': { all: ['employees.read', 'hr.reports.read'] },
  'Company Management': [
    'company.dashboard.read',
    'company.directors.read',
    'company.contributions.read',
    'company.contributions.create',
  ],
  'Company Dashboard': ['company.dashboard.read'],
  'Capital Contributions': ['company.contributions.read', 'company.contributions.create', 'company.contributions.verify'],
  Reports: ['reports.read'],
  'Loan Reports': ['reports.read'],
  'Collection Reports': ['reports.read'],
  'Branch and Employee Reports': ['reports.read'],
  'Financial Reports': ['reports.read'],
  'Template Engine': ['hr.templates.read', 'hr.templates.manage'],
}

export function canAccessDashboardItem(
  label: string,
  permissions: readonly string[],
  isAdmin: boolean,
): boolean {
  if (isAdmin) return true
  const requiredPermissions = dashboardItemPermissions[label]
  if (!requiredPermissions) return true
  if (!('all' in requiredPermissions)) {
    return requiredPermissions.some(permission => permissions.includes(permission))
  }
  return requiredPermissions.all.every(permission => permissions.includes(permission))
    && (!requiredPermissions.any
      || requiredPermissions.any.some(permission => permissions.includes(permission)))
}
