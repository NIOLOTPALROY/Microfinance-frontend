import { useState } from 'react'
import type { LoanGroup } from '../data/demoLoanGroups'
import { demoLoanGroups } from '../data/demoLoanGroups'
import GroupCreation from './GroupCreation'
import ViewGroup from './ViewGroup'
import NewGroupLoanApplication from './NewGroupLoanApplication'
import AllGroupLoans from './AllGroupLoans'
import GroupLoanCalculator from './GroupLoanCalculator'
import '../../personal/styles/personal-loans.css'
import '../styles/group-loans.css'
import type { GroupLoanApplicationDraft, LoanApplicationStatus } from '../../applications/types'

type Props = {
  activePage: string
  onCreateApplication: (
    draft: GroupLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ) => string
}

export default function GroupLoansPage({ activePage, onCreateApplication }: Props) {
  const [groups, setGroups] = useState(demoLoanGroups)
  const addGroup = (group: LoanGroup) => setGroups(current => [group, ...current])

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
