# Reports API Contract

The reports UI uses the authenticated backend endpoints through `services/reportsApi.ts`; the shared Axios client already includes `/api`. Example IDs and amounts in this document are illustrative, not production data.

## Shared request contract

All parameters are optional unless the report requires them. The backend should ignore filters not applicable to a report.

| Query parameter | Type | Description |
| --- | --- | --- |
| `from` | `YYYY-MM-DD` | Inclusive start date |
| `to` | `YYYY-MM-DD` | Inclusive end date |
| `branchId` | string | Branch identifier |
| `employeeId` | string | Assigned employee or collector identifier |
| `loanType` | `Personal` \| `Group` | Loan portfolio filter |
| `groupBy` | `daily` \| `monthly` \| `collector` | Daily or monthly disbursements, or collections by collector |
| `page` | positive integer | One-based page; defaults to `1` |
| `limit` | `10` \| `25` \| `50` | Page size; defaults to `10` |
| `sortBy` | string | Sortable response field |
| `sortOrder` | `asc` \| `desc` | Sort direction; defaults to `desc` |
| `search` | string | Search term across supported report fields |

Example:

```http
GET /api/reports/collection/daily?from=2026-12-01&to=2026-12-31&branchId=BR-NORTH&employeeId=DT-EMP-1002&page=1&limit=10&sortBy=collectionDate&sortOrder=desc&search=PL-2508
```

Every response uses this envelope:

```ts
{
  summary: Record<string, string | number>;
  data: Array<Record<string, string | number>>;
  pagination: { page: number; limit: number; total: number };
}
```

`summary` should reflect the applied filters, not only the current page. `pagination.total` is the number of matching rows before pagination. Amounts are INR numeric values, not formatted strings. Dates are ISO `YYYY-MM-DD`.

## Loan Reports

### Loan Disbursement Report

`GET /api/reports/loans/disbursement`

Relevant filters: `from`, `to`, `branchId`, `employeeId`, `loanType`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

Pass `groupBy=daily` (default) for individual disbursements, or `groupBy=monthly` for aggregated rows grouped by month, branch, employee, and loan type. Monthly rows use `month`, `branchId`, `branchName`, `employeeId`, `employeeName`, `loanType`, `loanCount`, and `amount`.

```json
{
  "summary": { "totalDisbursed": 415000, "loanCount": 3, "personalCount": 2, "groupCount": 1 },
  "data": [
    { "id": "DIS-2601", "disbursementDate": "2026-12-01", "loanId": "PL-2601", "borrowerName": "Ananya Das", "loanType": "Personal", "branchId": "BR-MAIN", "branchName": "Main Branch", "employeeId": "DT-EMP-1001", "employeeName": "Priya Sen", "amount": 125000 }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 5 }
}
```

### Active and Closed Loans

`GET /api/reports/loans/portfolio`

Relevant filters: `from`, `to`, `branchId`, `employeeId`, `loanType`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "activeLoans": 2, "closedLoans": 1, "totalOutstanding": 186500 },
  "data": [
    { "id": "PL-2508", "loanId": "PL-2508", "borrowerName": "Ananya Das", "loanType": "Personal", "branchId": "BR-MAIN", "branchName": "Main Branch", "employeeId": "DT-EMP-1001", "employeeName": "Priya Sen", "disbursementDate": "2026-04-15", "principalAmount": 150000, "outstandingAmount": 112500, "status": "Active" }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 3 }
}
```

### Loan Application Status

`GET /api/reports/loans/applications/status`

Relevant filters: `from`, `to`, `branchId`, `employeeId`, `loanType`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "totalApplications": 4, "pending": 1, "approved": 2, "rejected": 1 },
  "data": [
    { "id": "APP-2601", "applicationId": "APP-2601", "applicantName": "Ananya Das", "loanType": "Personal", "branchId": "BR-MAIN", "branchName": "Main Branch", "assignedEmployeeId": "DT-EMP-1001", "assignedEmployeeName": "Priya Sen", "requestedAmount": 125000, "applicationDate": "2026-11-18", "status": "Approved" }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 4 }
}
```

### Personal Loan vs Group Loan Summary

`GET /api/reports/loans/type-summary`

