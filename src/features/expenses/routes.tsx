import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { demoExpenses } from './data/demoExpenseData'
import ExpenseApprovalsPage from './pages/ExpenseApprovalsPage'
import ExpenseCategoriesPage from './pages/ExpenseCategoriesPage'
import ExpenseManagementPage from './pages/ExpenseManagementPage'
import RecurringExpensesPage from './pages/RecurringExpensesPage'
import type { ExpenseRecord } from './types'
import './styles/expenses.css'

export default function ExpensesRoutes() {
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(demoExpenses)
  const expensePageProps = { expenses, onExpensesChange: setExpenses }

  return (
    <Routes>
      <Route path="/finance/expenses" element={<ExpenseManagementPage {...expensePageProps} view="dashboard" />} />
      <Route path="/finance/all-expenses" element={<ExpenseManagementPage {...expensePageProps} view="all" />} />
      <Route path="/finance/add-expense" element={<ExpenseManagementPage {...expensePageProps} view="add" />} />
      <Route path="/finance/expense-history" element={<Navigate to="/finance/all-expenses" replace />} />
      <Route path="/finance/expense-categories" element={<ExpenseCategoriesPage />} />
      <Route path="/finance/recurring-expenses" element={<RecurringExpensesPage />} />
      <Route path="/finance/expense-approvals" element={<ExpenseApprovalsPage />} />
      <Route path="*" element={<Navigate to="/finance/expenses" replace />} />
    </Routes>
  )
}
