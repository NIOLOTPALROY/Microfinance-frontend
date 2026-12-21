import { useEffect, useState } from 'react'
import type { LoanGroup } from '../data/groupLoanTypes'
import GroupCreation from './GroupCreation'
import ViewGroup from './ViewGroup'
import NewGroupLoanApplication from './NewGroupLoanApplication'
import AllGroupLoans from './AllGroupLoans'
import GroupLoanCalculator from './GroupLoanCalculator'
import '../../personal/styles/personal-loans.css'
import '../styles/group-loans.css'
import type { GroupLoanApplicationDraft, LoanApplicationStatus } from '../../applications/types'
import groupLoanService from '../services/groupLoanService'

type Props = {
  activePage: string
  onCreateApplication: (
    draft: GroupLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ) => Promise<string>
}

export default function GroupLoansPage({ activePage, onCreateApplication }: Props) {
  const [groups, setGroups] = useState<LoanGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const addGroup = (group: LoanGroup) => setGroups(current => [group, ...current])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    groupLoanService.listGroups(controller.signal)
      .then(loaded => {
        if (!controller.signal.aborted) setGroups(loaded)
      })
      .catch(reason => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load group data.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  if (loading) {
    return <div className="group-loan-empty-state">Loading group lending data…</div>
  }
  if (error) {
    return <div className="group-loan-empty-state" role="alert">{error}</div>
  }

  switch (activePage) {
    case 'Group Creation':
      return <GroupCreation onCreate={addGroup} />
    case 'View Group':
      return <ViewGroup groups={groups} />
    case 'Group Loan Application':
      return <NewGroupLoanApplication groups={groups} onCreateApplication={onCreateApplication} />
    case 'Overdue Group Loans':
      return <AllGroupLoans overdueOnly />
    case 'Group Loan Calculator':
      return <GroupLoanCalculator />
    case 'All Group Loans':
      return <AllGroupLoans />
    default:
      return <ViewGroup groups={groups} />
  }
}