Relevant filters: `from`, `to`, `branchId`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "totalApplications": 25, "totalDisbursed": 2150000, "totalOutstanding": 1285000 },
  "data": [
    { "id": "BR-MAIN-personal", "loanType": "Personal", "branchId": "BR-MAIN", "branchName": "Main Branch", "periodDate": "2026-12-04", "applicationCount": 8, "approvedCount": 6, "disbursedAmount": 450000, "outstandingAmount": 240000 }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 2 }
}
```

### Outstanding Principal and Interest

`GET /api/reports/loans/outstanding`

Relevant filters: `from`, `to`, `branchId`, `employeeId`, `loanType`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "principalOutstanding": 186500, "interestOutstanding": 12400, "totalOutstanding": 198900 },
  "data": [
    { "id": "PL-2508", "loanId": "PL-2508", "borrowerName": "Ananya Das", "loanType": "Personal", "branchId": "BR-MAIN", "branchName": "Main Branch", "employeeId": "DT-EMP-1001", "employeeName": "Priya Sen", "asOfDate": "2026-12-04", "principalOutstanding": 112500, "interestOutstanding": 7500, "totalOutstanding": 120000 }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 2 }
}
```

## Collection Reports

### Daily Collection Report

`GET /api/reports/collection/daily`

Relevant filters: `from`, `to`, `branchId`, `employeeId`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "totalCollected": 20700, "collectionCount": 3, "collectorCount": 2 },
  "data": [
    { "id": "RCPT-8701", "collectionDate": "2026-12-04", "receiptId": "RCPT-8701", "collectorId": "DT-EMP-1002", "collectorName": "Amit Paul", "branchId": "BR-NORTH", "branchName": "North Branch", "loanId": "PL-2508", "amountCollected": 8500 }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 3 }
}
```

### Due and Upcoming EMI Report

`GET /api/reports/collection/emi-schedule`

Relevant filters: `from`, `to`, `branchId`, `employeeId`, `loanType`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "dueCount": 2, "dueAmount": 8400, "upcomingCount": 1, "upcomingAmount": 4200 },
  "data": [
    { "id": "EMI-PL-2508-08", "dueDate": "2026-12-05", "loanId": "PL-2508", "borrowerName": "Ananya Das", "loanType": "Personal", "branchId": "BR-MAIN", "branchName": "Main Branch", "employeeId": "DT-EMP-1001", "employeeName": "Priya Sen", "emiAmount": 4200, "status": "Due" }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 3 }
}
```

### Overdue / Defaulters List

`GET /api/reports/collection/overdue`

Relevant filters: `from`, `to`, `branchId`, `employeeId`, `loanType`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "overdueAccounts": 3, "overdueInstallments": 5, "overdueAmount": 21600 },
  "data": [
    { "id": "PL-2416", "loanId": "PL-2416", "borrowerName": "Sanjay Pal", "mobileNumber": "9000000201", "loanType": "Personal", "branchId": "BR-MAIN", "branchName": "Main Branch", "employeeId": "DT-EMP-1001", "employeeName": "Priya Sen", "asOfDate": "2026-12-04", "daysOverdue": 32, "overdueInstallments": 2, "overdueAmount": 8400 }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 3 }
}
```

### Collection Efficiency

`GET /api/reports/collection/efficiency`

The **Today** button sets `groupBy=collector` and uses the same date for `from` and `to` in Asia/Kolkata. This view groups personal and group loan receipts by the user who recorded each payment, including payments with no instalment due that day. It returns `amountCollected`, `paymentCount` and `collectorCount` in the summary. Each row contains `id` (collector ID), `collectorName`, `branchName`, `paymentCount` and `amountCollected`. Reset restores the standard efficiency report.

Relevant filters: `from`, `to`, `branchId`, `employeeId`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "amountDue": 85000, "amountCollected": 74800, "efficiencyPercent": 88 },
  "data": [
    { "id": "EFF-BR-MAIN", "branchId": "BR-MAIN", "branchName": "Main Branch", "employeeId": "DT-EMP-1001", "employeeName": "Priya Sen", "periodDate": "2026-12-04", "amountDue": 35000, "amountCollected": 32200, "efficiencyPercent": 92 }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 3 }
}
```

## Branch and Employee Reports

### Branch-wise Performance

`GET /api/reports/branches/performance`

