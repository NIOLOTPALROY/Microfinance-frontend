import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ReportColumn, ReportPageSize, SortOrder } from '../types/report'
import EmptyState from './EmptyState'
import './report-components.css'

type Props<Row> = {
  columns: ReportColumn<Row>[]
  rows: Row[]
  getRowKey: (row: Row, index: number) => string
  page: number
  limit: ReportPageSize
  total: number
  sortBy: string
  sortOrder: SortOrder
  onPageChange: (page: number) => void
  onLimitChange: (limit: ReportPageSize) => void
  onSortChange: (sortBy: string, sortOrder: SortOrder) => void
  emptyTitle?: string
  emptyDescription?: string
  actions?: (row: Row) => ReactNode
}

export default function ReportTable<Row>({
  columns,
  rows,
  getRowKey,
  page,
  limit,
  total,
  sortBy,
  sortOrder,
  onPageChange,
  onLimitChange,
  onSortChange,
  emptyTitle,
  emptyDescription,
  actions,
}: Props<Row>) {
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const firstRow = total === 0 ? 0 : (page - 1) * limit + 1
  const lastRow = Math.min(page * limit, total)

  function sortColumn(key: string) {
    const nextOrder = sortBy === key && sortOrder === 'asc' ? 'desc' : 'asc'
    onSortChange(key, nextOrder)
  }

  return (
    <section className="reports-table-card" aria-label="Report results">
      <div className="reports-table-scroll">
        <table className="reports-table">
          <thead><tr>
            {columns.map(column => <th key={column.key} scope="col" aria-sort={
              sortBy === column.key ? (sortOrder === 'asc' ? 'ascending' : 'descending') : undefined
            }>
              {column.sortable === false
                ? column.label
                : <button type="button" onClick={() => sortColumn(column.key)}>{column.label}
                  {sortBy === column.key
                    ? (sortOrder === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />)
                    : <ArrowUpDown size={13} />}
                </button>}
            </th>)}
            {actions && <th scope="col">Actions</th>}
          </tr></thead>
          <tbody>{rows.map((row, index) => <tr key={getRowKey(row, index)}>
            {columns.map(column => <td key={column.key}>{column.getValue(row)}</td>)}
            {actions && <td>{actions(row)}</td>}
          </tr>)}</tbody>
        </table>
        {!rows.length && <EmptyState title={emptyTitle} description={emptyDescription} />}
      </div>
      <footer className="reports-table-pagination">
        <span>Showing {firstRow}–{lastRow} of {total}</span>
        <label>Rows per page
          <select value={limit} onChange={event => onLimitChange(Number(event.target.value) as ReportPageSize)}>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </label>
        <div><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)}><ChevronLeft size={15} /></button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" aria-label="Next page" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}><ChevronRight size={15} /></button>
        </div>
      </footer>
    </section>
  )
}
