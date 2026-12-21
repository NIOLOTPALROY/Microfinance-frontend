import { useState } from 'react'
import type { LoanGroup } from '../data/demoLoanGroups'
import { demoLoanGroups } from '../data/demoLoanGroups'
import GroupCreation from './GroupCreation'
import ViewGroup from './ViewGroup'
import NewGroupLoanApplication from './NewGroupLoanApplication'
import AllGroupLoans from './AllGroupLoans'
import GroupLoanCalculator from './GroupLoanCalculator'
import GroupLoanDashboard from './GroupLoanDashboard'
import '../../personal/styles/personal-loans.css'
import '../styles/group-loans.css'
import type { GroupLoanApplicationDraft, LoanApplicationStatus } from '../../applications/types'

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
  onCreateApplication: (
    draft: GroupLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ) => string
}

export default function GroupLoansPage({ activePage, onNavigate, onCreateApplication }: Props) {
  const [groups, setGroups] = useState(demoLoanGroups)
  const addGroup = (group: LoanGroup) => setGroups(current => [group, ...current])

  const page = (() => {
    switch (activePage) {
      case 'Group Loan Dashboard':
        return <GroupLoanDashboard groups={groups} onNavigate={onNavigate} />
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
