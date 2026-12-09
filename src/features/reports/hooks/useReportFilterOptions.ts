import { useEffect, useState } from 'react'
import { getReportFilterOptions } from '../services'
import type { ReportFilterOptions } from '../types'

export default function useReportFilterOptions() {
  const [options, setOptions] = useState<ReportFilterOptions | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [retryToken, setRetryToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    void getReportFilterOptions(controller.signal).then(result => {
      if (active) {
        setOptions(result)
        setError(null)
      }
    }).catch((cause: unknown) => {
      if (!active || controller.signal.aborted) return
      setError(cause instanceof Error ? cause : new Error('Unable to load report filter options.'))
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [retryToken])

  return {
    options,
    error,
    retry: () => setRetryToken(current => current + 1),
  }
}
