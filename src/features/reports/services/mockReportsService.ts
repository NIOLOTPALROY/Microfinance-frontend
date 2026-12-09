import { mockReportDatasets } from '../mocks'
import type { ReportFilters, ReportResponse, ReportRow, ReportSummary } from '../types'

const dateFields = ['date', 'disbursementDate', 'applicationDate', 'collectionDate', 'dueDate', 'incomeDate', 'periodDate', 'asOfDate']

function rowDate(row: ReportRow) {
  const dateField = dateFields.find(field => typeof row[field] === 'string')
  return dateField ? String(row[dateField]).slice(0, 10) : ''
}

function filterRows(rows: ReportRow[], filters: ReportFilters) {
  const search = filters.search.trim().toLowerCase()
  return rows.filter(row => {
    const branchId = row.branchId
    const employeeId = row.employeeId ?? row.assignedEmployeeId ?? row.collectorId
    const rowLoanType = row.loanType
    const date = rowDate(row)

    if (filters.branchId && branchId !== filters.branchId) return false
    if (filters.employeeId && employeeId !== filters.employeeId) return false
    if (filters.loanType && rowLoanType && rowLoanType !== filters.loanType) return false
    if (filters.from && date && date < filters.from) return false
    if (filters.to && date && date > filters.to) return false
    if (search && !Object.values(row).some(value => String(value).toLowerCase().includes(search))) return false
    return true
  })
}

function groupDisbursementsByMonth(rows: ReportRow[]) {
  const grouped = new Map<string, ReportRow>()
  rows.forEach(row => {
    const date = String(row.disbursementDate ?? '')
    const month = date.slice(0, 7)
    const groupKey = [month, row.branchId, row.employeeId, row.loanType].join('|')
    const current = grouped.get(groupKey)
    if (current) {
      current.loanCount = Number(current.loanCount) + 1
      current.amount = Number(current.amount) + Number(row.amount)
      return
    }

    grouped.set(groupKey, {
      id: groupKey,
      month,
      branchId: row.branchId,
      branchName: row.branchName,
      employeeId: row.employeeId,
      employeeName: row.employeeName,
      loanType: row.loanType,
      loanCount: 1,
      amount: Number(row.amount),
    })
  })
  return [...grouped.values()]
}

function sum(rows: ReportRow[], key: string) {
  return rows.reduce((total, row) => total + (typeof row[key] === 'number' ? row[key] as number : 0), 0)
}

function countWhere(rows: ReportRow[], key: string, value: string) {
  return rows.filter(row => row[key] === value).length
}

