import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react'
import './report-components.css'

type Props = {
  onExportExcel?: () => void
  onExportPdf?: () => void
  onPrint?: () => void
  disabled?: boolean
}

export default function ExportButtons({
  onExportExcel,
  onExportPdf,
  onPrint = () => window.print(),
  disabled = false,
}: Props) {
  return (
    <div className="reports-export-buttons" aria-label="Export report">
      <button type="button" onClick={onExportExcel} disabled={disabled || !onExportExcel} title="Downloads an Excel-compatible CSV file"><FileSpreadsheet size={15} /> Export Excel (CSV)</button>
      <button type="button" onClick={onExportPdf} disabled={disabled || !onExportPdf}><FileText size={15} /> Export PDF</button>
      <button type="button" onClick={onPrint} disabled={disabled}><Printer size={15} /> Print</button>
      <span className="reports-export-hint"><Download size={12} /> Exports available in report views</span>
    </div>
  )
}