Relevant filters: `from`, `to`, `branchId`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "totalDisbursed": 2400000, "totalCollected": 680000, "totalOutstanding": 1720000 },
  "data": [
    { "id": "BR-MAIN", "branchId": "BR-MAIN", "branchName": "Main Branch", "periodDate": "2026-12-04", "disbursedAmount": 980000, "collectedAmount": 302000, "outstandingAmount": 678000, "collectionEfficiency": 91 }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 3 }
}
```

### Employee / Collector Performance

`GET /api/reports/employees/performance`

Relevant filters: `from`, `to`, `branchId`, `employeeId`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "totalTarget": 480000, "totalAchieved": 418000, "achievementPercent": 87 },
  "data": [
    { "id": "DT-EMP-1001", "employeeId": "DT-EMP-1001", "employeeName": "Priya Sen", "branchId": "BR-MAIN", "branchName": "Main Branch", "periodDate": "2026-12-04", "targetAmount": 180000, "achievedAmount": 164000, "achievementPercent": 91, "loansServiced": 42 }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 3 }
}
```

## Financial Reports

### Income Report

`GET /api/reports/financial/income`

Relevant filters: `from`, `to`, `branchId`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "interestIncome": 98600, "processingFees": 12500, "penalties": 3600, "totalIncome": 114700 },
  "data": [
    { "id": "INC-1201", "incomeDate": "2026-12-01", "branchId": "BR-MAIN", "branchName": "Main Branch", "interestIncome": 34200, "processingFees": 4500, "penalties": 1200, "totalIncome": 39900 }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 3 }
}
```

### Cash Book / Daily Cash Summary

`GET /api/reports/financial/cash-book`

Relevant filters: `from`, `to`, `branchId`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": { "cashIn": 58100, "cashOut": 23500, "closingBalance": 184600 },
  "data": [
    { "id": "CASH-MAIN-1201", "date": "2026-12-01", "branchId": "BR-MAIN", "branchName": "Main Branch", "openingBalance": 150000, "cashIn": 18500, "cashOut": 8000, "closingBalance": 160500 }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 3 }
}
```

### Profit and Loss Summary

`GET /api/reports/financial/profit-loss`

Relevant filters: `from`, `to`, `branchId`, `page`, `limit`, `sortBy`, `sortOrder`, `search`.

```json
{
  "summary": {
    "totalInvestment": "Not recorded in demo data",
    "totalLoanAmountGiven": 415000,
    "interestIncome": 282200,
    "feeIncome": 34900,
    "penaltyIncome": 3600,
    "operatingExpenses": 200600,
    "netProfit": 120100
  },
  "data": [
    { "id": "2026-10-01-BR-MAIN", "period": "October 2026", "periodDate": "2026-10-01", "branchId": "BR-MAIN", "branchName": "Main Branch", "interestIncome": "Not recorded", "feeIncome": "Not recorded", "penaltyIncome": "Not recorded", "totalLoanAmountGiven": 415000, "operatingExpenses": 65000, "netProfit": "Not recorded" }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 3 }
}
```

`totalInvestment` is not currently recorded by this report. `totalLoanAmountGiven`
includes persisted personal-loan disbursements only; group-loan data is unavailable.
Interest, fee, and penalty income are returned as “Not recorded” because repayment
records do not allocate payments to those components. `netProfit` is therefore also
“Not recorded” rather than an estimate.

## Backend implementation notes

- The filters shown by the UI are driven by `constants/reportList.ts`; the backend may accept the common query parameters and ignore irrelevant ones.
- Use server-side authorization for branch-scoped access and any sensitive financial data.
- Keep monetary values numeric in JSON. The frontend formats them as INR.
- The frontend expects stable row identifiers (`id`) and sortable field names matching each response row.
- `reportsApi.ts` maps report IDs to the live backend endpoints; `USE_MOCK` is `false`.

### Report filter options

The branch and employee dropdowns request:

`GET /api/reports/filter-options`

```json
{
  "branches": [
    { "id": "BR-MAIN", "name": "Main Branch" },
    { "id": "BR-NORTH", "name": "North Branch" }
  ],
  "employees": [
    { "id": "DT-EMP-1001", "name": "Priya Sen" },
    { "id": "DT-EMP-1002", "name": "Amit Paul" }
  ]
}
```
