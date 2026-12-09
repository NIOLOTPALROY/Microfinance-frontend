import { useState, type ChangeEvent, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, UploadCloud } from 'lucide-react'
import { demoMembers } from '../data/demoPersonalLoans'
import { LoanPageHeader } from '../components/LoanPageHeader'
import RepaymentScheduleTable from '../components/RepaymentScheduleTable'
import { calculateLoan, type InterestMethod, type RepaymentFrequency } from '../utils/loanCalculations'
import { formatLoanCurrency } from '../utils/loanFormatting'
import type { LoanApplicationStatus, LoanDocument, PersonalLoanApplicationDraft } from '../../applications/types'

const steps = ['Member', 'Loan details', 'Interest', 'Repayment', 'Guarantor', 'Documents', 'Summary']
const stepDescriptions = [
  'Select the registered member and confirm their profile.',
  'Choose the loan product and define the requested terms.',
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

export default function NewLoanApplication({ onCreateApplication }: Props) {
  const [step, setStep] = useState(0)
  const [memberId, setMemberId] = useState(demoMembers[0].id)
  const [amount, setAmount] = useState(85000)
  const [rate, setRate] = useState(18)
  const [method, setMethod] = useState<InterestMethod>('Reducing Balance')
  const [frequency, setFrequency] = useState<RepaymentFrequency>('Monthly')
  const [errors, setErrors] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [formValues, setFormValues] = useState<Record<string, string>>({})
  const [documents, setDocuments] = useState<LoanDocument[]>([])
  const [draftApplicationId, setDraftApplicationId] = useState<string | undefined>()
  const [submissionComplete, setSubmissionComplete] = useState(false)
  const member = demoMembers.find(item => item.id === memberId) ?? demoMembers[0]
  const result = calculateLoan(amount, rate, 12, frequency, method)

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
    const submittedAmount = Number(formValue('requested_amount', String(amount)))
    const submittedRate = Number(formValue('annual_interest_rate', String(rate)))
    const submittedMethod = formValue('interest_method', method) as InterestMethod
    const submittedFrequency = formValue('repayment_frequency', 'Monthly') as RepaymentFrequency
    const submittedTenure = Number(formValue('loan_tenure', '12'))
    const submittedTenureUnit = formValue('tenure_unit', 'Months')
    const submittedFees = Number(formValue('processing_fee', '1700'))
    const submittedInsurance = Number(formValue('insurance_charge', '850'))
    const submittedOtherCharges = Number(formValue('other_charges', '0'))
    const submittedCalculation = calculateLoan(
      submittedAmount,
      submittedRate,
      submittedTenureUnit === 'Days' ? submittedTenure / 30 : submittedTenure,
      submittedFrequency,
      submittedMethod,
      submittedFees,
      submittedInsurance + submittedOtherCharges,
    )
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
        tenure: formValue('loan_tenure', '12'),
        tenureUnit: formValue('tenure_unit', 'Months'),
        remarks: formValue('remarks', 'Application submitted for personal financing.'),
      },
      interest: {
        method: submittedMethod,
        annualRate: submittedRate,
        processingFee: submittedFees,
        insuranceCharge: submittedInsurance,
        otherCharges: submittedOtherCharges,
        penaltyConfiguration: formValue('penalty_configuration', '2% per month on overdue amount'),
        estimatedInterest: submittedCalculation.totalInterest,
        estimatedTotalRepayment: submittedCalculation.totalRepayment,
        estimatedInstalment: submittedCalculation.instalment,
      },
      repayment: {
        frequency: submittedFrequency,
        firstRepaymentDate: formValue('first_repayment_date', '2027-01-08'),
        numberOfInstalments: Number(formValue('number_of_instalments', '12')),
        gracePeriod: formValue('grace_period', '3 days'),
        nonWorkingDayAdjustment: formValue('non_working_day_adjustment', 'Next working day'),
        roundingMethod: formValue('instalment_rounding_method', 'Nearest rupee'),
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
    if (step === 1 && amount < 1000) nextErrors.push('Requested amount must be at least ₹1,000.')
    if (step === 2 && (rate <= 0 || rate > 36)) nextErrors.push('Interest rate must be between 1% and 36%.')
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

  return (
    <>
      <LoanPageHeader
        eyebrow="NEW APPLICATION"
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
            <div className="loan-form-grid">
              <label>Existing Member ID
                <select name="member_id" value={memberId} onChange={event => setMemberId(event.target.value)}>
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
            <div className="loan-form-grid">
              <label>Loan Product<select name="loan_product"><option>Micro Personal Loan</option><option>Quick Personal Loan</option><option>Emergency Loan</option></select></label>
              {field('Loan Purpose', 'Working capital')}
              <label>Requested Amount<input name="requested_amount" type="number" value={amount} onChange={event => setAmount(Number(event.target.value))} /></label>
              {field('Loan Tenure', '12')}
              <label>Tenure Unit<select name="tenure_unit"><option>Months</option><option>Days</option></select></label>
              <label>Repayment Frequency<select name="repayment_frequency" value={frequency} onChange={event => setFrequency(event.target.value as RepaymentFrequency)}><option>Monthly</option><option>Weekly</option><option>Fortnightly</option><option>Daily</option><option>Custom</option></select></label>
              <label>Loan Officer<select name="loan_officer"><option>Priya Sen</option><option>Amit Paul</option><option>Debjani Roy</option></select></label>
              <label>Application Date<input name="application_date" type="date" defaultValue="2026-12-03" /></label>
              <label className="loan-span-2">Remarks<textarea name="remarks" defaultValue="Application submitted for personal financing." /></label>
            </div>
          )}

          {step === 2 && (
            <div className="loan-form-grid">
              <label>Interest Method<select name="interest_method" value={method} onChange={event => setMethod(event.target.value as InterestMethod)}><option>Flat</option><option>Reducing Balance</option></select></label>
              <label>Annual Interest Rate<input name="annual_interest_rate" type="number" value={rate} onChange={event => setRate(Number(event.target.value))} /></label>
              {field('Processing Fee', '1700')}
              {field('Insurance Charge', '850')}
              {field('Other Charges', '0')}
              <label>Penalty Configuration<select name="penalty_configuration"><option>2% per month on overdue amount</option><option>Fixed penalty ₹500</option><option>No penalty</option></select></label>
            </div>
          )}

          {step === 3 && (
            <div className="loan-form-grid">
              <label>Repayment Frequency<select name="repayment_frequency" value={frequency} onChange={event => setFrequency(event.target.value as RepaymentFrequency)}><option>Monthly</option><option>Weekly</option><option>Fortnightly</option><option>Daily</option><option>Custom</option></select></label>
              {field('First Repayment Date', '2027-01-08')}
              <label>Number of Instalments<input name="number_of_instalments" type="number" defaultValue={12} /></label>
              {field('Grace Period', '3 days')}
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
              <article><span>Requested principal</span><strong>{formatLoanCurrency(amount)}</strong></article>
              <article><span>Interest method</span><strong>{method}</strong></article>
              <article><span>Annual rate</span><strong>{rate}%</strong></article>
              <article><span>Total interest</span><strong>{formatLoanCurrency(result.totalInterest)}</strong></article>
              <article><span>Net disbursement</span><strong>{formatLoanCurrency(result.netDisbursement)}</strong></article>
              <article><span>Estimated instalment</span><strong>{formatLoanCurrency(result.instalment)}</strong></article>
              <div className="loan-span-2"><RepaymentScheduleTable principal={amount} /></div>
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
