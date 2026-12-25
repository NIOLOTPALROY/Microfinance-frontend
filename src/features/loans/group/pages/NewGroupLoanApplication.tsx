import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Check, CircleAlert, FileText, HandCoins, Pencil, ShieldCheck, Split, UsersRound, Wallet } from 'lucide-react'
import { formatLoanCurrency, formatLoanCurrencyDetailed } from '../../personal/utils/loanFormatting'
import { calculateLoan, type InterestMethod, type RepaymentFrequency } from '../../personal/utils/loanCalculations'
import { notifyError, notifySuccess } from '../../../../services/notifications'
import type { LoanGroup } from '../data/groupLoanTypes'
import memberService from '../../../members/services/memberService'
import type { MemberRecord } from '../../../members/types'
import type { GroupLoanApplication, GroupLoanApplicationDraft, GroupLoanMemberDocument, LoanApplicationStatus } from '../../applications/types'
import '../styles/group-loans.css'

const steps = ['Group & members', 'Loan details', 'Pricing & schedule', 'Review application']
type TenureType = 'Days' | 'Weeks' | 'Months'
type MemberDocumentPreview = GroupLoanMemberDocument & { url?: string; error?: string }
type MemberDocumentLoadState = {
  key: string
  documents: MemberDocumentPreview[]
  error: string
}

async function loadGroupMemberRecord(memberId: string, signal: AbortSignal): Promise<MemberRecord> {
  if (memberId.startsWith('MEM-')) {
    const result = await memberService.searchMembers(1, 10, memberId, signal)
    const match = result.members.find(member => member.memberNumber === memberId || member.id === memberId)
    if (!match) throw new Error(`Could not find a member profile for ${memberId}.`)
    return memberService.getMember(match.id, signal)
  }
  return memberService.getMember(memberId, signal)
}

function getMemberDocumentReferences(member: MemberRecord, groupMemberId: string, memberName: string): GroupLoanMemberDocument[] {
  const references = [
    ...(member.photographReference ? [{ name: 'Photograph', fileReference: member.photographReference }] : []),
    ...(member.idProofReference ? [{ name: 'ID proof', fileReference: member.idProofReference }] : []),
    ...(member.kycDocumentReferences ?? []).map((fileReference, index) => ({
      name: `Additional KYC document ${index + 1}`,
      fileReference,
    })),
  ]
  const uniqueReferences = references.filter((reference, index) => (
    references.findIndex(candidate => candidate.fileReference === reference.fileReference) === index
  ))
  return uniqueReferences.map(reference => ({
    ...reference,
    memberId: groupMemberId,
    memberRecordId: member.id,
    memberName,
  }))
}

function convertTenureToMonths(value: number, type: TenureType) {
  if (type === 'Days') return value * 12 / 365
  if (type === 'Weeks') return value * 12 / 52
  return value
}

function getTenureUnit(type: TenureType) {
  return type.toLowerCase().slice(0, -1)
}

function formatTenure(value: number, type: TenureType) {
  const unit = getTenureUnit(type)
  return `${value} ${value === 1 ? unit : `${unit}s`}`
}

function getPenaltyPeriodLabel(frequency: RepaymentFrequency, customIntervalDays: number) {
  if (frequency === 'Custom') return customIntervalDays > 0 ? `${customIntervalDays}-day period` : 'custom collection period'
  return {
    Daily: 'day',
    Weekly: 'week',
    Fortnightly: 'fortnight',
    Monthly: 'month',
  }[frequency]
}

