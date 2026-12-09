import { Navigate, Route, Routes } from 'react-router-dom'
import ExpenseApprovalsPage from './pages/ExpenseApprovalsPage'
import ExpenseCategoriesPage from './pages/ExpenseCategoriesPage'
import ExpenseManagementPage from './pages/ExpenseManagementPage'
import ExpenseReportsPage from './pages/ExpenseReportsPage'
import RecurringExpensesPage from './pages/RecurringExpensesPage'
import './styles/expenses.css'

export default function ExpensesRoutes() {
  return (
    <Routes>
      <Route path="/finance/expenses" element={<ExpenseManagementPage />} />
      <Route path="/finance/expense-categories" element={<ExpenseCategoriesPage />} />
      <Route path="/finance/recurring-expenses" element={<RecurringExpensesPage />} />
      <Route path="/finance/expense-approvals" element={<ExpenseApprovalsPage />} />
      <Route path="/finance/expense-reports" element={<ExpenseReportsPage />} />
      <Route path="/finance/expense-reports/:reportId" element={<ExpenseReportsPage />} />
      <Route path="*" element={<Navigate to="/finance/expenses" replace />} />
    </Routes>
  )
}
