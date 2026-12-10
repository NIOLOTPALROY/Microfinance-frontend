import { useState, type ChangeEvent, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, UploadCloud } from 'lucide-react'
import { demoMembers } from '../data/demoPersonalLoans'
import { LoanPageHeader } from '../components/LoanPageHeader'
import { calculateLoan, type InterestMethod, type RepaymentFrequency } from '../utils/loanCalculations'
import { formatLoanCurrency } from '../utils/loanFormatting'
import type { LoanApplicationStatus, LoanDocument, PersonalLoanApplicationDraft } from '../../applications/types'

const steps = ['Member', 'Loan details', 'Interest', 'Repayment', 'Guarantor', 'Documents', 'Summary']
const stepDescriptions = [
  'Select the registered member and confirm their profile.',
  'Choose the loan product, amount and collection schedule.',
  'Configure interest, fees and penalty conditions.',
  'Set the repayment schedule and instalment rounding.',
  'Capture guarantor information and verification status.',
  'Upload the required supporting documents.',
  'Review all details before submitting the application.',
]

type Props = {
  onCreateApplication: (
    draft: PersonalLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ) => string
}

function getDurationUnit(frequency: RepaymentFrequency) {
  if (frequency === 'Weekly') return 'Weeks'
  if (frequency === 'Fortnightly') return 'Fortnights'
  if (frequency === 'Monthly') return 'Months'
  return 'Days'
}

function getPenaltyPeriodLabel(frequency: RepaymentFrequency, customIntervalDays: number) {
  if (frequency === 'Custom') return customIntervalDays > 0 ? `${customIntervalDays}-day period` : 'custom collection period'
  return getDurationUnit(frequency).replace(/s$/, '').toLowerCase()
}

function getInstallmentCount(duration: number, frequency: RepaymentFrequency, customIntervalDays: number) {
  if (!Number.isInteger(duration) || duration < 1) return 0
  if (frequency !== 'Custom') return duration
  if (!Number.isInteger(customIntervalDays) || customIntervalDays < 1) return 0
  return Math.ceil(duration / customIntervalDays)
}

function getPaymentsPerYear(frequency: RepaymentFrequency, customIntervalDays: number) {
  if (frequency === 'Custom') return Number.isInteger(customIntervalDays) && customIntervalDays > 0 ? 365 / customIntervalDays : 12
  return { Daily: 365, Weekly: 52, Fortnightly: 26, Monthly: 12 }[frequency]
}

