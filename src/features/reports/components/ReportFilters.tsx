import { useEffect, useRef, useState } from 'react'
import { RotateCcw, Search } from 'lucide-react'
import type { ReportFilterConfig, ReportFilterOptions, ReportFilters } from '../types/report'
import './report-components.css'

type Props = {
  filters: ReportFilters
  config: ReportFilterConfig
  options?: ReportFilterOptions
  onChange: (changes: Partial<ReportFilters>) => void
}

export default function ReportFiltersBar({ filters, config, options = {}, onChange }: Props) {
  const [searchState, setSearchState] = useState(() => ({
    source: filters.search,
    value: filters.search,
  }))
  const onChangeRef = useRef(onChange)
  const searchTimer = useRef<number | null>(null)
  const isVisible = (key: keyof ReportFilterConfig) => config[key] === true

  if (searchState.source !== filters.search) {
    setSearchState({ source: filters.search, value: filters.search })
  }

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => () => {
    if (searchTimer.current !== null) window.clearTimeout(searchTimer.current)
  }, [])

  function updateSearch(value: string) {
    setSearchState(current => ({ ...current, value }))
    if (searchTimer.current !== null) window.clearTimeout(searchTimer.current)
    searchTimer.current = window.setTimeout(() => {
      onChangeRef.current({ search: value, page: 1 })
      searchTimer.current = null
    }, 350)
  }

  return (
    <section className="reports-filters" aria-label="Report filters">
      {isVisible('from') && <label>
        <span>From date</span>
        <input type="date" value={filters.from} onChange={event => onChange({ from: event.target.value, page: 1 })} />
      </label>}
      {isVisible('to') && <label>
        <span>To date</span>
        <input type="date" value={filters.to} onChange={event => onChange({ to: event.target.value, page: 1 })} />
      </label>}
      {isVisible('branchId') && <label>
        <span>Branch</span>
        <select value={filters.branchId} onChange={event => onChange({ branchId: event.target.value, page: 1 })}>
          <option value="">All branches</option>
          {(options.branches ?? []).map(branch => <option value={branch.id} key={branch.id}>{branch.name}</option>)}
        </select>
      </label>}
      {isVisible('employeeId') && <label>
        <span>Employee / collector</span>
        <select value={filters.employeeId} onChange={event => onChange({ employeeId: event.target.value, page: 1 })}>
          <option value="">All employees</option>
          {(options.employees ?? []).map(employee => <option value={employee.id} key={employee.id}>{employee.name}</option>)}
        </select>
      </label>}
      {isVisible('loanType') && <label>
        <span>Loan type</span>
        <select value={filters.loanType} onChange={event => onChange({ loanType: event.target.value as ReportFilters['loanType'], page: 1 })}>
          <option value="">All loan types</option>
          <option value="Personal">Personal</option>
          <option value="Group">Group</option>
        </select>
      </label>}
      {isVisible('groupBy') && <label>
        <span>Disbursement view</span>
        <select value={filters.groupBy || 'daily'} onChange={event => onChange({ groupBy: event.target.value as ReportFilters['groupBy'], page: 1, sortBy: '' })}>
          <option value="daily">Daily</option>
          <option value="monthly">Monthly</option>
        </select>
      </label>}
      <label className="reports-filters__search">
        <span>Search report rows</span>
        <span className="reports-search-input"><Search size={15} aria-hidden="true" /><input type="search" value={searchState.value} placeholder="Search..." onChange={event => updateSearch(event.target.value)} /></span>
      </label>
      <button className="reports-reset-button" type="button" onClick={() => {
        if (searchTimer.current !== null) window.clearTimeout(searchTimer.current)
        searchTimer.current = null
        setSearchState({ source: filters.search, value: '' })
        onChange({
          from: '',
          to: '',
          branchId: '',
          employeeId: '',
          loanType: '',
          groupBy: '',
          page: 1,
          sortBy: '',
          sortOrder: 'desc',
          search: '',
        })
      }}>
        <RotateCcw size={14} /> Reset
      </button>
    </section>
  )
}
