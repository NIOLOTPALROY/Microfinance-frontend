import { useEffect, useState } from 'react'
import type { LoanGroup } from '../data/groupLoanTypes'
import GroupCreation from './GroupCreation'
import ViewGroup from './ViewGroup'
import NewGroupLoanApplication from './NewGroupLoanApplication'
import AllGroupLoans from './AllGroupLoans'
import GroupLoanCalculator from './GroupLoanCalculator'
import GroupLoanDashboard from './GroupLoanDashboard'
import '../../personal/styles/personal-loans.css'
import '../styles/group-loans.css'
import type { GroupLoanApplication, GroupLoanApplicationDraft, LoanApplicationStatus } from '../../applications/types'
import groupLoanService from '../services/groupLoanService'

const groupLoanNavigation = [
  'Group Loan Dashboard',
  'Group Creation',
  'View Group',
  'Group Loan Application',
  'All Group Loans',
  'Overdue Group Loans',
  'Group Loan Calculator',
]

type Props = {
  activePage: string
  onNavigate: (label: string) => void
  applicationBeingEdited?: GroupLoanApplication
  onCreateApplication: (
    draft: GroupLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ) => Promise<string>
}

export default function GroupLoansPage({ activePage, onNavigate, applicationBeingEdited, onCreateApplication }: Props) {
  const [groups, setGroups] = useState<LoanGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const addGroup = (group: LoanGroup) => setGroups(current => [group, ...current])

  useEffect(() => {
    const controller = new AbortController()
    groupLoanService.listGroups(controller.signal)
      .then(loaded => {
        if (!controller.signal.aborted) setGroups(loaded)
      })
      .catch(error => {
        if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : 'Could not load groups.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  if (loading) {
    return <div className="group-loan-empty-state">Loading group lending data…</div>
  }
  if (loadError) {
    return <div className="group-loan-empty-state" role="alert">{loadError}</div>
  }

  const page = (() => {
    switch (activePage) {
      case 'Group Loan Dashboard':
        return <GroupLoanDashboard groups={groups} onNavigate={onNavigate} />
      case 'Group Creation':
        return <GroupCreation onCreate={addGroup} />
      case 'View Group':
        return <ViewGroup groups={groups} />
      case 'Group Loan Application':
        return <NewGroupLoanApplication
          groups={groups}
          initialApplication={applicationBeingEdited}
          onCreateApplication={onCreateApplication}
        />
      case 'Overdue Group Loans':
        return <AllGroupLoans overdueOnly />
      case 'Group Loan Calculator':
        return <GroupLoanCalculator />
      case 'All Group Loans':
        return <AllGroupLoans />
      default:
        return <GroupLoanDashboard groups={groups} onNavigate={onNavigate} />
    }
  })()

  return (
    <div className="group-loans-workspace">
      <nav className="group-loans-nav" aria-label="Group loans">
        {groupLoanNavigation.map(item => (
          <button
            type="button"
            key={item}
            className={activePage === item ? 'is-active' : ''}
            aria-current={activePage === item ? 'page' : undefined}
            onClick={() => onNavigate(item)}
          >
            {item}
          </button>
        ))}
      </nav>
      {page}
    </div>
  )
}
