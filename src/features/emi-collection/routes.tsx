import { Navigate, Route, Routes } from 'react-router-dom'
import type { LoanApplication } from '../loans/applications/types'
import EmiCollectionModule from './pages/EmiCollectionModule'
import './styles/emi-collection.css'

export default function EmiCollectionRoutes({ applications }: { applications: LoanApplication[] }) {
  return (
    <Routes>
      <Route path="/emi/dashboard" element={<EmiCollectionModule view="dashboard" />} />
      <Route path="/emi/daily" element={<EmiCollectionModule view="daily" />} />
      <Route path="/emi/demand" element={<EmiCollectionModule view="demand" />} />
      <Route path="/emi/agents" element={<EmiCollectionModule view="agents" />} />
      <Route path="/emi/history" element={<EmiCollectionModule view="history" />} />
      <Route path="/emi/receipts" element={<EmiCollectionModule view="receipts" />} />
      <Route path="/emi/verification" element={<EmiCollectionModule view="verification" />} />
      <Route path="/emi/payment" element={<EmiCollectionModule view="payment" applications={applications} />} />
      <Route path="/emi/reconciliation" element={<Navigate to="/emi/payment" replace />} />
      <Route path="/emi/overdue" element={<EmiCollectionModule view="overdue" />} />
      <Route path="/emi/reports" element={<EmiCollectionModule view="reports" />} />
      <Route path="*" element={<Navigate to="/emi/dashboard" replace />} />
    </Routes>
  )
}
