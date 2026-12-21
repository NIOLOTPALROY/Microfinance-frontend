# AM Door To Door Micro Foundation Dashboard

The AM Door To Door Micro Foundation admin UI is a React, TypeScript, and Vite application. Sign-in, session restoration, and sign-out use the server's cookie-based authentication API.

## Development

```sh
npm install
npm run dev
```

Vite uses `.env.development` with `http://localhost:3001` when running
`npm run dev`. To run the local client against the production API instead, use:

```sh
npm run dev -- --mode production
```

This loads `.env.production`, which points to `https://micro.ironcloude.co.in`.
`npm run build` also uses `.env.production` automatically. The production API
must have HTTPS enabled before production mode can authenticate. These
`VITE_` values are public client configuration; do not put secrets in them.

## Validation

```sh
npm run lint
npm run build
```

## Source structure

```text
src/
  app/
    App.tsx
  services/
    apiClient.ts
  assets/
  features/
    auth/
      components/
      context/
      hooks/
      pages/
      services/
        authService.ts
      styles/
      types.ts
    dashboard/
      components/
      data/
      pages/
      styles/
      types.ts
    members/
      data/
      pages/
      styles/
      types.ts
  index.css
  main.tsx
```

Each feature owns its pages, components, styles, and data. `app/App.tsx` composes the auth-protected dashboard flow, while `main.tsx` mounts the app. `AuthProvider` restores the session and `ProtectedRoute` provides generic role, permission, and branch checks. See [AUTH_API_DOCUMENTATION.md](./AUTH_API_DOCUMENTATION.md) for the API contract. The API base URL comes from `VITE_API_BASE_URL` in the env file selected by Vite's mode.

## Members demo

The Members menu includes member registration and a searchable directory with profile viewing, editing, and deletion. Member records are held in memory for the current dashboard session only; refresh clears changes. Registration files and KYC/bank details are not uploaded or retained, and no backend is connected.

## Recurring deposits frontend preview

The Term Deposits (RD) menu includes the RD dashboard, account opening, account list, collections, overdue follow-up, maturity/closure, and a maturity calculator. Account opening lets staff set the product name (default: “Term Deposit (RD)”), annual interest rate, daily/weekly/monthly/yearly deposit frequency, and a manual tenure counted in deposits at the selected frequency. The lock period has its own daily/weekly/monthly/yearly frequency and cannot extend beyond the RD maturity date. A 0–30 day grace period is supported before an instalment is marked overdue and late fees apply. Early closure stays unavailable until the lock period has elapsed from the account start date, while maturity payouts remain available. Member and account records are fictional demo data; account opening, collections, and closure updates are held in memory only and are not sent to a backend. The maturity preview assumes each deposit is made at the start of its frequency period and quarterly compounding; confirm product rules and calculation details with the backend before using it for production payouts.

## Authentication integration status

The login UI supports email, password visibility, loading and error feedback. Password recovery and token refresh are not yet implemented by the server.

## Company management frontend preview

The Company Management menu contains director, shareholder/equity, capital contribution, profit and loss, dividend, approval/history, and report screens. Its two contribution amounts and proposed 50% / 50% dividend rights are explicitly demo-only. The contribution amounts do not calculate share ownership, and proposed dividend rights are not verified or used to create allocations.

Company-management forms, approvals, exports, and payment actions are disabled until the separate backend provides verified records and server-enforced permissions, compliance checks, transactions, and audit history. `src/features/company-management/services/companyManagementApi.ts` contains the typed frontend API boundary; its endpoint paths are provisional and must be aligned with the backend engineer's API contract before enabling mutations.

## Office expenses frontend preview

Finance Management includes the Office Expenses dashboard and register, category budgets, recurring expense schedules, approval history, and expense report catalog. All visible records and budget/chart values are isolated in `src/features/expenses/data/demoExpenseData.ts` and are fictional UI fixtures. Expense forms validate or preview values only; approvals, payments, recurring draft generation, category changes, and exports are not submitted or simulated.

`src/features/expenses/services/expensesApi.ts` defines the typed frontend API boundary for expenses, categories, recurring templates, approvals, payments, and reports. Its routes are provisional. Coordinate response shapes, branch identifiers, permissions, audit behavior, and attachment handling with the backend engineer before enabling writes or loading demo fixtures as production data.
