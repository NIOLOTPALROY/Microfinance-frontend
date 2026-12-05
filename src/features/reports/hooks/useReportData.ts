import { useEffect, useState } from 'react'
import type { ReportDataState, ReportFilters, ReportResponse } from '../types/report'

export type ReportLoader<Row> = (filters: ReportFilters, signal: AbortSignal) => Promise<ReportResponse<Row>>

export default function useReportData<Row>(filters: ReportFilters, loadReport: ReportLoader<Row>) {
  const [state, setState] = useState<ReportDataState<Row>>({
    status: 'loading',
    response: null,
    error: null,
  })
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    void Promise.resolve().then(() => {
      if (active) setState(current => ({ ...current, status: 'loading', error: null }))
      return loadReport(filters, controller.signal)
    }).then(response => {
      if (active) setState({ status: 'success', response, error: null })
    }).catch((cause: unknown) => {
      if (!active || controller.signal.aborted) return
      const error = cause instanceof Error ? cause : new Error('An unexpected error occurred while loading report data.')
      setState(current => ({ ...current, status: 'error', error }))
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [filters, loadReport, reloadToken])

  return {
    ...state,
    reload: () => setReloadToken(current => current + 1),
  }
}