function getInstallmentDate(
  firstDate: string,
  frequency: RepaymentFrequency,
  installmentIndex: number,
  customIntervalDays: number,
  nonWorkingDayAdjustment: string,
) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(firstDate)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null

  if (frequency === 'Monthly') {
    const targetMonth = month - 1 + installmentIndex
    const targetYear = year + Math.floor(targetMonth / 12)
    const normalizedMonth = targetMonth % 12
    const lastDay = new Date(targetYear, normalizedMonth + 1, 0).getDate()
    date.setFullYear(targetYear, normalizedMonth, Math.min(day, lastDay))
  } else {
    const intervalDays = frequency === 'Daily' ? 1
      : frequency === 'Weekly' ? 7
        : frequency === 'Fortnightly' ? 14
          : customIntervalDays
    if (!Number.isInteger(intervalDays) || intervalDays < 1) return null
    date.setDate(date.getDate() + intervalDays * installmentIndex)
  }

  if (nonWorkingDayAdjustment === 'Next working day') {
    while (date.getDay() === 0 || date.getDay() === 6) date.setDate(date.getDate() + 1)
  } else if (nonWorkingDayAdjustment === 'Previous working day') {
    while (date.getDay() === 0 || date.getDay() === 6) date.setDate(date.getDate() - 1)
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function roundInstallment(value: number, roundingMethod: string) {
  if (roundingMethod === 'Round up') return Math.ceil(value)
  if (roundingMethod === 'Round down') return Math.floor(value)
  return Math.round(value)
}

function calculateApplicationRepayment({
  principal,
  annualRate,
  numberOfInstalments,
  frequency,
  customIntervalDays,
  method,
  processingFee,
  additionalCharges,
  firstRepaymentDate,
  roundingMethod,
  nonWorkingDayAdjustment,
}: {
  principal: number
  annualRate: number
  numberOfInstalments: number
  frequency: RepaymentFrequency
  customIntervalDays: number
  method: InterestMethod
  processingFee: number
  additionalCharges: number
  firstRepaymentDate: string
  roundingMethod: string
  nonWorkingDayAdjustment: string
}) {
  const tenureMonths = numberOfInstalments > 0
    ? numberOfInstalments * 12 / getPaymentsPerYear(frequency, customIntervalDays)
    : 1
  const baseCalculation = calculateLoan(
    principal,
    annualRate,
    tenureMonths,
    frequency,
    method,
    processingFee,
    additionalCharges,
    frequency === 'Custom' ? customIntervalDays : undefined,
  )
  const regularInstalment = roundInstallment(baseCalculation.instalment, roundingMethod)
  let balance = principal
  let interestPaid = 0
  const schedule = Array.from({ length: Math.max(0, numberOfInstalments) }, (_, index) => {
    const date = getInstallmentDate(firstRepaymentDate, frequency, index, customIntervalDays, nonWorkingDayAdjustment)
    if (!date) return null
    const lastInstallment = index === numberOfInstalments - 1
    const interest = method === 'Flat'
      ? lastInstallment
        ? Math.max(0, baseCalculation.totalInterest - interestPaid)
        : baseCalculation.totalInterest / numberOfInstalments
      : Math.max(0, balance * baseCalculation.periodicRate)
    const instalment = lastInstallment
      ? balance + interest
      : Math.min(regularInstalment, balance + interest)
    const principalPaid = lastInstallment ? balance : Math.max(0, instalment - interest)
    balance = Math.max(0, balance - principalPaid)
    interestPaid += interest
    return {
      number: index + 1,
      date,
      principal: principalPaid,
      interest,
      instalment,
      balance,
    }
  }).filter((row): row is NonNullable<typeof row> => row !== null)
  const totalInterest = schedule.reduce((total, row) => total + row.interest, 0)
  const totalRepayment = schedule.reduce((total, row) => total + row.instalment, 0)

  return {
    ...baseCalculation,
    totalInterest,
    totalRepayment,
    instalment: schedule[0]?.instalment ?? baseCalculation.instalment,
    netDisbursement: Math.max(0, principal - processingFee - additionalCharges),
    schedule,
  }
}

function formatInstalmentPrincipal(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export default function NewLoanApplication({ onCreateApplication }: Props) {
  const [step, setStep] = useState(0)
  const [memberId, setMemberId] = useState(demoMembers[0].id)
  const [amountInput, setAmountInput] = useState('0')
  const [durationInput, setDurationInput] = useState('0')
  const [rateInput, setRateInput] = useState('0')
  const [penaltyAmountInput, setPenaltyAmountInput] = useState('0')
  const [gracePeriodDaysInput, setGracePeriodDaysInput] = useState('0')
  const [method, setMethod] = useState<InterestMethod>('Flat')
  const [frequency, setFrequency] = useState<RepaymentFrequency>('Daily')
  const [customIntervalDaysInput, setCustomIntervalDaysInput] = useState('1')
  const [errors, setErrors] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [formValues, setFormValues] = useState<Record<string, string>>({})
  const [documents, setDocuments] = useState<LoanDocument[]>([])
  const [draftApplicationId, setDraftApplicationId] = useState<string | undefined>()
  const [submissionComplete, setSubmissionComplete] = useState(false)
  const member = demoMembers.find(item => item.id === memberId) ?? demoMembers[0]
  const amount = Number(amountInput)
  const duration = Number(durationInput)
  const rate = Number(rateInput)
  const penaltyAmount = Number(penaltyAmountInput)
  const gracePeriodDays = Number(gracePeriodDaysInput)
  const customIntervalDays = Number(customIntervalDaysInput)
  const processingFee = Number(formValues.processing_fee ?? '0')
  const insuranceCharge = Number(formValues.insurance_charge ?? '850')
  const otherCharges = Number(formValues.other_charges ?? '0')
  const firstRepaymentDate = formValues.first_repayment_date ?? '2027-01-08'
  const roundingMethod = formValues.instalment_rounding_method ?? 'Nearest rupee'
  const nonWorkingDayAdjustment = formValues.non_working_day_adjustment ?? 'Next working day'
  const numberOfInstalments = getInstallmentCount(duration, frequency, customIntervalDays)
  const collectionAssumption = frequency === 'Daily'
    ? 'assuming daily collection on every calendar day'
    : frequency === 'Weekly'
      ? 'assuming one collection every week'
      : frequency === 'Fortnightly'
        ? 'assuming one collection every two weeks'
        : frequency === 'Monthly'
          ? 'assuming one collection per month'
    : frequency === 'Custom' && (!Number.isInteger(customIntervalDays) || customIntervalDays < 1)
      ? 'enter a valid custom collection interval'
      : `assuming one collection every ${customIntervalDays} days`
  const result = calculateApplicationRepayment({
    principal: amount,
    annualRate: rate,
    numberOfInstalments,
    frequency,
    customIntervalDays,
    method,
    processingFee,
    additionalCharges: insuranceCharge + otherCharges,
    firstRepaymentDate,
    roundingMethod,
    nonWorkingDayAdjustment,
  })

  function captureFormChange(event: ChangeEvent<HTMLFormElement>) {
    const target = event.target
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement) || !target.name) return
    if (target instanceof HTMLInputElement && target.type === 'file') {
      const selectedFiles = Array.from(target.files ?? []).map(file => ({ name: file.name, type: file.type, size: file.size, category: target.name }))
      setDocuments(current => [
        ...current.filter(document => document.category !== target.name),
        ...selectedFiles,
      ])
      return
    }
    setFormValues(current => ({ ...current, [target.name]: target.value }))
  }

  function formValue(name: string, fallback: string) {
    return formValues[name] ?? fallback
  }

  function saveApplication(status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>) {
    if (submissionComplete) return
    const submittedAmount = amount
    const submittedRate = rate
    const submittedMethod = method
    const submittedFrequency = frequency
    const submittedDuration = duration
    const submittedPenaltyAmount = penaltyAmount
    const submittedCustomIntervalDays = customIntervalDays
    const submittedNumberOfInstalments = getInstallmentCount(submittedDuration, submittedFrequency, submittedCustomIntervalDays)
    const submittedFees = Number(formValue('processing_fee', '0'))
    const submittedInsurance = Number(formValue('insurance_charge', '850'))
    const submittedOtherCharges = Number(formValue('other_charges', '0'))
    const submittedFirstRepaymentDate = formValue('first_repayment_date', '2027-01-08')
    const submittedRoundingMethod = formValue('instalment_rounding_method', 'Nearest rupee')
    const submittedNonWorkingDayAdjustment = formValue('non_working_day_adjustment', 'Next working day')
    const submittedCalculation = calculateApplicationRepayment({
      principal: submittedAmount,
      annualRate: submittedRate,
      numberOfInstalments: submittedNumberOfInstalments,
      frequency: submittedFrequency,
      customIntervalDays: submittedCustomIntervalDays,
      method: submittedMethod,
      processingFee: submittedFees,
      additionalCharges: submittedInsurance + submittedOtherCharges,
      firstRepaymentDate: submittedFirstRepaymentDate,
      roundingMethod: submittedRoundingMethod,
      nonWorkingDayAdjustment: submittedNonWorkingDayAdjustment,
    })
    const application: PersonalLoanApplicationDraft = {
      loanType: 'Personal',
      applicantName: formValue('member_name', member.name),
      memberId: formValue('member_id', member.id),
      mobileNumber: formValue('mobile_number', member.mobile),
      branch: formValue('branch', member.branch),
      requestedAmount: submittedAmount,
      purpose: formValue('loan_purpose', 'Working capital'),
      applicationDate: formValue('application_date', '2026-12-03'),
      assignedEmployee: formValue('loan_officer', 'Priya Sen'),
      member: {
        registrationDate: formValue('registration_date', member.registration),
        kycStatus: formValue('kyc_status', member.kyc),
        existingActiveLoans: Number(formValue('existing_active_loans', String(member.activeLoans))),
        address: formValue('member_address', member.address),
      },
      loan: {
        product: formValue('loan_product', 'Micro Personal Loan'),
        duration: submittedDuration,
        durationUnit: getDurationUnit(submittedFrequency),
        remarks: formValue('remarks', 'Application submitted for personal financing.'),
      },
      interest: {
        method: submittedMethod,
        annualRate: submittedRate,
        processingFee: submittedFees,
        insuranceCharge: submittedInsurance,
        otherCharges: submittedOtherCharges,
        penaltyAmount: submittedPenaltyAmount,
        estimatedInterest: submittedCalculation.totalInterest,
        estimatedTotalRepayment: submittedCalculation.totalRepayment,
        estimatedInstalment: submittedCalculation.instalment,
      },
      repayment: {
        frequency: submittedFrequency,
        customIntervalDays: submittedFrequency === 'Custom' ? submittedCustomIntervalDays : undefined,
        firstRepaymentDate: submittedFirstRepaymentDate,
        numberOfInstalments: submittedNumberOfInstalments,
        gracePeriod: `${gracePeriodDays} days`,
        nonWorkingDayAdjustment: submittedNonWorkingDayAdjustment,
        roundingMethod: submittedRoundingMethod,
      },
      guarantor: {
        name: formValue('guarantor_name', 'Arup Roy'),
        relationship: formValue('relationship', 'Spouse'),
        mobileNumber: formValue('guarantor_mobile_number', '9800011223'),
        address: formValue('address', '10 Lake View Road, Kolkata'),
        identityVerificationStatus: formValue('identity_verification_status', 'Verified'),
      },
      documents,
    }
    const applicationId = onCreateApplication(application, status, draftApplicationId)
    if (status === 'Draft') setDraftApplicationId(applicationId)
    else setSubmissionComplete(true)
    setErrors([])
    setMessage(status === 'Draft' ? `Draft ${applicationId} saved in this dashboard session.` : `Application ${applicationId} submitted for verification.`)
  }

  function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    saveApplication('Pending Verification')
  }

  function next() {
    const nextErrors: string[] = []
    if (step === 1 && (!Number.isFinite(amount) || amount < 1000)) nextErrors.push('Loan amount must be at least ₹1,000.')
    if (step === 1 && (!Number.isInteger(duration) || duration < 1)) nextErrors.push(`Loan duration must be a whole number of at least one ${getDurationUnit(frequency).toLowerCase().replace(/s$/, '')}.`)
    if (step === 1 && frequency === 'Custom' && (!Number.isInteger(customIntervalDays) || customIntervalDays < 1)) nextErrors.push('Custom collection interval must be a whole number of at least one day.')
    if (step === 2 && (!Number.isFinite(rate) || rate <= 0 || rate > 36)) nextErrors.push('Interest rate must be between 1% and 36%.')
    if (step === 2 && [processingFee, insuranceCharge, otherCharges].some(value => !Number.isFinite(value) || value < 0)) nextErrors.push('Fees and charges must be zero or a positive amount.')
    if (step === 2 && (!penaltyAmountInput.trim() || !Number.isFinite(penaltyAmount) || penaltyAmount < 0)) nextErrors.push('Penalty amount must be zero or a positive amount.')
    if (step === 3 && !getInstallmentDate(firstRepaymentDate, frequency, 0, customIntervalDays, nonWorkingDayAdjustment)) nextErrors.push('Enter a valid first repayment date.')
    if (step === 3 && (!Number.isInteger(gracePeriodDays) || gracePeriodDays < 0)) nextErrors.push('Grace period must be a whole number of zero or more days.')
    setErrors(nextErrors)
    setMessage('')
    if (!nextErrors.length) setStep(value => Math.min(6, value + 1))
  }

  function previous() {
    setErrors([])
    setMessage('')
    setStep(value => Math.max(0, value - 1))
  }

  function field(label: string, value: string) {
    const name = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    return <label key={label}>{label}<input name={name} defaultValue={value} /></label>
  }

  const totalFees = processingFee + insuranceCharge + otherCharges
  const summaryItems: Array<[string, string]> = [
    ['Applicant', formValue('member_name', member.name)],
    ['Member ID', memberId],
    ['Mobile number', formValue('mobile_number', member.mobile)],
    ['Branch', formValue('branch', member.branch)],
    ['Registration date', formValue('registration_date', member.registration)],
    ['KYC status', formValue('kyc_status', member.kyc)],
    ['Existing active loans', formValue('existing_active_loans', String(member.activeLoans))],
    ['Member address', formValue('member_address', member.address)],
    ['Product', formValue('loan_product', 'Micro Personal Loan')],
    ['Loan purpose', formValue('loan_purpose', 'Working capital')],
    ['Requested principal', formatLoanCurrency(amount)],
    ['Loan duration', `${duration} ${getDurationUnit(frequency).toLowerCase()}`],
    ['Collection frequency', frequency === 'Custom' ? `Custom, every ${customIntervalDays} days` : frequency],
    ['Number of instalments', String(numberOfInstalments)],
    ['Interest method', method],
    ['Annual rate', `${rate}%`],
    ['Total interest', formatLoanCurrency(result.totalInterest)],
    ['Total repayment', formatLoanCurrency(result.totalRepayment)],
    ['Estimated instalment', formatLoanCurrency(result.instalment)],
    ['Processing fee', formatLoanCurrency(processingFee)],
    ['Insurance charge', formatLoanCurrency(insuranceCharge)],
    ['Other charges', formatLoanCurrency(otherCharges)],
    ['Total fees and charges', formatLoanCurrency(totalFees)],
    ['Net disbursement', formatLoanCurrency(result.netDisbursement)],
    ['Penalty rule', penaltyAmount > 0
      ? `${formatLoanCurrency(penaltyAmount)} per overdue ${getPenaltyPeriodLabel(frequency, customIntervalDays)}`
      : 'No penalty'],
    ['Application date', formValue('application_date', '2026-12-03')],
    ['Assigned loan officer', formValue('loan_officer', 'Priya Sen')],
    ['First repayment date', firstRepaymentDate],
    ['Grace period', `${gracePeriodDays} days`],
    ['Non-working day adjustment', nonWorkingDayAdjustment],
    ['Instalment rounding', roundingMethod],
    ['Guarantor', formValue('guarantor_name', 'Arup Roy')],
    ['Guarantor relationship', formValue('relationship', 'Spouse')],
    ['Guarantor mobile', formValue('guarantor_mobile_number', '9800011223')],
    ['Guarantor address', formValue('address', '10 Lake View Road, Kolkata')],
    ['Guarantor verification', formValue('identity_verification_status', 'Verified')],
    ['Remarks', formValue('remarks', 'Application submitted for personal financing.')],
    ['Supporting documents', documents.length ? documents.map(document => document.name).join(', ') : 'None uploaded'],
  ]

  return (
    <>
      <LoanPageHeader
        title="Personal loan application"
        description="Complete all required details before submitting for approval."
      />
      <form className="loan-wizard" onChange={captureFormChange} onSubmit={submitApplication}>
        <nav className="loan-stepper" aria-label="Application progress">
          {steps.map((name, index) => (
            <button
              type="button"
              key={name}
              className={index === step ? 'active' : index < step ? 'complete' : ''}
              onClick={() => index <= step && setStep(index)}
            >
              <i>{index < step ? <Check size={13} /> : index + 1}</i>
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="loan-form-card">
          {errors.length > 0 && <div className="loan-validation" role="alert">{errors.map(error => <span key={error}>{error}</span>)}</div>}
          {message && <div className="loan-validation loan-validation--success" role="status">{message}</div>}
          <div className="loan-form-section-head">
            <div>
              <span>STEP {step + 1} OF {steps.length}</span>
              <h2>{steps[step]}</h2>
              <p>{stepDescriptions[step]}</p>
            </div>
            {step === 0 && <span className="loan-member-status">KYC Verified</span>}
          </div>

          {step === 0 && (
            <div className="loan-form-grid" key={memberId}>
              <label>Existing Member ID
                <select name="member_id" value={memberId} onChange={event => {
                  setMemberId(event.target.value)
                  setFormValues(current => {
                    const next = { ...current }
                    for (const name of ['member_name', 'mobile_number', 'branch', 'registration_date', 'kyc_status', 'existing_active_loans', 'member_address']) {
                      delete next[name]
                    }
                    return next
                  })
                }}>
                  {demoMembers.map(item => <option key={item.id} value={item.id}>{item.id} — {item.name}</option>)}
                </select>
              </label>
              {field('Member Name', member.name)}
              {field('Mobile Number', member.mobile)}
              {field('Branch', member.branch)}
              {field('Registration Date', member.registration)}
              {field('KYC Status', member.kyc)}
              {field('Existing Active Loans', String(member.activeLoans))}
              {field('Member Address', member.address)}
            </div>
          )}

          {step === 1 && (
            <div className="loan-details-sections">
              <section className="loan-details-section">
                <h3>Loan Information</h3>
                <div className="loan-form-grid">
                  <label>Loan Product<select name="loan_product"><option>Micro Personal Loan</option><option>Quick Personal Loan</option><option>Emergency Loan</option></select></label>
                  {field('Loan Purpose', 'Working capital')}
                </div>
              </section>
              <section className="loan-details-section">
                <h3>Repayment Configuration</h3>
                <div className="loan-form-grid">
                  <label className="loan-span-2">Loan Amount (₹)<input name="requested_amount" type="number" min="1000" value={amountInput} onChange={event => setAmountInput(event.target.value)} /></label>
                  <label>Collection Frequency<select name="repayment_frequency" value={frequency} onChange={event => setFrequency(event.target.value as RepaymentFrequency)}><option>Daily</option><option>Weekly</option><option>Fortnightly</option><option>Monthly</option><option>Custom</option></select></label>
                  <label className="loan-duration-field">Loan Duration
                    <span className="loan-duration-input">
                      <input name="loan_duration" type="number" min="1" step="1" value={durationInput} onChange={event => setDurationInput(event.target.value)} />
                      <span aria-hidden="true">{getDurationUnit(frequency)}</span>
                    </span>
                  </label>
                  {frequency === 'Custom' && (
                    <label className="loan-span-2">Custom Collection Interval (days)
                      <input type="number" min="1" step="1" value={customIntervalDaysInput} onChange={event => setCustomIntervalDaysInput(event.target.value)} />
                    </label>
                  )}
                  <section className="loan-auto-installments loan-span-2" aria-label="Auto-calculated instalments">
                    <header><h4>Auto-calculated instalments</h4><span>Automatic</span></header>
                    <strong>{numberOfInstalments || '—'}</strong>
                    <p>Total instalments ({collectionAssumption})</p>
                    <div><span>Principal per instalment</span><strong>{numberOfInstalments && amount >= 1000 ? formatInstalmentPrincipal(amount / numberOfInstalments) : '—'}</strong></div>
                    <small>Excluding interest and other applicable charges.</small>
                  </section>
                </div>
              </section>
              <section className="loan-details-section">
                <h3>Additional Details</h3>
                <div className="loan-form-grid">
                  <label>Application Date<input name="application_date" type="date" defaultValue="2026-12-03" /></label>
                  <label>Loan Officer<select name="loan_officer"><option>Priya Sen</option><option>Amit Paul</option><option>Debjani Roy</option></select></label>
                  <label className="loan-span-2">Remarks<textarea name="remarks" defaultValue="Application submitted for personal financing." /></label>
                </div>
              </section>
            </div>
          )}

          {step === 2 && (
            <div className="loan-form-grid">
              <label>Interest Method<select name="interest_method" value={method} onChange={event => setMethod(event.target.value as InterestMethod)}><option>Flat</option><option>Reducing Balance</option></select></label>
              <label>Annual Interest Rate<input name="annual_interest_rate" type="number" min="0" step="0.01" value={rateInput} onChange={event => setRateInput(event.target.value)} /></label>
              <label>Processing Fee (₹)<input name="processing_fee" type="number" min="0" step="0.01" defaultValue="0" /></label>
              <label>Insurance Charge (₹)<input name="insurance_charge" type="number" min="0" step="0.01" defaultValue="850" /></label>
              <label>Other Charges (₹)<input name="other_charges" type="number" min="0" step="0.01" defaultValue="0" /></label>
              <label className="loan-span-2">Penalty amount per overdue period (₹)
                <input name="penalty_amount" type="number" min="0" step="0.01" value={penaltyAmountInput} onChange={event => setPenaltyAmountInput(event.target.value)} />
                <small>Charged once for each full {getPenaltyPeriodLabel(frequency, customIntervalDays)} elapsed after an instalment's grace period.</small>
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="loan-form-grid">
              <label>First Repayment Date<input type="date" name="first_repayment_date" defaultValue="2027-01-08" /></label>
              <label>Grace Period (days)<input name="grace_period" type="number" min="0" step="1" value={gracePeriodDaysInput} onChange={event => setGracePeriodDaysInput(event.target.value)} /></label>
              <label>Non-working Day Adjustment<select name="non_working_day_adjustment"><option>Next working day</option><option>Previous working day</option><option>No adjustment</option></select></label>
              <label>Instalment Rounding Method<select name="instalment_rounding_method"><option>Nearest rupee</option><option>Round up</option><option>Round down</option></select></label>
            </div>
          )}

          {step === 4 && (
            <div className="loan-form-grid">
              {field('Guarantor Name', 'Arup Roy')}
              <label>Relationship<select name="relationship"><option>Spouse</option><option>Parent</option><option>Sibling</option><option>Friend</option></select></label>
              {field('Guarantor Mobile Number', '9800011223')}
              {field('Address', '10 Lake View Road, Kolkata')}
              <label>Identity Verification Status<select name="identity_verification_status"><option>Verified</option><option>Pending</option></select></label>
              <label className="loan-span-2">Supporting Documents<input name="supporting_documents" type="file" multiple /></label>
            </div>
          )}

          {step === 5 && (
            <div className="loan-upload-grid">
              {['Member Photograph', 'Identity Proof', 'Address Proof', 'Income / Business Proof', 'Guarantor Documents', 'Other Supporting Documents'].map(name => (
                <label className="loan-upload" key={name}>
                  <UploadCloud size={22} />
                  <strong>{name}</strong>
                  <span>PDF, JPG or PNG · Max 5 MB</span>
                  <input name={name.toLowerCase().replace(/[^a-z0-9]+/g, '_')} type="file" accept=".pdf,.jpg,.jpeg,.png" />
                </label>
              ))}
            </div>
          )}

          {step === 6 && (
            <div className="loan-summary-grid">
              {summaryItems.map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}
              <section className="loan-span-2 loan-summary-schedule">
                <h3>Repayment schedule ({result.schedule.length} instalments)</h3>
                <div className="loan-table-scroll">
                  <table className="loan-schedule">
                    <thead><tr><th>#</th><th>Due date</th><th>Principal</th><th>Interest</th><th>Instalment</th><th>Balance</th></tr></thead>
                    <tbody>
                      {result.schedule.map(row => (
                        <tr key={row.number}>
                          <td>{row.number}</td>
                          <td>{row.date}</td>
                          <td>{formatLoanCurrency(row.principal)}</td>
                          <td>{formatLoanCurrency(row.interest)}</td>
                          <td>{formatLoanCurrency(row.instalment)}</td>
                          <td>{formatLoanCurrency(row.balance)}</td>
                        </tr>
                      ))}
                      {!result.schedule.length && <tr><td colSpan={6}>Schedule unavailable. Check the duration and first repayment date.</td></tr>}
                    </tbody>
                  </table>
                </div>
                <small>Fees are shown separately and deducted from disbursement. Penalties are not included in scheduled repayment.</small>
              </section>
            </div>
          )}

          <footer className="loan-wizard-footer">
            <button type="button" className="loan-secondary" disabled={step === 0} onClick={previous}><ArrowLeft size={15} /> Previous</button>
            {step === 6 ? (
              <div>
                <button type="button" className="loan-secondary" onClick={() => saveApplication('Draft')}>Save as Draft</button>
                <button type="submit" className="loan-primary" disabled={submissionComplete}>Submit Application</button>
              </div>
            ) : (
              <button type="button" className="loan-primary" onClick={next}>Next Step <ArrowRight size={15} /></button>
            )}
          </footer>
        </div>
      </form>
    </>
  )
}
