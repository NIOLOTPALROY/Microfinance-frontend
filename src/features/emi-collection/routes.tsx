import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import EmiCollectionWorkspace from './pages/EmiCollectionWorkspace'
import './styles/emi-collection.css'

export default function EmiCollectionRoutes() {
  const location = useLocation()
  const workspaceKey = `${location.pathname}${location.search}`
  return (
    <Routes>
      <Route path="/emi/dashboard" element={<EmiCollectionWorkspace key={workspaceKey} view="dashboard" />} />
      <Route path="/emi/collection" element={<EmiCollectionWorkspace key={workspaceKey} view="collection" />} />
      <Route path="/emi/history" element={<EmiCollectionWorkspace key={workspaceKey} view="history" />} />
      <Route path="/emi/payment-entry" element={<EmiCollectionWorkspace key={workspaceKey} view="entry" />} />
      <Route path="/emi/daily" element={<Navigate to="/emi/collection" replace />} />
      <Route path="/emi/demand" element={<Navigate to="/emi/collection" replace />} />
      <Route path="/emi/agents" element={<Navigate to="/emi/collection" replace />} />
      <Route path="/emi/receipts" element={<Navigate to="/emi/history" replace />} />
      <Route path="/emi/verification" element={<Navigate to="/emi/history" replace />} />
      <Route path="/emi/payment" element={<Navigate to="/emi/payment-entry" replace />} />
      <Route path="/emi/reconciliation" element={<Navigate to="/emi/collection" replace />} />
      <Route path="/emi/overdue" element={<Navigate to="/emi/collection?status=overdue" replace />} />
      <Route path="/emi/reports" element={<Navigate to="/emi/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/emi/dashboard" replace />} />
    </Routes>
  )
}
