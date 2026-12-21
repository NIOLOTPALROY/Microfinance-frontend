import { useState, type ChangeEvent, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleAlert, HandCoins, UploadCloud, UsersRound } from 'lucide-react'
import { LoanPageHeader } from '../../personal/components/LoanPageHeader'
import { formatLoanCurrency } from '../../personal/utils/loanFormatting'
import { calculateLoan, type InterestMethod, type RepaymentFrequency } from '../../personal/utils/loanCalculations'
import type { LoanGroup } from '../data/groupLoanTypes'
import type { GroupLoanApplicationDraft, LoanApplicationStatus, LoanDocument } from '../../applications/types'
import '../styles/group-loans.css'

const steps = ['Group & members', 'Loan details', 'Pricing & schedule', 'Review application']

type Props = {
  groups?: LoanGroup[]
  onCreateApplication: (
    draft: GroupLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ) => Promise<string>
}

export default function NewGroupLoanApplication({ groups = [], onCreateApplication }: Props) {
  const [step, setStep] = useState(0)
  const [groupId, setGroupId] = useState(groups[0]?.id ?? '')
  const [selectedMemberIds, setSelectedMemberIds] = useState(groups[0]?.members.map(member => member.id) ?? [])
  const [leaderId, setLeaderId] = useState(groups[0]?.members[0]?.id ?? '')
  const [amount, setAmount] = useState(250000)
  const [purpose, setPurpose] = useState('Small business and household income')
  const [tenure, setTenure] = useState(12)
  const [frequency, setFrequency] = useState<RepaymentFrequency>('Monthly')
  const [method, setMethod] = useState<InterestMethod>('Reducing Balance')
  const [rate, setRate] = useState(18)
  const [processingFee, setProcessingFee] = useState(5000)
  const [insurance, setInsurance] = useState(2500)
  const [firstRepayment, setFirstRepayment] = useState('2027-01-08')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [formValues, setFormValues] = useState<Record<string, string>>({})
  const [documents, setDocuments] = useState<LoanDocument[]>([])
  const [draftApplicationId, setDraftApplicationId] = useState<string | undefined>()
  const [submissionComplete, setSubmissionComplete] = useState(false)

  const group = groups.find(item => item.id === groupId) ?? groups[0]
  if (!group) return <p className="group-loan-empty-state">Create a group before starting a group loan application.</p>
  const selectedMembers = group.members.filter(member => selectedMemberIds.includes(member.id))
  const groupLeader = selectedMembers.find(member => member.id === leaderId) ?? selectedMembers[0]
  const result = calculateLoan(amount, rate, tenure, frequency, method, processingFee, insurance)
  const perMemberPrincipal = selectedMembers.length ? amount / selectedMembers.length : 0
  const perMemberInstalment = selectedMembers.length ? result.instalment / selectedMembers.length : 0

  function chooseGroup(nextGroupId: string) {
    const nextGroup = groups.find(item => item.id === nextGroupId)
    if (!nextGroup) return
    setGroupId(nextGroup.id)
    setSelectedMemberIds(nextGroup.members.map(member => member.id))
    setLeaderId(nextGroup.members[0]?.id ?? '')
    setErrors([])
  }

  function toggleMember(memberId: string) {
    const next = selectedMemberIds.includes(memberId)
      ? selectedMemberIds.filter(id => id !== memberId)
      : [...selectedMemberIds, memberId]
    setSelectedMemberIds(next)
    if (!next.includes(leaderId)) setLeaderId(next[0] ?? '')
    setErrors([])
  }

  function continueToNextStep() {
    const nextErrors: string[] = []
    if (step === 0) {
      if (group.status !== 'Eligible') nextErrors.push('This group needs an eligibility review before an application can proceed.')
      if (selectedMembers.length < 2) nextErrors.push('Select at least two participating group members.')
      if (selectedMembers.some(member => member.kycStatus !== 'Verified')) nextErrors.push('All participating members must have verified KYC.')
    }
    if (step === 1 && amount < 1000) nextErrors.push('Group loan amount must be at least ₹1,000.')
    if (step === 2 && (rate <= 0 || rate > 36)) nextErrors.push('Interest rate must be between 1% and 36%.')

    setErrors(nextErrors)
    setMessage('')
    if (!nextErrors.length) setStep(current => Math.min(steps.length - 1, current + 1))
  }

  function goToStep(index: number) {
    if (index <= step) {
      setErrors([])
      setMessage('')
      setStep(index)
    }
  }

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

  async function completeApplication(status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>) {
    if (submissionComplete) return
    const submittedAmount = Number(formValue('requested_group_amount', String(amount)))
    const submittedRate = Number(formValue('annual_interest_rate', String(rate)))
    const submittedMethod = formValue('interest_method', method) as InterestMethod
    const submittedFrequency = formValue('repayment_frequency', frequency) as RepaymentFrequency
    const submittedTenure = Number(formValue('loan_tenure', String(tenure)))
    const submittedFee = Number(formValue('processing_fee', String(processingFee)))
    const submittedInsurance = Number(formValue('insurance_charge', String(insurance)))
    const submittedResult = calculateLoan(
      submittedAmount,
      submittedRate,
      submittedTenure,
      submittedFrequency,
      submittedMethod,
      submittedFee,
      submittedInsurance,
    )
    const submittedLeader = selectedMembers.find(member => member.id === formValue('group_leader', groupLeader?.id ?? '')) ?? groupLeader
    const draft: GroupLoanApplicationDraft = {
      loanType: 'Group',
      applicantName: group.name,
      memberId: group.id,
      mobileNumber: '',
      branch: group.branch,
      requestedAmount: submittedAmount,
      purpose: formValue('loan_purpose', purpose),
      applicationDate: formValue('application_date', '2026-12-03'),
      assignedEmployee: formValue('loan_officer', 'Priya Sen'),
      group: {
        id: group.id,
        name: group.name,
        leaderName: submittedLeader?.name ?? 'Not selected',
        memberCount: selectedMembers.length,
        meetingDay: group.meetingDay,
        formedOn: group.formedOn,
        members: selectedMembers.map(member => ({ ...member })),
      },
      loan: {
        product: formValue('loan_product', 'Group Development Loan'),
        tenureMonths: submittedTenure,
        remarks: formValue('remarks', ''),
      },
      terms: {
        interestMethod: submittedMethod,
        annualRate: submittedRate,
        frequency: submittedFrequency,
        processingFee: submittedFee,
        insuranceCharge: submittedInsurance,
        firstRepaymentDate: formValue('first_repayment_date', firstRepayment),
        estimatedInterest: submittedResult.totalInterest,
        estimatedTotalRepayment: submittedResult.totalRepayment,
        estimatedInstalment: submittedResult.instalment,
        perMemberPrincipal: selectedMembers.length ? submittedAmount / selectedMembers.length : 0,
        perMemberInstalment: selectedMembers.length ? submittedResult.instalment / selectedMembers.length : 0,
        numberOfInstalments: Number(formValue('number_of_instalments', String(submittedResult.periods))),
        meetingDayAdjustment: formValue('meeting_day_adjustment', 'Move to next group meeting'),
      },
      documents,
    }
    setErrors([])
    try {
      const applicationId = await onCreateApplication(draft, status, draftApplicationId)
      if (status === 'Draft') setDraftApplicationId(applicationId)
      else setSubmissionComplete(true)
      setMessage(status === 'Draft' ? `Draft ${applicationId} saved.` : `Group loan application ${applicationId} submitted for verification.`)
    } catch (reason) {
      setErrors([reason instanceof Error ? reason.message : 'Could not save the group loan application.'])
    }
  }

  function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void completeApplication('Pending Verification')
  }

  return (
    <div className="group-loan-page">
      <LoanPageHeader
        eyebrow="GROUP LENDING"
        title="New group loan application"
        description="Select an eligible group, confirm participating members and set shared loan terms."
      />

      <form className="group-loan-wizard" onChange={captureFormChange} onSubmit={submitApplication}>
        <div className="group-loan-wizard__intro">
          <div className="group-loan-wizard__icon"><UsersRound size={20} /></div>
          <div><strong>Group application</strong><span>Application details are saved and submitted through the server.</span></div>
          <span className="group-loan-reference">NEW APPLICATION</span>
        </div>
        <nav className="group-loan-stepper" aria-label="Group loan application progress">
          {steps.map((label, index) => (
            <button type="button" key={label} className={index === step ? 'active' : index < step ? 'complete' : ''} onClick={() => goToStep(index)}>
              <i>{index < step ? <Check size={14} /> : index + 1}</i>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="group-loan-form">
          <div className="group-loan-form__heading">
            <div><span>STEP {step + 1} OF {steps.length}</span><h2>{steps[step]}</h2></div>
            <p>{step === 0 ? 'Choose the registered borrowing group and confirm who is participating.' : step === 1 ? 'Set the requested group amount, purpose and loan duration.' : step === 2 ? 'Configure shared interest and repayment terms.' : 'Review the complete application before saving or submitting.'}</p>
          </div>

          {errors.length > 0 && (
            <div className="group-loan-alert" role="alert">
              <CircleAlert size={17} />
              <div>{errors.map(error => <span key={error}>{error}</span>)}</div>
            </div>
          )}
          {message && <div className="group-loan-success" role="status">{message}</div>}

          {step === 0 && (
            <div className="group-loan-step-content">
              <div className="group-loan-group-picker">
                <label>Registered group
                  <select name="group_id" value={groupId} onChange={event => chooseGroup(event.target.value)}>
                    {groups.map(item => <option key={item.id} value={item.id}>{item.name} · {item.id}</option>)}
                  </select>
                </label>
                <span className={`group-loan-eligibility${group.status === 'Eligible' ? ' is-eligible' : ' needs-review'}`}>
                  {group.status === 'Eligible' ? <Check size={14} /> : <CircleAlert size={14} />}{group.status}
                </span>
              </div>
              <label className="group-loan-leader">Group leader
                <select name="group_leader" value={groupLeader?.id ?? ''} onChange={event => setLeaderId(event.target.value)}>
                  {selectedMembers.map(member => <option key={member.id} value={member.id}>{member.name} · {member.id}</option>)}
                </select>
              </label>

              <div className="group-loan-profile">
                <div className="group-loan-profile__main">
                  <span className="group-loan-profile__avatar"><UsersRound size={21} /></span>
                  <div><small>GROUP ID · {group.id}</small><h3>{group.name}</h3><span>{group.branch} <i /> Weekly meeting: {group.meetingDay}</span></div>
                </div>
                <div className="group-loan-profile__stats">
                  <div><span>Members</span><strong>{group.members.length}</strong></div>
                  <div><span>Formed</span><strong>{new Date(`${group.formedOn}T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</strong></div>
                  <div><span>Selected</span><strong>{selectedMembers.length}</strong></div>
                </div>
              </div>

              <div className="group-loan-members">
                <div className="group-loan-members__head"><div><h3>Participating members</h3><span>Select at least two KYC-verified members.</span></div><b>{selectedMembers.length} selected</b></div>
                <div className="group-loan-members__table-wrap">
                  <table>
                    <thead><tr><th>Include</th><th>Member</th><th>Member ID</th><th>Joined group</th><th>Savings balance</th><th>KYC</th></tr></thead>
                    <tbody>{group.members.map(member => (
                      <tr key={member.id}>
                        <td><input aria-label={`Include ${member.name}`} type="checkbox" checked={selectedMemberIds.includes(member.id)} onChange={() => toggleMember(member.id)} /></td>
                        <td><strong>{member.name}</strong></td>
                        <td>{member.id}</td>
                        <td>{member.memberSince}</td>
                        <td>{formatLoanCurrency(member.savingsBalance)}</td>
                        <td><span className={`group-loan-kyc${member.kycStatus === 'Verified' ? ' verified' : ' pending'}`}>{member.kycStatus}</span></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="group-loan-fields">
              <label>Loan product<select name="loan_product"><option>Group Development Loan</option><option>Income Generation Loan</option><option>Emergency Group Loan</option></select></label>
              <label>Loan purpose<input name="loan_purpose" value={purpose} onChange={event => setPurpose(event.target.value)} /></label>
              <label>Requested group amount (₹)<input name="requested_group_amount" type="number" min="1000" value={amount} onChange={event => setAmount(Number(event.target.value))} /></label>
              <label>Loan tenure<select name="loan_tenure" value={tenure} onChange={event => setTenure(Number(event.target.value))}><option value={6}>6 months</option><option value={9}>9 months</option><option value={12}>12 months</option><option value={18}>18 months</option><option value={24}>24 months</option></select></label>
              <label>Loan officer<select name="loan_officer"><option>Priya Sen</option><option>Amit Paul</option><option>Debjani Roy</option></select></label>
              <label>Application date<input name="application_date" type="date" defaultValue="2026-12-03" /></label>
              <div className="group-loan-amount-note"><HandCoins size={17} /><span>Indicative equal share: <strong>{formatLoanCurrency(perMemberPrincipal)}</strong> per selected member.</span></div>
              <label className="group-loan-fields__wide">Additional remarks<textarea name="remarks" placeholder="Add any relevant group loan notes..." /></label>
            </div>
          )}

          {step === 2 && (
            <div className="group-loan-fields">
              <label>Interest method<select name="interest_method" value={method} onChange={event => setMethod(event.target.value as InterestMethod)}><option>Reducing Balance</option><option>Flat</option></select></label>
              <label>Annual interest rate (%)<input name="annual_interest_rate" type="number" min="1" max="36" step="0.1" value={rate} onChange={event => setRate(Number(event.target.value))} /></label>
              <label>Repayment frequency<select name="repayment_frequency" value={frequency} onChange={event => setFrequency(event.target.value as RepaymentFrequency)}><option>Weekly</option><option>Fortnightly</option><option>Monthly</option></select></label>
              <label>Processing fee (₹)<input name="processing_fee" type="number" min="0" value={processingFee} onChange={event => setProcessingFee(Number(event.target.value))} /></label>
              <label>Group insurance charge (₹)<input name="insurance_charge" type="number" min="0" value={insurance} onChange={event => setInsurance(Number(event.target.value))} /></label>
              <label>First repayment date<input name="first_repayment_date" type="date" value={firstRepayment} onChange={event => setFirstRepayment(event.target.value)} /></label>
              <label>Number of instalments<input name="number_of_instalments" type="number" min="1" value={Math.max(1, Math.round(tenure * 12 / (frequency === 'Monthly' ? 12 : frequency === 'Fortnightly' ? 26 : 52)))} readOnly /></label>
              <label>Meeting-day adjustment<select name="meeting_day_adjustment"><option>Move to next group meeting</option><option>Move to previous working day</option><option>No adjustment</option></select></label>
              <div className="group-loan-amount-note group-loan-fields__wide"><HandCoins size={17} /><span>Estimated group instalment: <strong>{formatLoanCurrency(result.instalment)}</strong> · about <strong>{formatLoanCurrency(perMemberInstalment)}</strong> per member.</span></div>
            </div>
          )}

          {step === 3 && (
            <div className="group-loan-review">
              <section className="group-loan-review__identity">
                <span className="group-loan-profile__avatar"><UsersRound size={21} /></span>
                <div><small>{group.id} · {group.branch}</small><h3>{group.name}</h3><span>{selectedMembers.length} participating members · meets {group.meetingDay}</span></div>
                <button type="button" onClick={() => goToStep(0)}>Edit group</button>
              </section>
              <div className="group-loan-review__grid">
                <article><span>Total requested</span><strong>{formatLoanCurrency(amount)}</strong></article>
                <article><span>Estimated interest</span><strong>{formatLoanCurrency(result.totalInterest)}</strong></article>
                <article><span>Net disbursement</span><strong>{formatLoanCurrency(result.netDisbursement)}</strong></article>
                <article><span>Group instalment · {frequency}</span><strong>{formatLoanCurrency(result.instalment)}</strong></article>
              </div>
              <section className="group-loan-review__terms">
                <h3>Loan terms</h3>
                <div><span>Product</span><strong>Group Development Loan</strong></div>
                <div><span>Purpose</span><strong>{purpose}</strong></div>
                <div><span>Tenure</span><strong>{tenure} months</strong></div>
                <div><span>Interest</span><strong>{method} · {rate}% p.a.</strong></div>
                <div><span>First repayment</span><strong>{firstRepayment}</strong></div>
              </section>
              <section className="group-loan-review__members">
                <h3>Member allocation <span>Indicative equal share</span></h3>
                {selectedMembers.map(member => <div key={member.id}><span>{member.name}<small>{member.id}</small></span><strong>{formatLoanCurrency(perMemberPrincipal)}</strong></div>)}
              </section>
              <div className="group-loan-documents">
                <label><UploadCloud size={19} /><strong>Group resolution</strong><span>PDF, JPG or PNG · Max 5 MB</span><input name="group_resolution" type="file" accept=".pdf,.jpg,.jpeg,.png" /></label>
                <label><UploadCloud size={19} /><strong>Meeting minutes</strong><span>PDF, JPG or PNG · Max 5 MB</span><input name="meeting_minutes" type="file" accept=".pdf,.jpg,.jpeg,.png" /></label>
                <label><UploadCloud size={19} /><strong>Member supporting documents</strong><span>PDF, JPG or PNG · Max 5 MB</span><input name="member_documents" type="file" accept=".pdf,.jpg,.jpeg,.png" multiple /></label>
              </div>
            </div>
          )}

          <footer className="group-loan-footer">
            <button type="button" className="loan-secondary" disabled={step === 0} onClick={() => { setErrors([]); setMessage(''); setStep(current => Math.max(0, current - 1)) }}><ArrowLeft size={15} /> Previous</button>
            {step < steps.length - 1 ? (
              <button type="button" className="loan-primary" onClick={continueToNextStep}>Continue <ArrowRight size={15} /></button>
            ) : (
              <div><button type="button" className="loan-secondary" onClick={() => void completeApplication('Draft')}>Save as draft</button><button type="submit" className="loan-primary" disabled={submissionComplete}>Submit application <ArrowRight size={15} /></button></div>
            )}
          </footer>
        </div>
      </form>
    </div>
  )
}
