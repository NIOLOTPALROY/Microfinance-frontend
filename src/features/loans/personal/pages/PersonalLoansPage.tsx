import AllLoanApplications from './AllLoanApplications'
import LoanCalculator from './LoanCalculator'
import NewLoanApplication from './NewLoanApplication'
import OverdueLoans from './OverdueLoans'
import LoanLedger from './LoanLedger'
import '../styles/personal-loans.css'
import type { LoanApplicationStatus, PersonalLoanApplicationDraft } from '../../applications/types'

type Props = {
  activePage: string
  onCreateApplication: (
    draft: PersonalLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ) => string
}

export default function PersonalLoansPage({ activePage, onCreateApplication }: Props) {
  switch (activePage) {
    case 'All Loan Applications':
      return <AllLoanApplications />
    case 'Loan Ledger':
      return <LoanLedger />
    case 'New Loan Application':
      return <NewLoanApplication onCreateApplication={onCreateApplication} />
    case 'Overdue Loans':
      return <OverdueLoans />
    case 'Loan Calculator':
      return <LoanCalculator />
    default:
      return <AllLoanApplications />
  }
}
