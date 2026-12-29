import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight, BadgeInfo, Building2, Calculator, CalendarDays, ClipboardList, Mail, MapPin,
  Phone, Save, Search, UserRound, UserRoundSearch, UsersRound,
} from 'lucide-react'
import { notifyError, notifySuccess } from '../../../../services/notifications'
import type { MemberRecord } from '../../../members/types'
import memberService, { type MemberSearchResult } from '../../../members/services/memberService'
import { LoanPageHeader } from '../components/LoanPageHeader'
import type {
  LoanApplicationStatus,
  PersonalLoanApplication,
  PersonalLoanApplicationDraft,
} from '../../applications/types'
import { calculateLoan, type InterestMethod, type RepaymentFrequency } from '../utils/loanCalculations'
import { formatLoanCurrency } from '../utils/loanFormatting'
import personalLoanApplicationService, {
  type LoanOfficer,
} from '../../applications/services/personalLoanApplicationService'

const memberPageSize = 10
type SaveStatus = Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>
type DurationUnit = PersonalLoanApplicationDraft['loan']['durationUnit']

function getTodayDate() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function isValidDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const [year, month, day] = match.slice(1).map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

function getMemberAddress(member: MemberRecord) {
  return member.presentAddress ?? ''
}

function getNextCollectionDate(
  openingDate: string,
  frequency: RepaymentFrequency,
  customIntervalDays?: number,
) {
  const date = new Date(`${openingDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return ''
  if (frequency === 'Weekly') date.setDate(date.getDate() + 7)
  else if (frequency === 'Monthly') {
    const day = date.getDate()
    date.setDate(1)
    date.setMonth(date.getMonth() + 1)
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
    date.setDate(Math.min(day, lastDay))
  }
  else if (frequency === 'Fortnightly') date.setDate(date.getDate() + 14)
  else if (frequency === 'Custom' && Number.isInteger(customIntervalDays) && customIntervalDays! > 0) {
    date.setDate(date.getDate() + customIntervalDays!)
  } else date.setDate(date.getDate() + 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getDurationMonths(duration: number, unit: DurationUnit) {
  if (unit === 'Days') return duration * 12 / 365
  if (unit === 'Weeks') return duration * 12 / 52
  if (unit === 'Fortnights') return duration * 12 / 26
  return duration
}

function getFrequencyForDurationUnit(unit: DurationUnit): RepaymentFrequency {
  if (unit === 'Days') return 'Daily'
  if (unit === 'Weeks') return 'Weekly'
  if (unit === 'Fortnights') return 'Fortnightly'
  return 'Monthly'
}

function getMemberName(member: MemberRecord) {
  return `${member.firstName} ${member.lastName}`.trim()
}

type Props = {
  correctionApplication?: PersonalLoanApplication
  onCreateApplication: (
    draft: PersonalLoanApplicationDraft,
    status: SaveStatus,
    existingId?: string,
  ) => Promise<string>
  onNavigate: (label: string) => void
}

function formatMemberDate(date: string) {
  if (!date) return '—'
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
      }).format(parsed)
}

export default function NewLoanApplication({
  correctionApplication,
  onCreateApplication,
  onNavigate,
}: Props) {
  const initialApplicationDate = correctionApplication?.applicationDate ?? getTodayDate()
  const initialFrequency = correctionApplication?.repayment.frequency ?? 'Monthly'
  const initialCustomInterval = correctionApplication?.repayment.customIntervalDays
  const [memberSearch, setMemberSearch] = useState(correctionApplication
    ? `${correctionApplication.memberId} — ${correctionApplication.applicantName}`
    : '')
  const [debouncedMemberSearch, setDebouncedMemberSearch] = useState('')
  const [memberListPage, setMemberListPage] = useState(1)
  const [memberResults, setMemberResults] = useState<MemberSearchResult[]>([])
  const [memberTotal, setMemberTotal] = useState(0)
  const [membersLoading, setMembersLoading] = useState(!correctionApplication)
  const [memberSearchError, setMemberSearchError] = useState('')
  const [memberSearchAttempt, setMemberSearchAttempt] = useState(0)
  const [memberSelectionLoading, setMemberSelectionLoading] = useState(Boolean(correctionApplication))
  const [memberError, setMemberError] = useState('')
  const [isRestoringMember, setIsRestoringMember] = useState(Boolean(correctionApplication))
  const [member, setMember] = useState<MemberRecord | null>(null)
  const [loanOfficers, setLoanOfficers] = useState<LoanOfficer[]>([])
  const [loanOfficerError, setLoanOfficerError] = useState('')
  const [loanOfficerReloadKey, setLoanOfficerReloadKey] = useState(0)
  const [officerId, setOfficerId] = useState(correctionApplication?.assignedEmployeeId ?? '')
  const selectedOfficer = loanOfficers.find(officer => officer.id === officerId)
  const [loanProduct, setLoanProduct] = useState(correctionApplication?.loan.product ?? 'Personal')
  const [loanPurpose, setLoanPurpose] = useState(correctionApplication?.purpose ?? '')
  const [amountInput, setAmountInput] = useState(correctionApplication ? String(correctionApplication.requestedAmount) : '')
  const [openingDate, setOpeningDate] = useState(initialApplicationDate)
  const [durationUnit, setDurationUnit] = useState<DurationUnit>(correctionApplication?.loan.durationUnit ?? 'Months')
  const [frequency, setFrequency] = useState<RepaymentFrequency>(initialFrequency)
  const [customIntervalDaysInput] = useState(initialCustomInterval ? String(initialCustomInterval) : '')
  const [interestMethod, setInterestMethod] = useState<InterestMethod>(correctionApplication?.interest.method ?? 'Flat')
  const [rateInput, setRateInput] = useState(correctionApplication ? String(correctionApplication.interest.annualRate) : '')
  const [durationInput, setDurationInput] = useState(correctionApplication ? String(correctionApplication.loan.duration) : '')
  const processingFee = correctionApplication?.interest.processingFee ?? 0
  const insuranceCharge = correctionApplication?.interest.insuranceCharge ?? 0
  const otherCharges = correctionApplication?.interest.otherCharges ?? 0
  const penaltyAmount = correctionApplication?.interest.penaltyAmount ?? 0
  const [collectionStartDate, setCollectionStartDate] = useState(
    correctionApplication?.repayment.firstRepaymentDate
      ?? getNextCollectionDate(initialApplicationDate, initialFrequency, initialCustomInterval),
  )
  const [errors, setErrors] = useState<string[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const selectedMemberRequest = useRef<AbortController | null>(null)
  const memberSearchRequest = useRef<AbortController | null>(null)

  const memberName = member ? getMemberName(member) : ''
  const memberAddress = member ? getMemberAddress(member) : ''
  const amount = Number(amountInput)
  const duration = Number(durationInput)
  const rate = Number(rateInput)
  const customIntervalDays = Number(customIntervalDaysInput)
  const durationMonths = getDurationMonths(duration, durationUnit)
  const calculation = calculateLoan(
    amount,
    rate,
    durationMonths,
    frequency,
    interestMethod,
    processingFee,
    insuranceCharge + otherCharges,
    frequency === 'Custom' ? customIntervalDays : undefined,
    collectionStartDate,
  )
  const numberOfInstallments = calculation.schedule.length
  const regularInstallment = Math.round(calculation.schedule[0]?.instalment ?? 0)
  const extraAmount = calculation.totalRepayment - regularInstallment * numberOfInstallments
  const lastInstallment = calculation.schedule[calculation.schedule.length - 1]?.instalment ?? 0
  const hasEstimate = amount > 0 && duration > 0 && rateInput !== '' && rate >= 0
  const formatEstimate = (value: number) => hasEstimate ? formatLoanCurrency(value) : '—'
  const memberSearchQuery = memberSearch.trim()
  const memberListTotalPages = Math.max(1, Math.ceil(memberTotal / memberPageSize))

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedMemberSearch(memberSearchQuery), 300)
    return () => window.clearTimeout(timeout)
  }, [memberSearchQuery])

  useEffect(() => {
    const controller = new AbortController()
    const query = debouncedMemberSearch.trim()
    if (member || isRestoringMember || (query.length > 0 && query.length < 2)) {
      return () => controller.abort()
    }

    memberSearchRequest.current = controller
    void memberService.searchMembers(memberListPage, memberPageSize, query, controller.signal)
      .then(result => {
        setMemberResults(result.members)
        setMemberTotal(result.total)
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setMemberSearchError(error instanceof Error ? error.message : 'Could not search members.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setMembersLoading(false)
      })
    return () => {
      controller.abort()
      if (memberSearchRequest.current === controller) memberSearchRequest.current = null
    }
  }, [debouncedMemberSearch, isRestoringMember, member, memberListPage, memberSearchAttempt])

  useEffect(() => {
    const controller = new AbortController()
    void personalLoanApplicationService.listLoanOfficers(controller.signal)
      .then(officers => {
        setLoanOfficers(officers)
        setOfficerId(current => {
          if (current) return current
          const legacyName = correctionApplication?.assignedEmployee
          if (!legacyName) return officers[0]?.id ?? 'Admin'
          if (legacyName === 'Admin') return 'Admin'
          const matching = officers.filter(officer => officer.name === legacyName)
          return matching.length === 1 ? matching[0].id : ''
        })
        setLoanOfficerError('')
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setLoanOfficerError(error instanceof Error ? error.message : 'Could not load loan officers.')
          if (!correctionApplication) setOfficerId(current => current || 'Admin')
        }
      })
    return () => controller.abort()
  }, [loanOfficerReloadKey, correctionApplication])

  useEffect(() => {
    if (!correctionApplication) return
    const controller = new AbortController()
    selectedMemberRequest.current?.abort()
    selectedMemberRequest.current = controller
    void memberService.getMember(correctionApplication.memberRecordId, controller.signal)
      .then(setMember)
      .catch(error => {
        if (!controller.signal.aborted) {
          setMemberError(error instanceof Error ? error.message : 'Could not load the application member.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setMemberSelectionLoading(false)
          setIsRestoringMember(false)
        }
      })
    return () => controller.abort()
  }, [correctionApplication])

  useEffect(() => () => selectedMemberRequest.current?.abort(), [])

  async function chooseMember(result: MemberSearchResult) {
    selectedMemberRequest.current?.abort()
    const controller = new AbortController()
    selectedMemberRequest.current = controller
    setMemberSelectionLoading(true)
    setMemberError('')
    try {
      const selectedMember = await memberService.getMember(result.id, controller.signal)
      setMember(selectedMember)
      setMemberSearch(`${selectedMember.memberNumber} — ${getMemberName(selectedMember)}`)
      setMemberResults([])
    } catch (error) {
      if (!controller.signal.aborted) {
        const message = error instanceof Error ? error.message : 'Could not load the selected member.'
        setMemberError(message)
        notifyError(message)
      }
    } finally {
      if (!controller.signal.aborted) {
        setMemberSelectionLoading(false)
        setMembersLoading(false)
      }
    }
  }

  function clearMember() {
    memberSearchRequest.current?.abort()
    selectedMemberRequest.current?.abort()
    setMember(null)
    setMemberSearch('')
    setMemberListPage(1)
    setMemberTotal(0)
    setMemberResults([])
    setMembersLoading(true)
    setMemberSearchError('')
    setMemberError('')
    setErrors([])
  }

  function handleMemberSearch(value: string) {
    memberSearchRequest.current?.abort()
    memberSearchRequest.current = null
    selectedMemberRequest.current?.abort()
    setMemberSelectionLoading(false)
    setIsRestoringMember(false)
    setMemberSearch(value)
    setMemberListPage(1)
    setMember(null)
    setMemberResults([])
    setMemberTotal(0)
    setMembersLoading(value.trim().length === 0 || value.trim().length >= 2)
    setMemberSearchError('')
    setMemberError('')
  }

  function changeMemberPage(page: number) {
    setMembersLoading(true)
    setMemberSearchError('')
    setMemberResults([])
    setMemberListPage(page)
  }

  function retryMemberSearch() {
    setMembersLoading(true)
    setMemberSearchError('')
    setMemberSearchAttempt(attempt => attempt + 1)
  }

  async function submitApplication(status: SaveStatus) {
    const validationErrors: string[] = []
    if (!member) validationErrors.push('Select a member before applying.')
    if (!Number.isFinite(amount) || amount < 1000 || amount > 999999999999.99) {
      validationErrors.push('Loan amount must be between ₹1,000 and ₹999,999,999,999.99.')
    }
    if (!loanPurpose.trim()) validationErrors.push('Enter the purpose of this loan.')
    if (!loanProduct.trim()) validationErrors.push('Choose a loan product.')
    if (!isValidDate(openingDate)) {
      validationErrors.push('Enter a valid opening date.')
    }
    if (!rateInput.trim() || !Number.isFinite(rate) || rate < 0 || rate > 1000) {
      validationErrors.push('Annual interest rate must be between 0% and 1,000%.')
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 1200) {
      validationErrors.push('Duration must be a whole number between 1 and 1,200.')
    }
    if (frequency === 'Custom' && (!Number.isInteger(customIntervalDays) || customIntervalDays < 1 || customIntervalDays > 365)) {
      validationErrors.push('Custom repayment interval must be between 1 and 365 days.')
    }
    if (![processingFee, insuranceCharge, otherCharges, penaltyAmount].every(value => Number.isFinite(value) && value >= 0)) {
      validationErrors.push('Loan fees, charges, and penalties must be zero or a positive amount.')
    }
    if (!isValidDate(collectionStartDate) || collectionStartDate < openingDate) {
      validationErrors.push('Enter a valid collection start date.')
    }
    if (officerId !== 'Admin' && !selectedOfficer) validationErrors.push('Select an assigned loan officer.')
    if (numberOfInstallments < 1 || numberOfInstallments > 10000) {
      validationErrors.push('The repayment schedule must contain between 1 and 10,000 instalments.')
    }
    setErrors(validationErrors)
    if (validationErrors.length || !member) return

    const draft: PersonalLoanApplicationDraft = {
      loanType: 'Personal',
      memberRecordId: member.id,
      applicantName: memberName,
      memberId: member.memberNumber,
      mobileNumber: member.mobileNumber,
      branch: member.branchName,
      requestedAmount: amount,
      purpose: loanPurpose.trim(),
      applicationDate: openingDate,
      assignedEmployee: selectedOfficer?.name ?? 'Admin',
      assignedEmployeeId: selectedOfficer?.id,
      member: {
        registrationDate: member.registrationDate,
        ...(correctionApplication?.member.existingActiveLoans === undefined
          ? {}
          : { existingActiveLoans: correctionApplication.member.existingActiveLoans }),
        address: memberAddress,
      },
      loan: {
        product: loanProduct.trim(),
        duration,
        durationUnit,
        remarks: correctionApplication?.loan.remarks ?? '',
      },
      interest: {
        method: interestMethod,
        annualRate: rate,
        processingFee,
        insuranceCharge,
        otherCharges,
        penaltyAmount,
        estimatedInterest: calculation.totalInterest,
        estimatedTotalRepayment: calculation.totalRepayment,
        estimatedInstalment: calculation.schedule[0]?.instalment ?? 0,
      },
      repayment: {
        frequency,
        ...(frequency === 'Custom' ? { customIntervalDays } : {}),
        firstRepaymentDate: collectionStartDate,
        numberOfInstalments: numberOfInstallments,
        gracePeriod: correctionApplication?.repayment.gracePeriod ?? '',
        nonWorkingDayAdjustment: correctionApplication?.repayment.nonWorkingDayAdjustment ?? '',
        roundingMethod: correctionApplication?.repayment.roundingMethod ?? '',
      },
      guarantor: correctionApplication?.guarantor ?? {
        name: '',
        relationship: '',
        mobileNumber: '',
        address: '',
        identityVerificationStatus: '',
      },
      documents: correctionApplication?.documents ?? [],
    }

    setIsSubmitting(true)
    try {
      const applicationId = await onCreateApplication(draft, status, correctionApplication?.id)
      notifySuccess(status === 'Draft'
        ? `Personal loan draft ${applicationId} saved.`
        : correctionApplication
          ? `Application ${applicationId} resubmitted for verification.`
          : `Personal loan application ${applicationId} submitted for verification.`)
      onNavigate('Personal Loan Applications')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save the personal loan application.'
      setErrors([message])
      notifyError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="personal-application">
      <LoanPageHeader
        title={correctionApplication ? 'Update loan application' : 'Apply for a personal loan'}
        description={correctionApplication
          ? `Update and resubmit application ${correctionApplication.id}.`
          : 'Search for a registered member and submit a personal loan application.'}
      />

      <section className="loan-quick-search" aria-label="Search for a member">
        <div className="loan-quick-search__bar">
          <label htmlFor="loan-member-search">
            <UsersRound size={18} aria-hidden="true" />
            {member ? 'Selected member' : 'Find a member'}
          </label>
          <div className="loan-quick-search__input">
            <Search size={17} aria-hidden="true" />
            <input
              id="loan-member-search"
              type="search"
              value={memberSearch}
              onChange={event => handleMemberSearch(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && memberResults[0]) {
                  event.preventDefault()
                  void chooseMember(memberResults[0])
                }
              }}
              placeholder="Search by name, mobile, or member ID"
              autoComplete="off"
            />
          </div>
          {member && (
            <button type="button" className="loan-secondary" onClick={clearMember}>
              <UserRoundSearch size={16} aria-hidden="true" /> Change member
            </button>
          )}
        </div>
        {isRestoringMember && <p role="status">Loading the application member…</p>}
        {memberSelectionLoading && !isRestoringMember && <p role="status">Loading member details…</p>}
        {memberError && <p className="loan-validation" role="alert">{memberError}</p>}
        {!member && !isRestoringMember && memberSearchQuery.length === 1 && !membersLoading && (
          <p>Enter at least two characters to filter registered members.</p>
        )}
        {membersLoading && <p role="status">Searching registered members…</p>}
        {memberSearchError && (
          <p className="loan-validation" role="alert">
            {memberSearchError}{' '}
            <button type="button" onClick={retryMemberSearch}>Retry search</button>
          </p>
        )}
        {!member && !membersLoading && !memberSearchError && memberResults.length === 0 && memberSearchQuery.length !== 1 && (
          <p>{memberSearchQuery ? 'No registered members match your search.' : 'No registered members are available.'}</p>
        )}
        {!member && memberResults.length > 0 && (
          <>
            <p className="loan-quick-search__count">
              Showing {(memberListPage - 1) * memberPageSize + 1}-
              {Math.min(memberListPage * memberPageSize, memberTotal)} of {memberTotal} members
            </p>
            <div className="loan-quick-search__results" role="listbox" aria-label="Matching members">
              {memberResults.map(result => (
                <button type="button" role="option" aria-selected={false} key={result.id} disabled={memberSelectionLoading || membersLoading} onClick={() => void chooseMember(result)}>
                  <strong>{result.firstName} {result.lastName}</strong>
                  <span>{result.memberNumber} · {result.mobileNumber} · {result.branchName}</span>
                </button>
              ))}
            </div>
            {memberListTotalPages > 1 && (
              <div className="loan-quick-search__pagination">
                <span>Page {memberListPage} of {memberListTotalPages}</span>
                <div>
                  <button type="button" disabled={memberListPage <= 1 || membersLoading} onClick={() => changeMemberPage(memberListPage - 1)}>Previous</button>
                  <button type="button" disabled={memberListPage >= memberListTotalPages || membersLoading} onClick={() => changeMemberPage(memberListPage + 1)}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {loanOfficerError && (
        <p className="loan-account-load-error" role="alert">
          Could not load loan officers: {loanOfficerError}{' '}
          <button type="button" onClick={() => setLoanOfficerReloadKey(key => key + 1)}>Retry</button>
        </p>
      )}

      {member && (
        <form className="loan-quick-application" onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault()
          void submitApplication('Pending Verification')
        }}>
          <div className="loan-quick-application__layout">
            <section className="loan-quick-panel" aria-labelledby="loan-details-heading">
              <h2 id="loan-details-heading"><ClipboardList size={18} aria-hidden="true" /> Loan details</h2>
              <div className="loan-quick-fields">
                <label>Loan product
                  <select value={loanProduct} onChange={event => setLoanProduct(event.target.value)} required>
                    {!['Personal', 'Vehicle', 'Gold', 'Property'].includes(loanProduct) && <option value={loanProduct}>{loanProduct}</option>}
                    <option>Personal</option><option>Vehicle</option><option>Gold</option><option>Property</option>
                  </select>
                </label>
                <label>Loan purpose
                  <input type="text" value={loanPurpose} onChange={event => setLoanPurpose(event.target.value)} placeholder="Enter loan purpose" maxLength={2000} required />
                </label>
                <label>Loan amount (₹)
                  <input type="number" placeholder="Enter amount" min="1000" max="999999999999.99" step="0.01" value={amountInput} onChange={event => setAmountInput(event.target.value)} required />
                </label>
                <label>Application date
                  <input type="date" value={openingDate} onChange={event => {
                    const nextDate = event.target.value
                    setOpeningDate(nextDate)
                    if (!isValidDate(collectionStartDate) || collectionStartDate <= nextDate) {
                      setCollectionStartDate(getNextCollectionDate(
                        nextDate,
                        frequency,
                        frequency === 'Custom' ? customIntervalDays : undefined,
                      ))
                    }
                  }} required />
                </label>
                <label>Duration unit
                  <select value={durationUnit} onChange={event => {
                    const nextUnit = event.target.value as DurationUnit
                    const nextFrequency = getFrequencyForDurationUnit(nextUnit)
                    setDurationUnit(nextUnit)
                    setFrequency(nextFrequency)
                    setCollectionStartDate(getNextCollectionDate(openingDate, nextFrequency))
                  }}>
                    <option>Days</option><option>Weeks</option><option>Fortnights</option><option>Months</option>
                  </select>
                </label>
                <label>Loan duration
                  <input type="number" placeholder="Enter duration" min="1" max="1200" step="1" value={durationInput} onChange={event => setDurationInput(event.target.value)} required />
                </label>
                <label>Annual interest (%)
                  <input type="number" placeholder="Enter rate" min="0" max="1000" step="0.01" value={rateInput} onChange={event => setRateInput(event.target.value)} required />
                </label>
                <label>Interest method
                  <select value={interestMethod} onChange={event => setInterestMethod(event.target.value as InterestMethod)}>
                    <option>Flat</option><option>Reducing Balance</option>
                  </select>
                </label>
                <label>First repayment date
                  <input type="date" min={openingDate} value={collectionStartDate} onChange={event => setCollectionStartDate(event.target.value)} required />
                </label>
                <label>Loan officer
                  <select value={selectedOfficer?.id ?? (officerId === 'Admin' ? 'Admin' : '')} onChange={event => setOfficerId(event.target.value)} required>
                    <option disabled value="">Select loan officer</option>
                    {loanOfficers.map(officer => <option key={officer.id} value={officer.id}>
                      {officer.name}{officer.employeeNumber && ` · ${officer.employeeNumber}`}
                    </option>)}
                    <option value="Admin">Admin (default)</option>
                  </select>
                </label>
              </div>
              {errors.length > 0 && (
                <div className="loan-validation loan-quick-fields__errors" role="alert">
                  {errors.map(error => <span key={error}>{error}</span>)}
                </div>
              )}
              <div className="loan-quick-fields__actions">
                <button type="button" className="loan-secondary" disabled={isSubmitting || memberSelectionLoading} onClick={() => void submitApplication('Draft')}>
                  <Save size={16} aria-hidden="true" />
                  {isSubmitting ? 'Saving…' : 'Save draft'}
                </button>
                <button type="submit" className="loan-primary" disabled={isSubmitting || memberSelectionLoading}>
                  {isSubmitting ? 'Submitting…' : correctionApplication ? 'Resubmit for verification' : 'Apply for loan'}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </section>

            <section className="loan-quick-panel loan-quick-calculation" aria-labelledby="loan-estimate-heading">
              <h2 id="loan-estimate-heading"><Calculator size={18} aria-hidden="true" /> Repayment estimate</h2>
              <div className="loan-quick-calculation__amount" aria-live="polite">
                <span>{frequency} instalment</span>
                <strong>{formatEstimate(regularInstallment)}</strong>
              </div>
              <dl>
                <div><dt>Principal amount</dt><dd>{formatLoanCurrency(amount || 0)}</dd></div>
                <div><dt>Total interest</dt><dd>{formatEstimate(calculation.totalInterest)}</dd></div>
                <div><dt>Number of instalments</dt><dd>{duration > 0 ? numberOfInstallments : '—'}</dd></div>
                <div><dt>Rounding adjustment</dt><dd>{formatEstimate(extraAmount)}</dd></div>
                <div><dt>Last instalment</dt><dd>{formatEstimate(lastInstallment)}</dd></div>
                <div><dt>Total repayment</dt><dd>{formatEstimate(calculation.totalRepayment)}</dd></div>
              </dl>
            </section>

            <section className="loan-quick-panel loan-quick-member" aria-labelledby="loan-member-heading">
              <h2 id="loan-member-heading"><UserRound size={18} aria-hidden="true" /> Member details</h2>
              <div className="loan-quick-member__identity">
                <span className="loan-quick-member__initials" aria-hidden="true">{member.firstName.slice(0, 1)}{member.lastName.slice(0, 1)}</span>
                <div>
                  <h3>{memberName}</h3>
                  <p>{member.memberNumber}</p>
                </div>
              </div>
              <dl>
                <div><dt><Phone aria-hidden="true" /> Mobile number</dt><dd>{member.mobileNumber || '—'}</dd></div>
                <div><dt><Mail aria-hidden="true" /> Email</dt><dd>{member.email || '—'}</dd></div>
                <div><dt><Building2 aria-hidden="true" /> Branch</dt><dd>{member.branchName || '—'}</dd></div>
                <div><dt><CalendarDays aria-hidden="true" /> Member since</dt><dd>{formatMemberDate(member.registrationDate)}</dd></div>
                <div><dt><BadgeInfo aria-hidden="true" /> Status</dt><dd className="loan-quick-member__status">{member.status || '—'}</dd></div>
                <div><dt><MapPin aria-hidden="true" /> Address</dt><dd>{memberAddress || 'Address not available'}</dd></div>
              </dl>
            </section>
          </div>
        </form>
      )}
    </div>
  )
}