function getLocalDateInputValue() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function formatScheduleDate(value?: string) {
  if (!value) return '—'
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

type Props = {
  groups?: LoanGroup[]
  initialApplication?: GroupLoanApplication
  onCreateApplication: (
    draft: GroupLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ) => Promise<string>
}

export default function NewGroupLoanApplication({ groups = [], initialApplication, onCreateApplication }: Props) {
  const [step, setStep] = useState(0)
  const [groupId, setGroupId] = useState(initialApplication?.group.id ?? groups[0]?.id ?? '')
  const [selectedMemberIds, setSelectedMemberIds] = useState(
    initialApplication?.group.members.map(member => member.id) ?? groups[0]?.members.map(member => member.id) ?? [],
  )
  const [leaderId, setLeaderId] = useState(
    initialApplication?.group.leaderId ?? groups[0]?.leaderId ?? groups[0]?.members[0]?.id ?? '',
  )
  const [amount, setAmount] = useState(String(initialApplication?.requestedAmount ?? 0))
  const [purpose, setPurpose] = useState(initialApplication?.purpose ?? 'Small business')
  const [tenure, setTenure] = useState(String(initialApplication?.loan.tenure ?? initialApplication?.loan.tenureMonths ?? 0))
  const [tenureType, setTenureType] = useState<TenureType>(initialApplication?.loan.tenureType ?? 'Months')
  const [frequency, setFrequency] = useState<RepaymentFrequency>(initialApplication?.terms.frequency ?? 'Monthly')
  const [customIntervalDays, setCustomIntervalDays] = useState(String(initialApplication?.terms.customIntervalDays ?? 0))
  const [method, setMethod] = useState<InterestMethod>(initialApplication?.terms.interestMethod ?? 'Reducing Balance')
  const [rate, setRate] = useState(String(initialApplication?.terms.annualRate ?? 0))
  const [processingFee, setProcessingFee] = useState(String(initialApplication?.terms.processingFee ?? 0))
  const [processingFeeEdited, setProcessingFeeEdited] = useState(Boolean(initialApplication))
  const [insurance, setInsurance] = useState(String(initialApplication?.terms.insuranceCharge ?? 0))
  const [penaltyAmount, setPenaltyAmount] = useState(String(initialApplication?.terms.penaltyAmount ?? 0))
  const [gracePeriodDays, setGracePeriodDays] = useState(String(initialApplication?.terms.gracePeriodDays ?? 0))
  const [memberAmounts, setMemberAmounts] = useState<Record<string, string>>(() => Object.fromEntries(
    initialApplication?.terms.memberAllocations.map(allocation => [allocation.memberId, String(allocation.amount)]) ?? [],
  ))
  const [allocationMode, setAllocationMode] = useState<'split' | 'custom'>('custom')
  const [firstRepayment, setFirstRepayment] = useState(initialApplication?.terms.firstRepaymentDate ?? '2027-01-08')
  const [applicationDate, setApplicationDate] = useState(initialApplication?.applicationDate ?? getLocalDateInputValue())
  const [errors, setErrors] = useState<string[]>([])
  const [formValues, setFormValues] = useState<Record<string, string>>(() => ({
    ...(initialApplication ? {
      loan_product: initialApplication.loan.product,
      loan_officer: initialApplication.assignedEmployee,
      remarks: initialApplication.loan.remarks,
    } : {}),
  }))
  const [memberDocumentLoadState, setMemberDocumentLoadState] = useState<MemberDocumentLoadState | null>(null)
  const [memberDocumentLoadAttempt, setMemberDocumentLoadAttempt] = useState(0)
  const [draftApplicationId, setDraftApplicationId] = useState<string | undefined>(initialApplication?.id)
  const [submissionComplete, setSubmissionComplete] = useState(false)
  const [showAllMemberSchedules, setShowAllMemberSchedules] = useState<Record<string, boolean>>({})

  const group = groups.find(item => item.id === groupId) ?? (initialApplication ? undefined : groups[0])
  const selectedMembers = group?.members.filter(member => selectedMemberIds.includes(member.id)) ?? []
  const selectedMemberKey = selectedMembers.map(member => member.id).join('|')
  const memberDocumentLoadKey = `${selectedMemberKey}:${memberDocumentLoadAttempt}`
  const currentMemberDocumentLoad = memberDocumentLoadState?.key === memberDocumentLoadKey ? memberDocumentLoadState : null
  const memberDocuments = currentMemberDocumentLoad?.documents ?? []
  const memberDocumentsError = currentMemberDocumentLoad?.error ?? ''
  const memberDocumentsLoading = step === 3 && currentMemberDocumentLoad === null
  const groupLeader = selectedMembers.find(member => member.id === leaderId) ?? selectedMembers[0]
  const amountValue = Number(amount) || 0
  const tenureValue = Number(tenure) || 0
  const rateValue = Number(rate) || 0
  const processingFeeValue = Number(processingFee) || 0
  const insuranceValue = Number(insurance) || 0
  const penaltyAmountValue = Number(penaltyAmount) || 0
  const gracePeriodDaysValue = Number(gracePeriodDays) || 0
  const customIntervalDaysValue = Number(customIntervalDays) || 0
  const tenureMonths = convertTenureToMonths(tenureValue, tenureType)
  const result = calculateLoan(amountValue, rateValue, tenureMonths, frequency, method, processingFeeValue, insuranceValue, customIntervalDaysValue, firstRepayment)
  const allocatedMemberAmounts = selectedMembers.map(member => ({
    memberId: member.id,
    amount: Number(memberAmounts[member.id] ?? '0') || 0,
  }))
  const allocatedAmountTotal = allocatedMemberAmounts.reduce((total, allocation) => total + allocation.amount, 0)
  const memberRepaymentSchedules = selectedMembers.map(member => {
    const principal = Number(memberAmounts[member.id] ?? '0') || 0
    const chargeShare = amountValue > 0 ? principal / amountValue : 0
    return {
      member,
      principal,
      processingFee: processingFeeValue * chargeShare,
      insurance: insuranceValue * chargeShare,
      netDisbursement: Math.max(0, principal - (processingFeeValue + insuranceValue) * chargeShare),
      repayment: calculateLoan(
        principal,
        rateValue,
        tenureMonths,
        frequency,
        method,
        0,
        0,
        customIntervalDaysValue,
        firstRepayment,
      ),
    }
  })

  useEffect(() => {
    if (step !== 3 || !group) return
    const controller = new AbortController()
    let active = true
    const selectedIds = new Set(selectedMemberKey ? selectedMemberKey.split('|') : [])
    const membersToLoad = group.members.filter(member => selectedIds.has(member.id))
    async function loadDocuments() {
      const profiles = await Promise.all(membersToLoad.map(async groupMember => {
        try {
          return { groupMember, profile: await loadGroupMemberRecord(groupMember.id, controller.signal), error: '' }
        } catch (error) {
          return {
            groupMember,
            profile: null,
            error: error instanceof Error ? error.message : `Could not load ${groupMember.name}'s member profile.`,
          }
        }
      }))
      if (!active) return

      const profileErrors = profiles.filter(item => item.error).map(item => item.error)
      const references = profiles.flatMap(item => (
        item.profile ? getMemberDocumentReferences(item.profile, item.groupMember.id, item.groupMember.name) : []
      ))
      const previews = await Promise.all(references.map(async document => {
        try {
          return { ...document, url: await memberService.getMemberFileUrl(document.memberRecordId, document.fileReference, true) }
        } catch (error) {
          return {
            ...document,
            error: error instanceof Error ? error.message : `Could not load ${document.name.toLowerCase()}.`,
          }
        }
      }))
      if (!active) return

      setMemberDocumentLoadState({
        key: memberDocumentLoadKey,
        documents: previews,
        error: profileErrors.join(' '),
      })
    }

    void loadDocuments().catch(error => {
      if (!active || controller.signal.aborted) return
      setMemberDocumentLoadState({
        key: memberDocumentLoadKey,
        documents: [],
        error: error instanceof Error ? error.message : 'Could not load group member documents.',
      })
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [group, memberDocumentLoadKey, selectedMemberKey, step])

  if (!group) {
    return (
      <p className="group-loan-empty-state" role="alert">
        {initialApplication
          ? `The group for draft ${initialApplication.id} is no longer available.`
          : 'Create a group before starting a group loan application.'}
      </p>
    )
  }
  const selectedGroup = group

  function chooseGroup(nextGroupId: string) {
    const nextGroup = groups.find(item => item.id === nextGroupId)
    if (!nextGroup) return
    setGroupId(nextGroup.id)
    setSelectedMemberIds(nextGroup.members.map(member => member.id))
    setLeaderId(nextGroup.leaderId ?? nextGroup.members[0]?.id ?? '')
    setMemberAmounts({})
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
      if (selectedGroup.status !== 'Eligible') nextErrors.push('This group needs an eligibility review before an application can proceed.')
      if (selectedMembers.length < 2) nextErrors.push('Select at least two participating group members.')
      if (selectedMembers.some(member => member.kycStatus !== 'Verified')) nextErrors.push('All participating members must have verified KYC.')
    }
    if (step === 1 && amountValue < 1000) nextErrors.push('Group loan amount must be at least ₹1,000.')
    if (step === 1 && (!Number.isInteger(tenureValue) || tenureValue <= 0)) nextErrors.push('Loan tenure must be a whole number greater than zero.')
    if (step === 1 && (!Number.isFinite(rateValue) || rateValue < 0)) nextErrors.push('Interest rate must be zero or a positive amount.')
    if (step === 1 && (!Number.isFinite(processingFeeValue) || processingFeeValue < 0)) nextErrors.push('Processing fee must be zero or a positive amount.')
    if (step === 1 && frequency === 'Custom' && (!Number.isInteger(customIntervalDaysValue) || customIntervalDaysValue < 1)) {
      nextErrors.push('Custom repayment interval must be a whole number of at least one day.')
    }
    if (step === 2 && (!Number.isFinite(penaltyAmountValue) || penaltyAmountValue < 0)) nextErrors.push('Penalty amount must be zero or a positive amount.')
    if (step === 2 && (!Number.isInteger(gracePeriodDaysValue) || gracePeriodDaysValue < 0)) nextErrors.push('Grace period must be a whole number of zero or more days.')
    if (step === 2 && allocatedMemberAmounts.some(allocation => !Number.isFinite(allocation.amount) || allocation.amount < 0)) {
      nextErrors.push('Each member amount must be zero or a positive amount.')
    }
    if (step === 2 && Math.abs(allocatedAmountTotal - amountValue) > 0.01) {
      nextErrors.push('Member requested amounts must add up to the total group loan amount.')
    }

    setErrors(nextErrors)
    if (!nextErrors.length) setStep(current => Math.min(steps.length - 1, current + 1))
  }

  function goToStep(index: number) {
    if (index <= step) {
      setErrors([])
      setStep(index)
    }
  }

  function captureFormChange(event: ChangeEvent<HTMLFormElement>) {
    const target = event.target
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement) || !target.name) return
    setFormValues(current => ({ ...current, [target.name]: target.value }))
  }

  function formValue(name: string, fallback: string) {
    return formValues[name] ?? fallback
  }

  async function completeApplication(status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>) {
    if (submissionComplete) return
    if (memberDocumentsLoading) {
      setErrors(['Wait for the selected members’ documents to finish loading before saving this application.'])
      return
    }
    if (memberDocumentsError) {
      setErrors(['Could not load every selected member profile. Retry loading documents before saving this application.'])
      return
    }
    const submittedAmount = Number(formValue('requested_group_amount', amount))
    const submittedRate = Number(formValue('annual_interest_rate', rate))
    const submittedMethod = formValue('interest_method', method) as InterestMethod
    const submittedFrequency = formValue('repayment_frequency', frequency) as RepaymentFrequency
    const submittedTenure = Number(formValue('loan_tenure', tenure))
    const submittedTenureType = formValue('loan_tenure_type', tenureType) as TenureType
    const submittedTenureMonths = convertTenureToMonths(submittedTenure, submittedTenureType)
    const submittedFee = Number(formValue('processing_fee', processingFee))
    const submittedInsurance = Number(formValue('insurance_charge', insurance))
    const submittedPenaltyAmount = Number(formValue('penalty_amount', penaltyAmount))
    const submittedGracePeriodDays = Number(formValue('grace_period_days', gracePeriodDays))
    const submittedCustomIntervalDays = Number(formValue('custom_interval_days', customIntervalDays))
    const submittedResult = calculateLoan(
      submittedAmount,
      submittedRate,
      submittedTenureMonths,
      submittedFrequency,
      submittedMethod,
      submittedFee,
      submittedInsurance,
      submittedCustomIntervalDays,
      formValue('first_repayment_date', firstRepayment),
    )
    const submittedLeader = selectedMembers.find(member => member.id === formValue('group_leader', groupLeader?.id ?? '')) ?? groupLeader
    const draft: GroupLoanApplicationDraft = {
      loanType: 'Group',
      applicantName: selectedGroup.name,
      memberId: selectedGroup.id,
      mobileNumber: '',
      branch: selectedGroup.branch,
      requestedAmount: submittedAmount,
      purpose: formValue('loan_purpose', purpose),
      applicationDate: formValue('application_date', applicationDate),
      assignedEmployee: formValue('loan_officer', 'Priya Sen'),
      group: {
        id: selectedGroup.id,
        name: selectedGroup.name,
        leaderId: submittedLeader?.id,
        leaderName: submittedLeader?.name ?? 'Not selected',
        memberCount: selectedMembers.length,
        meetingDay: selectedGroup.meetingDay ?? 'Not scheduled',
        formedOn: selectedGroup.formedOn,
        members: selectedMembers.map(member => ({ ...member })),
      },
      loan: {
        product: formValue('loan_product', 'Group Development Loan'),
        tenure: submittedTenure,
        tenureType: submittedTenureType,
        tenureMonths: submittedTenureMonths,
        remarks: formValue('remarks', ''),
      },
      terms: {
        interestMethod: submittedMethod,
        annualRate: submittedRate,
        frequency: submittedFrequency,
        customIntervalDays: submittedFrequency === 'Custom' ? submittedCustomIntervalDays : undefined,
        processingFee: submittedFee,
        insuranceCharge: submittedInsurance,
        penaltyAmount: submittedPenaltyAmount,
        gracePeriodDays: submittedGracePeriodDays,
        memberAllocations: selectedMembers.map(member => ({
          memberId: member.id,
          amount: Number(memberAmounts[member.id] ?? '0') || 0,
        })),
        firstRepaymentDate: formValue('first_repayment_date', firstRepayment),
        estimatedInterest: submittedResult.totalInterest,
        estimatedTotalRepayment: submittedResult.totalRepayment,
        estimatedInstalment: submittedResult.instalment,
        perMemberPrincipal: selectedMembers.length ? submittedAmount / selectedMembers.length : 0,
        perMemberInstalment: selectedMembers.length ? submittedResult.instalment / selectedMembers.length : 0,
        numberOfInstalments: submittedResult.periods,
      },
      memberDocuments: memberDocuments.map(({ memberId, memberRecordId, memberName, name, fileReference }) => ({
        memberId,
        memberRecordId,
        memberName,
        name,
        fileReference,
      })),
      documents: [],
    }
    setErrors([])
    try {
      const applicationId = await onCreateApplication(draft, status, draftApplicationId)
      if (status === 'Draft') setDraftApplicationId(applicationId)
      else setSubmissionComplete(true)
      notifySuccess(status === 'Draft'
        ? `Draft ${applicationId} saved.`
        : `Group loan application ${applicationId} submitted for verification.`)
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Could not save the group loan application.'
      setErrors([message])
      notifyError(message)
    }
  }

  function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void completeApplication('Pending Verification')
  }

  return (
    <div className="group-loan-page group-loan-dashboard group-loan-application-page">
      <header className="group-dashboard-hero">
        <div>
          <span>GROUP LENDING</span>
          <h1>{initialApplication ? 'Edit group loan application' : 'New group loan application'}</h1>
          <p>{initialApplication
            ? `Update draft ${initialApplication.id}, then save it or submit it for verification.`
            : 'Select an eligible group, confirm participating members and set shared loan terms.'}</p>
        </div>
        <span className="group-dashboard-hero__scope">
          <HandCoins size={15} aria-hidden="true" /> Application workflow
        </span>
      </header>

      <form className="group-loan-wizard" onChange={captureFormChange} onSubmit={submitApplication}>
        <div className="group-loan-wizard__intro">
          <div className="group-loan-wizard__icon"><UsersRound size={20} /></div>
          <div><strong>Group application</strong><span>Application details are saved and submitted through the server.</span></div>
          <span className="group-loan-reference">{initialApplication?.id ?? 'NEW APPLICATION'}</span>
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
            <p>{step === 0 ? 'Choose the registered borrowing group and confirm who is participating.' : step === 1 ? 'Enter the requested amount, loan terms, repayment plan and application details.' : step === 2 ? 'Review additional charges and group repayment adjustments.' : 'Review the complete application before saving or submitting.'}</p>
          </div>

          {errors.length > 0 && (
            <div className="group-loan-alert" role="alert">
              <CircleAlert size={17} />
              <div>{errors.map(error => <span key={error}>{error}</span>)}</div>
            </div>
          )}

          {step === 0 && (
            <div className="group-loan-step-content">
              <div className="group-loan-group-picker">
                <label>Registered group
                  <select name="group_id" value={groupId} onChange={event => chooseGroup(event.target.value)}>
                    {groups.map(item => <option key={item.id} value={item.id}>{item.name} · {item.id}</option>)}
                  </select>
                </label>
                <span className={`group-loan-eligibility${selectedGroup.status === 'Eligible' ? ' is-eligible' : ' needs-review'}`}>
                  {selectedGroup.status === 'Eligible' ? <Check size={14} /> : <CircleAlert size={14} />}{selectedGroup.status}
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
                  <div><small>GROUP ID · {selectedGroup.id}</small><h3>{selectedGroup.name}</h3><span>{selectedGroup.branch} <i /> {selectedGroup.meetingDay ? `Weekly meeting: ${selectedGroup.meetingDay}` : 'Meeting schedule not set'}</span></div>
                </div>
                <div className="group-loan-profile__stats">
                  <div><span>Members</span><strong>{selectedGroup.members.length}</strong></div>
                  <div><span>Formed</span><strong>{new Date(`${selectedGroup.formedOn}T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</strong></div>
                  <div><span>Selected</span><strong>{selectedMembers.length}</strong></div>
                </div>
              </div>

              <div className="group-loan-members">
                <div className="group-loan-members__head"><div><h3>Participating members</h3><span>Select at least two KYC-verified members.</span></div><b>{selectedMembers.length} selected</b></div>
                <div className="group-loan-members__table-wrap">
                  <table>
                    <thead><tr><th>Include</th><th>Member</th><th>Member ID</th><th>Joined group</th><th>KYC</th></tr></thead>
                    <tbody>{selectedGroup.members.map(member => (
                      <tr key={member.id}>
                        <td><input aria-label={`Include ${member.name}`} type="checkbox" checked={selectedMemberIds.includes(member.id)} onChange={() => toggleMember(member.id)} /></td>
                        <td><strong>{member.name}</strong></td>
                        <td>{member.id}</td>
                        <td>{member.memberSince}</td>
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
              <label>Loan product<input name="loan_product" type="text" value={formValue('loan_product', 'Group Development Loan')} onChange={event => setFormValues(current => ({ ...current, loan_product: event.target.value }))} placeholder="Enter a loan product" /></label>
              <label>Loan purpose<select name="loan_purpose" value={purpose} onChange={event => setPurpose(event.target.value)}><option>Small business</option><option>Agriculture</option><option>Livestock</option><option>Household needs</option><option>Emergency</option><option>Other</option></select></label>
              <label>Requested group amount (₹)<input name="requested_group_amount" type="number" min="0" value={amount} onChange={event => {
                setAmount(event.target.value)
                if (!processingFeeEdited) setProcessingFee(String(Math.round((Number(event.target.value) || 0) * 0.02)))
              }} /></label>
              <label>Interest method<select name="interest_method" value={method} onChange={event => setMethod(event.target.value as InterestMethod)}><option>Flat</option><option>Reducing Balance</option></select></label>
              <label>Interest rate (%)<input name="annual_interest_rate" type="number" min="0" step="0.1" value={rate} onChange={event => setRate(event.target.value)} /></label>
              <label>Tenure type<select name="loan_tenure_type" value={tenureType} onChange={event => {
                setTenureType(event.target.value as TenureType)
              }}><option>Days</option><option>Weeks</option><option>Months</option></select></label>
              <label>Loan tenure
                <div className="group-loan-tenure-control">
                  <input aria-label={`Loan tenure in ${tenureType.toLowerCase()}`} name="loan_tenure" type="number" min="0" step="1" value={tenure} onChange={event => setTenure(event.target.value)} />
                  <span>{getTenureUnit(tenureType)}s</span>
                </div>
              </label>
              <label>Repayment frequency<select name="repayment_frequency" value={frequency} onChange={event => setFrequency(event.target.value as RepaymentFrequency)}><option>Daily</option><option>Weekly</option><option>Monthly</option><option>Custom</option></select></label>
              {frequency === 'Custom' && <label>Custom repayment interval (days)<input name="custom_interval_days" type="number" min="0" step="1" value={customIntervalDays} onChange={event => setCustomIntervalDays(event.target.value)} /></label>}
              <label>First repayment date<input name="first_repayment_date" type="date" value={firstRepayment} onChange={event => setFirstRepayment(event.target.value)} /></label>
              <label>Loan officer<select name="loan_officer"><option>Priya Sen</option><option>Amit Paul</option><option>Debjani Roy</option></select></label>
              <label>Application date<input name="application_date" type="date" value={applicationDate} onChange={event => setApplicationDate(event.target.value)} /></label>
              <label>Processing fee (₹)<input name="processing_fee" type="number" min="0" value={processingFee} onChange={event => {
                setProcessingFee(event.target.value)
                setProcessingFeeEdited(true)
              }} /><small className="group-loan-field-hint">Auto-calculated at 2% of the requested amount; editable.</small></label>
              <label className="group-loan-fields__wide">Additional remarks<textarea name="remarks" placeholder="Add any relevant group loan notes..." /></label>
            </div>
          )}

          {step === 2 && (
            <div className="group-loan-pricing">
              <section className="group-loan-pricing__panel">
                <header className="group-loan-pricing__heading">
                  <span><Wallet size={20} /></span>
                  <div><h3>Charges &amp; penalty</h3><p>Set any additional charges and late-payment terms for this group loan.</p></div>
                </header>
                <div className="group-loan-pricing__fields">
                  <label><span><ShieldCheck size={15} />Group insurance charge (₹)</span><input name="insurance_charge" type="number" min="0" value={insurance} onChange={event => setInsurance(event.target.value)} /></label>
                  <label><span><HandCoins size={15} />Penalty per overdue period (₹)</span><input name="penalty_amount" type="number" min="0" step="0.01" value={penaltyAmount} onChange={event => setPenaltyAmount(event.target.value)} /><small className="group-loan-field-hint">Charged per overdue {getPenaltyPeriodLabel(frequency, customIntervalDaysValue)}, after the grace period.</small></label>
                  <label><span><CalendarDays size={15} />Grace period (days)</span><input name="grace_period_days" type="number" min="0" step="1" value={gracePeriodDays} onChange={event => setGracePeriodDays(event.target.value)} /></label>
                </div>
              </section>
              <section className="group-loan-allocation">
                <header className="group-loan-allocation__header">
                  <div className="group-loan-allocation__title">
                    <span><UsersRound size={19} /></span>
                    <div><h3>Amount per member</h3><p>Assign the group loan amount across the selected members.</p></div>
                  </div>
                  <div className="group-loan-allocation__actions">
                    <button type="button" className={allocationMode === 'split' ? 'active' : ''} onClick={() => {
                      const totalCents = Math.round(amountValue * 100)
                      const baseShare = selectedMembers.length ? Math.floor(totalCents / selectedMembers.length) : 0
                      const remainder = selectedMembers.length ? totalCents % selectedMembers.length : 0
                      setMemberAmounts(Object.fromEntries(selectedMembers.map((member, index) => [
                        member.id,
                        ((baseShare + (index < remainder ? 1 : 0)) / 100).toFixed(2),
                      ])))
                      setAllocationMode('split')
                    }}><Split size={15} />Split amount</button>
                    <button type="button" className={allocationMode === 'custom' ? 'active' : ''} aria-pressed={allocationMode === 'custom'} onClick={() => setAllocationMode('custom')}><Pencil size={14} />Custom</button>
                  </div>
                </header>
                <div className="group-loan-allocation__table-wrap">
                  <table className="group-loan-allocation__table">
                    <thead><tr><th>Member</th><th>KYC</th><th>Active loan?</th><th>Requested amount</th></tr></thead>
                    <tbody>{selectedMembers.map(member => (
                      <tr key={member.id}>
                        <td><strong>{member.name}</strong></td>
                        <td><span className={`group-loan-kyc${member.kycStatus === 'Verified' ? ' verified' : ' pending'}`}>{member.kycStatus}</span></td>
                        <td>Not tracked</td>
                        <td><input aria-label={`Requested amount for ${member.name}`} name={`member_amount_${member.id}`} type="number" min="0" step="0.01" value={memberAmounts[member.id] ?? '0'} readOnly={allocationMode === 'split'} onChange={event => setMemberAmounts(current => ({ ...current, [member.id]: event.target.value }))} /></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
                <div className={`group-loan-allocation__total${Math.abs(allocatedAmountTotal - amountValue) > 0.01 ? ' has-error' : ''}`}>
                  <span><HandCoins size={16} />Total group loan</span>
                  <strong>{formatLoanCurrency(amountValue)}</strong>
                  {Math.abs(allocatedAmountTotal - amountValue) > 0.01 && <small>Currently allocated {formatLoanCurrency(allocatedAmountTotal)}. Member amounts must match the group total.</small>}
                </div>
              </section>
            </div>
          )}

          {step === 3 && (
            <div className="group-loan-review">
              <section className="group-loan-review__identity">
                <span className="group-loan-profile__avatar"><UsersRound size={21} /></span>
                <div><small>{selectedGroup.id} · {selectedGroup.branch}</small><h3>{selectedGroup.name}</h3><span>{selectedMembers.length} participating members · {selectedGroup.meetingDay ? `meets ${selectedGroup.meetingDay}` : 'meeting schedule not set'}</span></div>
                <button type="button" onClick={() => goToStep(0)}>Edit group</button>
              </section>
              <div className="group-loan-review__grid">
                <article><span>Total requested</span><strong>{formatLoanCurrency(amountValue)}</strong></article>
                <article><span>Estimated interest</span><strong>{formatLoanCurrency(result.totalInterest)}</strong></article>
                <article><span>Net disbursement</span><strong>{formatLoanCurrency(result.netDisbursement)}</strong></article>
                <article><span>Group instalment · {frequency === 'Custom' ? `${customIntervalDays} days` : frequency}</span><strong>{formatLoanCurrency(result.instalment)}</strong></article>
              </div>
              <section className="group-loan-review__terms">
                <h3>Loan terms</h3>
                <div><span>Product</span><strong>{formValue('loan_product', 'Group Development Loan')}</strong></div>
                <div><span>Purpose</span><strong>{purpose}</strong></div>
                <div><span>Tenure</span><strong>{formatTenure(tenureValue, tenureType)}</strong></div>
                <div><span>Interest</span><strong>{method} · {rateValue}% p.a.</strong></div>
                <div><span>Repayment frequency</span><strong>{frequency === 'Custom' ? `Every ${customIntervalDays} days` : frequency}</strong></div>
                <div><span>First repayment</span><strong>{firstRepayment}</strong></div>
              </section>
              <section className="group-loan-review__members">
                <h3>Member-wise amounts after charges <span>Allocated by requested amount</span></h3>
                <div className="group-loan-review__amounts-wrap">
                  <table className="group-loan-review__amounts">
                    <thead><tr><th>Member</th><th>Loan amount</th><th>Processing fee</th><th>Insurance</th><th>Net in hand</th><th>{frequency === 'Custom' ? `Due every ${customIntervalDays} days` : `${frequency} due`}</th></tr></thead>
                    <tbody>{memberRepaymentSchedules.map(({ member, principal, processingFee: memberFee, insurance: memberInsurance, netDisbursement, repayment }) => (
                      <tr key={member.id}>
                        <td><strong>{member.name}</strong><small>{member.id}</small></td>
                        <td>{formatLoanCurrency(principal)}</td>
                        <td>{formatLoanCurrency(memberFee)}</td>
                        <td>{formatLoanCurrency(memberInsurance)}</td>
                        <td><strong>{formatLoanCurrency(netDisbursement)}</strong></td>
                        <td><strong>{formatLoanCurrency(repayment.instalment)}</strong></td>
                      </tr>
                    ))}</tbody>
                    <tfoot>
                      <tr>
                        <th>Group total</th>
                        <td>{formatLoanCurrency(memberRepaymentSchedules.reduce((total, item) => total + item.principal, 0))}</td>
                        <td>{formatLoanCurrency(memberRepaymentSchedules.reduce((total, item) => total + item.processingFee, 0))}</td>
                        <td>{formatLoanCurrency(memberRepaymentSchedules.reduce((total, item) => total + item.insurance, 0))}</td>
                        <td>{formatLoanCurrency(memberRepaymentSchedules.reduce((total, item) => total + item.netDisbursement, 0))}</td>
                        <td>{formatLoanCurrency(memberRepaymentSchedules.reduce((total, item) => total + item.repayment.instalment, 0))}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>
              <section className="group-loan-review__schedules">
                <header>
                  <div><h3>Individual repayment schedules</h3><p>Each schedule is calculated from that member’s allocated amount using the group loan terms.</p></div>
                  <span>{selectedMembers.length} member schedules</span>
                </header>
                {memberRepaymentSchedules.map(({ member, principal, repayment }, index) => {
                  const showAll = showAllMemberSchedules[member.id] ?? false
                  const visibleSchedule = showAll ? repayment.schedule : repayment.schedule.slice(0, 6)
                  const scheduleInterest = repayment.schedule.reduce((total, period) => total + period.interest, 0)
                  return (
                    <details className="group-loan-review__member-schedule" key={member.id} open={index === 0}>
                      <summary>
                        <span><strong>{member.name}</strong><small>{member.id} · Principal {formatLoanCurrency(principal)}</small></span>
                        <span className="group-loan-review__schedule-summary"><strong>{formatLoanCurrency(repayment.instalment)}</strong><small>{frequency === 'Custom' ? `every ${customIntervalDays} days` : `per ${frequency.toLowerCase()}`}</small></span>
                      </summary>
                      <div className="group-loan-review__schedule-table-wrap">
                        <table className="group-loan-review__schedule-table">
                          <thead><tr><th>#</th><th>Due date</th><th>Principal</th><th>Interest</th><th>Installment</th><th>Balance</th></tr></thead>
                          <tbody>{visibleSchedule.map(period => (
                            <tr key={period.number}>
                              <td>{period.number}</td>
                              <td>{formatScheduleDate(period.date)}</td>
                              <td>{formatLoanCurrencyDetailed(period.principal)}</td>
                              <td>{formatLoanCurrencyDetailed(period.interest)}</td>
                              <td><strong>{formatLoanCurrencyDetailed(period.instalment)}</strong></td>
                              <td>{formatLoanCurrencyDetailed(period.balance)}</td>
                            </tr>
                          ))}</tbody>
                          <tfoot><tr><th colSpan={2}>Total ({repayment.periods} installments)</th><td>{formatLoanCurrencyDetailed(principal)}</td><td>{formatLoanCurrencyDetailed(scheduleInterest)}</td><td>{formatLoanCurrencyDetailed(repayment.totalRepayment)}</td><td>—</td></tr></tfoot>
                        </table>
                      </div>
                      {repayment.schedule.length > 6 && (
                        <button
                          className="group-loan-review__schedule-toggle"
                          type="button"
                          onClick={() => setShowAllMemberSchedules(current => ({ ...current, [member.id]: !showAll }))}
                        >
                          {showAll ? 'Show first 6 installments' : `Show all ${repayment.periods} installments`}
                        </button>
                      )}
                    </details>
                  )
                })}
              </section>
              <section className="group-loan-member-documents">
                <header>
                  <span className="group-loan-member-documents__icon"><FileText size={19} /></span>
                  <div><h3>Member documents</h3><p>Automatically linked from the selected members’ profiles.</p></div>
                  <b>{memberDocuments.length} {memberDocuments.length === 1 ? 'document' : 'documents'}</b>
                </header>
                {memberDocumentsLoading && <p className="group-loan-member-documents__status" role="status">Loading member profiles and documents…</p>}
                {memberDocumentsError && (
                  <div className="group-loan-member-documents__error" role="alert">
                    <CircleAlert size={16} /><span>{memberDocumentsError}</span>
                    <button type="button" onClick={() => setMemberDocumentLoadAttempt(attempt => attempt + 1)}>Retry</button>
                  </div>
                )}
                {!memberDocumentsLoading && !memberDocumentsError && memberDocuments.length === 0 && (
                  <p className="group-loan-member-documents__status">No uploaded documents were found in the selected member profiles.</p>
                )}
                {memberDocuments.length > 0 && (
                  <div className="group-loan-member-documents__list">
                    {memberDocuments.map((document, index) => (
                      <article key={`${document.memberId}-${document.fileReference}-${index}`}>
                        <span className="group-loan-member-documents__file-icon"><FileText size={17} /></span>
                        <div><strong>{document.name}</strong><small>{document.memberName} · {document.memberId}</small></div>
                        {document.url
                          ? <a href={document.url} target="_blank" rel="noreferrer">View file</a>
                          : <span className="group-loan-member-documents__unavailable">{document.error ?? 'Attached from member profile'}</span>}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          <footer className="group-loan-footer">
            <button type="button" className="loan-secondary" disabled={step === 0} onClick={() => { setErrors([]); setStep(current => Math.max(0, current - 1)) }}><ArrowLeft size={15} /> Previous</button>
            {step < steps.length - 1 ? (
              <button type="button" className="loan-primary" onClick={continueToNextStep}>Continue <ArrowRight size={15} /></button>
            ) : (
              <div><button type="button" className="loan-secondary" onClick={() => void completeApplication('Draft')}>{initialApplication ? 'Update draft' : 'Save as draft'}</button><button type="submit" className="loan-primary" disabled={submissionComplete}>{initialApplication ? 'Submit for verification' : 'Submit application'} <ArrowRight size={15} /></button></div>
            )}
          </footer>
        </div>
      </form>
    </div>
  )
}