function summarize(reportId: string, rows: ReportRow[], fallback: ReportSummary, filters: ReportFilters): ReportSummary {
  switch (reportId) {
    case 'loan-disbursement':
      return {
        totalDisbursed: sum(rows, 'amount'),
        loanCount: rows.some(row => typeof row.loanCount === 'number') ? sum(rows, 'loanCount') : rows.length,
        personalCount: rows.filter(row => row.loanType === 'Personal').reduce((total, row) => total + (typeof row.loanCount === 'number' ? row.loanCount : 1), 0),
        groupCount: rows.filter(row => row.loanType === 'Group').reduce((total, row) => total + (typeof row.loanCount === 'number' ? row.loanCount : 1), 0),
      }
    case 'active-closed-loans':
      return { activeLoans: countWhere(rows, 'status', 'Active'), closedLoans: countWhere(rows, 'status', 'Closed'), totalOutstanding: sum(rows, 'outstandingAmount') }
    case 'loan-application-status':
      return { totalApplications: rows.length, pending: countWhere(rows, 'status', 'Pending'), approved: countWhere(rows, 'status', 'Approved'), rejected: countWhere(rows, 'status', 'Rejected') }
    case 'personal-group-summary':
      return { totalApplications: sum(rows, 'applicationCount'), totalDisbursed: sum(rows, 'disbursedAmount'), totalOutstanding: sum(rows, 'outstandingAmount') }
    case 'outstanding-principal-interest':
      return { principalOutstanding: sum(rows, 'principalOutstanding'), interestOutstanding: sum(rows, 'interestOutstanding'), totalOutstanding: sum(rows, 'totalOutstanding') }
    case 'daily-collection':
      return { totalCollected: sum(rows, 'amountCollected'), collectionCount: rows.length, collectorCount: new Set(rows.map(row => row.collectorId)).size }
    case 'due-upcoming-emi':
      return { dueCount: countWhere(rows, 'status', 'Due'), dueAmount: sum(rows.filter(row => row.status === 'Due'), 'emiAmount'), upcomingCount: countWhere(rows, 'status', 'Upcoming'), upcomingAmount: sum(rows.filter(row => row.status === 'Upcoming'), 'emiAmount') }
    case 'overdue-defaulters':
      return { overdueAccounts: rows.length, overdueInstallments: sum(rows, 'overdueInstallments'), overdueAmount: sum(rows, 'overdueAmount') }
    case 'collection-efficiency': {
      const amountDue = sum(rows, 'amountDue')
      const amountCollected = sum(rows, 'amountCollected')
      return { amountDue, amountCollected, efficiencyPercent: amountDue ? Math.round((amountCollected / amountDue) * 100) : 0 }
    }
    case 'branch-performance':
      return { totalDisbursed: sum(rows, 'disbursedAmount'), totalCollected: sum(rows, 'collectedAmount'), totalOutstanding: sum(rows, 'outstandingAmount') }
    case 'employee-performance': {
      const totalTarget = sum(rows, 'targetAmount')
      const totalAchieved = sum(rows, 'achievedAmount')
      return { totalTarget, totalAchieved, achievementPercent: totalTarget ? Math.round((totalAchieved / totalTarget) * 100) : 0 }
    }
    case 'income-report':
      return { interestIncome: sum(rows, 'interestIncome'), processingFees: sum(rows, 'processingFees'), penalties: sum(rows, 'penalties'), totalIncome: sum(rows, 'totalIncome') }
    case 'cash-book':
      return { cashIn: sum(rows, 'cashIn'), cashOut: sum(rows, 'cashOut'), closingBalance: rows.at(-1)?.closingBalance as number ?? 0 }
    case 'profit-loss': {
      const selectedBranchPeriods = new Set(rows.map(row =>
        `${row.branchId}|${String(row.periodDate ?? '').slice(0, 7)}`,
      ))
      const totalLoanAmountGiven = sum(filterRows(mockReportDatasets['loan-disbursement'].data, {
        ...filters,
        employeeId: '',
        loanType: '',
        search: '',
      }).filter(row => selectedBranchPeriods.has(
        `${row.branchId}|${String(row.disbursementDate ?? '').slice(0, 7)}`,
      )), 'amount')
      const totalIncome = sum(rows, 'interestIncome') + sum(rows, 'feeIncome') + sum(rows, 'penaltyIncome')
      const operatingExpenses = sum(rows, 'operatingExpenses')
      return {
        totalInvestment: 'Not recorded',
        totalLoanAmountGiven,
        interestIncome: sum(rows, 'interestIncome'),
        feeIncome: sum(rows, 'feeIncome'),
        penaltyIncome: sum(rows, 'penaltyIncome'),
        operatingExpenses,
        netProfit: totalIncome - operatingExpenses,
      }
    }
    default:
      return fallback
  }
}

function compareRows(a: ReportRow, b: ReportRow, key: string, order: ReportFilters['sortOrder']) {
  const left = a[key]
  const right = b[key]
  const result = typeof left === 'number' && typeof right === 'number'
    ? left - right
    : String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true, sensitivity: 'base' })
  return order === 'asc' ? result : -result
}

export async function fetchMockReport(reportId: string, filters: ReportFilters, signal: AbortSignal): Promise<ReportResponse<ReportRow>> {
  await Promise.resolve()
  if (signal.aborted) throw new DOMException('The report request was cancelled.', 'AbortError')
  const dataset = mockReportDatasets[reportId]
  if (!dataset) throw new Error(`No demo dataset is configured for report "${reportId}".`)

  let filteredRows = filterRows(dataset.data, filters)
  if (reportId === 'loan-disbursement' && filters.groupBy === 'monthly') {
    filteredRows = groupDisbursementsByMonth(filteredRows)
  }
  if (filters.sortBy) filteredRows = [...filteredRows].sort((a, b) => compareRows(a, b, filters.sortBy, filters.sortOrder))
  const total = filteredRows.length
  const page = Math.min(filters.page, Math.max(1, Math.ceil(total / filters.limit)))
  const start = (page - 1) * filters.limit
  return {
    summary: summarize(reportId, filteredRows, dataset.summary, filters),
    data: filteredRows.slice(start, start + filters.limit),
    pagination: { page, limit: filters.limit, total },
  }
}
