import { useState, type FormEvent } from 'react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import type { MemberRecord } from '../../../members/types'
import { demoLoanMembers } from '../data/demoLoanApplicationMembers'
import { LoanPageHeader } from '../components/LoanPageHeader'
import { calculateLoan, type RepaymentFrequency } from '../utils/loanCalculations'
import { formatLoanCurrency } from '../utils/loanFormatting'

const memberPageSize = 10

function getTodayDate() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getMemberAddress(member: MemberRecord) {
  return [
    member.presentAddress,
    member.villageTown,
    member.district,
    member.state,
    member.pinCode,
  ].filter(Boolean).join(', ')
}

function getNextCollectionDate(openingDate: string, frequency: RepaymentFrequency) {
  const date = new Date(`${openingDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return ''
  if (frequency === 'Weekly') date.setDate(date.getDate() + 7)
  else if (frequency === 'Monthly') date.setMonth(date.getMonth() + 1)
  else date.setDate(date.getDate() + 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getCollectionFrequency(value: string): RepaymentFrequency {
  if (value === 'In-weeks') return 'Weekly'
  if (value === 'In-months') return 'Monthly'
  return 'Daily'
}

function getCollectionType(frequency: RepaymentFrequency) {
  if (frequency === 'Weekly') return 'In-weeks'
  if (frequency === 'Monthly') return 'In-months'
  return 'In-days'
}

function getInstallmentCount(duration: number, frequency: RepaymentFrequency) {
  if (!Number.isInteger(duration) || duration < 1) return 0
  return frequency === 'Fortnightly' ? Math.ceil(duration / 14) : duration
}

function getDurationMonths(duration: number, frequency: RepaymentFrequency) {
  if (frequency === 'Weekly') return duration * 12 / 52
  if (frequency === 'Monthly') return duration
  if (frequency === 'Fortnightly') return duration * 12 / 26
  return duration * 12 / 365
}

function getMemberName(member: MemberRecord) {
  return `${member.firstName} ${member.lastName}`.trim()
}

function formatMemberDate(date: string) {
  if (!date) return '—'
  const parsed = new Date(`${date}T00:00:00`)
  return Number.isNaN(parsed.getTime())
    ? date
    : new Intl.DateTimeFormat('en-GB').format(parsed)
}

export default function NewLoanApplication() {
  const [memberSearch, setMemberSearch] = useState('')
  const [memberListPage, setMemberListPage] = useState(1)
  const [member, setMember] = useState<MemberRecord | null>(null)
  const [loanType, setLoanType] = useState('Personal')
  const [loanPurpose, setLoanPurpose] = useState('')
  const [amountInput, setAmountInput] = useState('')
  const [openingDate, setOpeningDate] = useState(getTodayDate())
  const [frequency, setFrequency] = useState<RepaymentFrequency>('Daily')
  const [rateInput, setRateInput] = useState('')
  const [durationInput, setDurationInput] = useState('')
  const [collectionStartDate, setCollectionStartDate] = useState(
    getNextCollectionDate(getTodayDate(), 'Daily'),
  )
  const [errors, setErrors] = useState<string[]>([])

  const memberName = member ? getMemberName(member) : ''
  const memberAddress = member ? getMemberAddress(member) : ''
  const amount = Number(amountInput)
  const duration = Number(durationInput)
  const rate = Number(rateInput)
  const numberOfInstallments = getInstallmentCount(duration, frequency)
  const durationMonths = getDurationMonths(duration, frequency)
  const calculation = calculateLoan(
    amount,
    rate,
    durationMonths,
    frequency,
    'Flat',
    0,
    0,
    undefined,
    collectionStartDate,
  )
  const regularInstallment = Math.round(calculation.schedule[0]?.instalment ?? 0)
  const extraAmount = calculation.totalRepayment - regularInstallment * numberOfInstallments
  const lastInstallment = calculation.schedule[calculation.schedule.length - 1]?.instalment ?? 0
  const memberSearchQuery = memberSearch.trim()
  const matchingMembers = demoLoanMembers.filter(candidate => {
    if (!memberSearchQuery) return true
    const normalizedQuery = memberSearchQuery.toLocaleLowerCase()
    return [
      candidate.memberNumber,
      getMemberName(candidate),
      candidate.mobileNumber,
      candidate.email,
    ].some(value => value.toLocaleLowerCase().includes(normalizedQuery))
  })
  const memberListTotalPages = Math.max(1, Math.ceil(matchingMembers.length / memberPageSize))
  const currentMemberResults = matchingMembers.slice(
    (memberListPage - 1) * memberPageSize,
    memberListPage * memberPageSize,
  )

  function chooseMember(result: MemberRecord) {
    setMember(result)
    setMemberSearch(`${result.memberNumber} — ${result.firstName} ${result.lastName}`)
  }

  function clearMember() {
    setMember(null)
    setMemberSearch('')
    setMemberListPage(1)
    setErrors([])
  }

  function handleMemberSearch(value: string) {
    setMemberSearch(value)
    setMemberListPage(1)
    setMember(null)
  }

  function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validationErrors: string[] = []
    if (!member) validationErrors.push('Select a member before applying.')
    if (!Number.isFinite(amount) || amount < 1000 || amount > 999999999999.99) {
      validationErrors.push('Loan amount must be between ₹1,000 and ₹999,999,999,999.99.')
    }
    if (!openingDate || Number.isNaN(new Date(`${openingDate}T00:00:00`).getTime())) {
      validationErrors.push('Enter a valid opening date.')
    }
    if (!Number.isFinite(rate) || rate < 0) validationErrors.push('Interest rate must be zero or a positive amount.')
    if (!Number.isInteger(duration) || duration < 1) validationErrors.push('Duration must be a whole number of at least one.')
    if (!collectionStartDate || Number.isNaN(new Date(`${collectionStartDate}T00:00:00`).getTime())) {
      validationErrors.push('Enter a valid collection start date.')
    }
    setErrors(validationErrors)
    if (validationErrors.length || !member) return
    toast.info('Demo only — no application was submitted.', { autoClose: 5000 })
  }

  return (
    <>
      <ToastContainer position="top-right" autoClose={5000} closeOnClick pauseOnHover />
      <LoanPageHeader
        title="Apply for a personal loan"
        description="Search for a member to view their details and apply for a loan."
      />

      <section className="loan-quick-search" aria-label="Search for a member">
        <label htmlFor="loan-member-search">Search members by name, mobile number, email, or ID</label>
        <input
          id="loan-member-search"
          type="search"
          value={memberSearch}
          onChange={event => handleMemberSearch(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && memberSearchQuery && currentMemberResults[0]) {
              event.preventDefault()
              chooseMember(currentMemberResults[0])
            }
          }}
          placeholder="Search by name, mobile number, email, or ID"
          autoComplete="off"
        />
        {currentMemberResults.length === 0 && (
          <p>No members match your search. Try a name, mobile number, email, or ID.</p>
        )}
        {currentMemberResults.length > 0 && (
          <>
            <p className="loan-quick-search__count">
              Showing {(memberListPage - 1) * memberPageSize + 1}-
              {Math.min(memberListPage * memberPageSize, matchingMembers.length)} of {matchingMembers.length} members
            </p>
            <div className="loan-quick-search__results" role="listbox" aria-label="Matching members">
              {currentMemberResults.map(result => (
                <button type="button" role="option" aria-selected={false} key={result.id} onClick={() => chooseMember(result)}>
                  <strong>{result.firstName} {result.lastName}</strong>
                  <span>{result.memberNumber} · {result.mobileNumber} · {result.email} · {result.branchName}</span>
                </button>
              ))}
            </div>
            {memberListTotalPages > 1 && (
              <div className="loan-quick-search__pagination">
                <span>Page {memberListPage} of {memberListTotalPages}</span>
                <div>
                  <button type="button" disabled={memberListPage <= 1} onClick={() => setMemberListPage(page => page - 1)}>Previous</button>
                  <button type="button" disabled={memberListPage >= memberListTotalPages} onClick={() => setMemberListPage(page => page + 1)}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {member && (
        <form className="loan-quick-application" onSubmit={event => void submitApplication(event)}>
          <header className="loan-quick-application__header">
            <h2>Loan application</h2>
            <button type="button" className="loan-secondary" onClick={clearMember}>Change member</button>
          </header>

          <div className="loan-quick-application__layout">
            <section className="loan-quick-fields" aria-label="Loan details">
              <label>Loan Type
                <select value={loanType} onChange={event => setLoanType(event.target.value)}>
                  <option>Personal</option>
                  <option>Vehicle</option>
                  <option>Gold</option>
                  <option>Property</option>
                </select>
              </label>
              <label>Loan Purpose
                <input type="text" value={loanPurpose} onChange={event => setLoanPurpose(event.target.value)} placeholder="Enter loan purpose" />
              </label>
              <label>Loan Amount (₹)
                <input type="number" min="1000" max="999999999999.99" step="0.01" value={amountInput} onChange={event => setAmountInput(event.target.value)} required />
              </label>
              <label>Opening Date
                <input type="date" value={openingDate} onChange={event => setOpeningDate(event.target.value)} required />
              </label>
              <label>Duration Type
                <select
                  value={getCollectionType(frequency)}
                  onChange={event => {
                    const nextFrequency = getCollectionFrequency(event.target.value)
                    setFrequency(nextFrequency)
                    setCollectionStartDate(getNextCollectionDate(openingDate, nextFrequency))
                  }}
                >
                  <option>In-days</option>
                  <option>In-weeks</option>
                  <option>In-months</option>
                </select>
              </label>
              <label>Interest Rate (%)
                <input type="number" min="0" step="0.01" value={rateInput} onChange={event => setRateInput(event.target.value)} required />
              </label>
              <label>Duration
                <input type="number" min="1" step="1" value={durationInput} onChange={event => setDurationInput(event.target.value)} required />
              </label>
              <label>Collection Start Date
                <input type="date" value={collectionStartDate} onChange={event => setCollectionStartDate(event.target.value)} required />
              </label>
              {errors.length > 0 && <div className="loan-validation loan-quick-fields__errors" role="alert">{errors.map(error => <span key={error}>{error}</span>)}</div>}
              <button type="submit" className="loan-primary loan-quick-apply">Apply Loan</button>
              <p className="loan-quick-demo-note">Demo only — no application will be submitted.</p>
            </section>

            <section className="loan-quick-calculation" aria-label="Loan calculation" aria-live="polite">
              <h3>Loan Calculate</h3>
              <dl>
                <div><dt>Principal Amount</dt><dd>{formatLoanCurrency(amount || 0)}</dd></div>
                <div><dt>Total Interest</dt><dd>{formatLoanCurrency(calculation.totalInterest)}</dd></div>
                <div><dt>Total Amount</dt><dd>{formatLoanCurrency(calculation.totalRepayment)}</dd></div>
                <div><dt>{getCollectionType(frequency)} Instalment Amount</dt><dd>{formatLoanCurrency(regularInstallment)}</dd></div>
                <div><dt>Extra Amount</dt><dd>{formatLoanCurrency(extraAmount)}</dd></div>
                <div><dt>Last Instalment Amount</dt><dd>{formatLoanCurrency(lastInstallment)}</dd></div>
              </dl>
            </section>

            <section className="loan-quick-member" aria-label="Selected member details">
              <div className="loan-quick-member__identity">
                <span className="loan-quick-member__initials" aria-hidden="true">{member.firstName.slice(0, 1)}{member.lastName.slice(0, 1)}</span>
                <div>
                  <h3>{memberName}</h3>
                  <p>Member ID: {member.memberNumber}</p>
                </div>
              </div>
              <dl className="loan-quick-member__details">
                <div><dt>Mobile Number</dt><dd>{member.mobileNumber || '—'}</dd></div>
                <div><dt>Email</dt><dd>{member.email || '—'}</dd></div>
                <div><dt>Branch</dt><dd>{member.branchName || '—'}</dd></div>
                <div><dt>Member Since</dt><dd>{formatMemberDate(member.registrationDate)}</dd></div>
                <div><dt>Status</dt><dd>{member.status || '—'}</dd></div>
                <div className="loan-quick-member__address"><dt>Address</dt><dd>{memberAddress || 'Address not available'}</dd></div>
              </dl>
            </section>
          </div>
        </form>
      )}
    </>
  )
}
