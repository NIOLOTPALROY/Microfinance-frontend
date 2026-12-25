import AllLoanAccounts from './AllLoanAccounts'
import LoanCalculator from './LoanCalculator'
import NewLoanApplication from './NewLoanApplication'
import OverdueLoans from './OverdueLoans'
import LoanLedger from './LoanLedger'
import '../styles/personal-loans.css'
import type {
  LoanApplicationStatus,
  PersonalLoanApplication,
  PersonalLoanApplicationDraft,
} from '../../applications/types'

type Props = {
  activePage: string
  onNavigate: (label: string) => void
  correctionApplication?: PersonalLoanApplication
  onCreateApplication: (
    draft: PersonalLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ) => Promise<string>
}

const personalLoanPages = [
  'All Loan Accounts',
  'Loan Ledger',
  'New Loan Application',
  'Overdue Loans',
  'Loan Calculator',
]

export default function PersonalLoansPage({
  activePage,
  onNavigate,
  correctionApplication,
  onCreateApplication,
}: Props) {
  let page
  switch (activePage) {
    case 'All Loan Accounts':
      page = <AllLoanAccounts />
      break
    case 'Loan Ledger':
      page = <LoanLedger />
      break
    case 'New Loan Application':
      page = <NewLoanApplication
        key={correctionApplication?.id ?? 'new'}
        correctionApplication={correctionApplication}
        onCreateApplication={onCreateApplication}
        onNavigate={onNavigate}
      />
      break
    case 'Overdue Loans':
      page = <OverdueLoans />
      break
    case 'Loan Calculator':
      page = <LoanCalculator />
      break
    default:
      page = <AllLoanAccounts />
  }

  return (
    <>
      <nav className="personal-loan-subnav" aria-label="Personal loan navigation">
        {personalLoanPages.map((label) => (
          <button
            type="button"
            className={activePage === label ? 'active' : ''}
            aria-current={activePage === label ? 'page' : undefined}
            key={label}
            onClick={() => onNavigate(label)}
          >
            {label}
          </button>
        ))}
      </nav>
      {page}
    </>
  )
}
