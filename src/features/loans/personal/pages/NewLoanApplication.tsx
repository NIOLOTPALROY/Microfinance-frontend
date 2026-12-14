import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, FileText } from 'lucide-react'
import memberService, { type MemberSearchResult } from '../../../members/services/memberService'
import type { MemberRecord } from '../../../members/types'
import personalLoanApplicationService, { type LoanOfficer } from '../../applications/services/personalLoanApplicationService'
import { LoanPageHeader } from '../components/LoanPageHeader'
import { calculateLoan, type InterestMethod, type RepaymentFrequency } from '../utils/loanCalculations'
import { formatLoanCurrency } from '../utils/loanFormatting'
import type { LoanApplicationStatus, LoanDocument, PersonalLoanApplication, PersonalLoanApplicationDraft } from '../../applications/types'

const steps = ['Member', 'Loan details', 'Interest', 'Repayment', 'Guarantor', 'Documents', 'Summary']
const stepDescriptions = [
  'Select the registered member and confirm their profile.',
  'Choose the loan product, amount and collection schedule.',
  'Configure interest, fees and penalty conditions.',
  'Set the repayment schedule and instalment rounding.',
  'Capture guarantor information and verification status.',
  'Review the selected member documents and any optional guarantor file metadata.',
  'Review all details before submitting the application.',
]

type Props = {
  initialApplication?: PersonalLoanApplication
  onCreateApplication: (
    draft: PersonalLoanApplicationDraft,
    status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>,
    existingId?: string,
  ) => Promise<string>
}

type MemberDocumentEntry = {
  label: string
  key: string
  previewType: 'image' | 'pdf' | 'file'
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

function getTodayDate() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getNextRepaymentDate(applicationDate: string, frequency: RepaymentFrequency, customIntervalDays: number) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(applicationDate)
  if (!match) return ''

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return ''

  if (frequency === 'Monthly') {
    const targetMonth = month
    const targetYear = year + Math.floor(targetMonth / 12)
    const normalizedMonth = targetMonth % 12
    const lastDay = new Date(targetYear, normalizedMonth + 1, 0).getDate()
    date.setFullYear(targetYear, normalizedMonth, Math.min(day, lastDay))
  } else {
    const intervalDays = frequency === 'Daily' ? 1
      : frequency === 'Weekly' ? 7
        : frequency === 'Fortnightly' ? 14
          : customIntervalDays
    if (!Number.isInteger(intervalDays) || intervalDays < 1) return ''
    date.setDate(date.getDate() + intervalDays)
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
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

function getInitialFormValues(application?: PersonalLoanApplication): Record<string, string> {
  if (!application) return {}
  return {
    member_name: application.applicantName,
    mobile_number: application.mobileNumber,
    branch: application.branch,
    registration_date: application.member.registrationDate,
    kyc_status: application.member.kycStatus,
    member_address: application.member.address,
    loan_product: application.loan.product,
    loan_purpose: application.purpose,
    loan_officer: application.assignedEmployee,
    remarks: application.loan.remarks,
    processing_fee: String(application.interest.processingFee),
    insurance_charge: String(application.interest.insuranceCharge),
    other_charges: String(application.interest.otherCharges),
    instalment_rounding_method: application.repayment.roundingMethod,
    non_working_day_adjustment: application.repayment.nonWorkingDayAdjustment,
    guarantor_name: application.guarantor.name,
    relationship: application.guarantor.relationship,
    guarantor_mobile_number: application.guarantor.mobileNumber,
    address: application.guarantor.address,
    identity_verification_status: application.guarantor.identityVerificationStatus,
  }
}

export default function NewLoanApplication({ initialApplication, onCreateApplication }: Props) {
  const [step, setStep] = useState(0)
  const [memberSearchState, setMemberSearchState] = useState<{
    query: string
    page: number
    members: MemberSearchResult[]
    total: number
    error: string
  } | null>(null)
  const [memberSearchLoading, setMemberSearchLoading] = useState(true)
  const [memberSearch, setMemberSearch] = useState(
    initialApplication ? `${initialApplication.memberId} — ${initialApplication.applicantName}` : '',
  )
  const [memberListPage, setMemberListPage] = useState(1)
  const [selectedMemberId, setSelectedMemberId] = useState(initialApplication?.memberRecordId ?? '')
  const [selectedMember, setSelectedMember] = useState<MemberRecord | null>(null)
  const [selectedMemberLoading, setSelectedMemberLoading] = useState(false)
  const [selectedMemberError, setSelectedMemberError] = useState('')
  const [selectedMemberLoadAttempt, setSelectedMemberLoadAttempt] = useState(0)
  const [loanOfficers, setLoanOfficers] = useState<LoanOfficer[]>([])
  const [loanOfficersError, setLoanOfficersError] = useState('')
  const [memberPhoto, setMemberPhoto] = useState<{ memberId: string; url: string } | null>(null)
  const [memberPhotoError, setMemberPhotoError] = useState<{ memberId: string; message: string } | null>(null)
  const [amountInput, setAmountInput] = useState(String(initialApplication?.requestedAmount ?? 0))
  const [durationInput, setDurationInput] = useState(String(initialApplication?.loan.duration ?? 0))
  const [rateInput, setRateInput] = useState(String(initialApplication?.interest.annualRate ?? 0))
  const [applicationDate, setApplicationDate] = useState(initialApplication?.applicationDate ?? getTodayDate())
  const [penaltyAmountInput, setPenaltyAmountInput] = useState(String(initialApplication?.interest.penaltyAmount ?? 0))
  const [gracePeriodDaysInput, setGracePeriodDaysInput] = useState(
    initialApplication?.repayment.gracePeriod.match(/\d+/)?.[0] ?? '0',
  )
  const [method, setMethod] = useState<InterestMethod>(initialApplication?.interest.method ?? 'Flat')
  const [frequency, setFrequency] = useState<RepaymentFrequency>(initialApplication?.repayment.frequency ?? 'Daily')
  const [customIntervalDaysInput, setCustomIntervalDaysInput] = useState(
    String(initialApplication?.repayment.customIntervalDays ?? 1),
  )
  const [errors, setErrors] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [formValues, setFormValues] = useState<Record<string, string>>(() => getInitialFormValues(initialApplication))
  const [documents, setDocuments] = useState<LoanDocument[]>(initialApplication?.documents ?? [])
  const [memberDocumentState, setMemberDocumentState] = useState<{
    memberId: string
    documentSetKey: string
    urls: Record<string, { url?: string; error?: string }>
  } | null>(null)
  const [draftApplicationId, setDraftApplicationId] = useState<string | undefined>(initialApplication?.id)
  const [submissionComplete, setSubmissionComplete] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const member = selectedMember?.id === selectedMemberId ? selectedMember : null
  const memberSearchQuery = memberSearch.trim()
  const hasCurrentMemberSearch = !selectedMemberId
    && memberSearchState?.query === memberSearchQuery
    && memberSearchState.page === memberListPage
  const members = hasCurrentMemberSearch ? memberSearchState.members : []
  const membersTotal = hasCurrentMemberSearch ? memberSearchState.total : 0
  const membersError = hasCurrentMemberSearch ? memberSearchState.error : ''
  const membersLoading = !selectedMemberId
    && (memberSearchQuery.length === 0 || memberSearchQuery.length >= 2)
    && (memberSearchLoading || !hasCurrentMemberSearch)
  const memberName = member ? `${member.firstName} ${member.lastName}`.trim() : ''
  const memberAddress = member
    ? [member.presentAddress, member.villageTown, member.district, member.state, member.pinCode].filter(Boolean).join(', ')
    : ''
  const memberDocuments = useMemo<MemberDocumentEntry[]>(() => {
    if (!member) return []
    const entries: Array<Omit<MemberDocumentEntry, 'previewType'>> = [
      ...(member.photographReference ? [{ label: 'Member Photograph', key: member.photographReference }] : []),
      ...(member.signatureReference ? [{ label: 'Signature', key: member.signatureReference }] : []),
      ...(member.addressProofFileReference ? [{ label: 'Address Proof', key: member.addressProofFileReference }] : []),
      ...(member.idProofReference ? [{ label: 'ID Proof', key: member.idProofReference }] : []),
      ...(member.bankDocumentReference ? [{ label: 'Bank Document', key: member.bankDocumentReference }] : []),
      ...(member.kycDocumentReferences ?? []).map((key, index) => ({ label: `Additional KYC Document ${index + 1}`, key })),
    ]
    return entries
      .filter((entry, index) => entries.findIndex(candidate => candidate.key === entry.key) === index)
      .map(entry => ({
        ...entry,
        previewType: /\.pdf$/i.test(entry.key)
          ? 'pdf'
          : /\.(jpe?g|png|webp)$/i.test(entry.key)
            ? 'image'
            : 'file',
      }))
  }, [member])
  const memberDocumentSetKey = memberDocuments.map(document => document.key).join('|')
  const memberDocumentUrls = memberDocumentState && memberDocumentState.memberId === member?.id && memberDocumentState.documentSetKey === memberDocumentSetKey
    ? memberDocumentState.urls
    : {}
  const memberDocumentsLoading = memberDocuments.length > 0 && Object.keys(memberDocumentUrls).length === 0
  const memberPhotoUrl = member && memberPhoto?.memberId === member.id && memberPhotoError?.memberId !== member.id
    ? memberPhoto.url
    : ''
  const selectedMemberPhotoError = member && memberPhotoError?.memberId === member.id ? memberPhotoError.message : ''
  const memberListPageSize = 12
  const memberListTotalPages = Math.max(1, Math.ceil(membersTotal / memberListPageSize))
  const amount = Number(amountInput)
  const duration = Number(durationInput)
  const rate = Number(rateInput)
  const penaltyAmount = Number(penaltyAmountInput)
  const gracePeriodDays = Number(gracePeriodDaysInput)
  const customIntervalDays = Number(customIntervalDaysInput)
  const processingFee = Number(formValues.processing_fee ?? '0')
  const insuranceCharge = Number(formValues.insurance_charge ?? '0')
  const otherCharges = Number(formValues.other_charges ?? '0')
  const firstRepaymentDate = getNextRepaymentDate(applicationDate, frequency, customIntervalDays)
  const roundingMethod = formValues.instalment_rounding_method ?? 'Nearest rupee'
  const nonWorkingDayAdjustment = formValues.non_working_day_adjustment ?? 'No adjustment'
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

  useEffect(() => {
    const controller = new AbortController()
    const query = memberSearchQuery
    if (selectedMemberId || (query.length > 0 && query.length < 2)) {
      return () => controller.abort()
    }

    const timeout = window.setTimeout(() => {
      setMemberSearchLoading(true)
      memberService.searchMembers(memberListPage, memberListPageSize, query, controller.signal)
        .then(result => {
          if (controller.signal.aborted) return
          setMemberSearchState({
            query,
            page: memberListPage,
            members: result.members,
            total: result.total,
            error: '',
          })
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setMemberSearchState({
              query,
              page: memberListPage,
              members: [],
              total: 0,
              error: error instanceof Error ? error.message : 'Could not search members.',
            })
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setMemberSearchLoading(false)
        })
    }, query ? 300 : 0)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [memberListPage, memberSearchQuery, selectedMemberId])

  useEffect(() => {
    if (!selectedMemberId) return

    const controller = new AbortController()
    memberService.getMember(selectedMemberId, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setSelectedMember(result)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setSelectedMemberError(error instanceof Error ? error.message : 'Could not load the selected member.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setSelectedMemberLoading(false)
      })

    return () => controller.abort()
  }, [selectedMemberId, selectedMemberLoadAttempt])

  useEffect(() => {
    const controller = new AbortController()
    personalLoanApplicationService.listLoanOfficers(controller.signal)
      .then(setLoanOfficers)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoanOfficersError(error instanceof Error ? error.message : 'Could not load active employees.')
        }
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!member?.photographReference) return

    let active = true
    memberService.getMemberFileUrl(member.id, member.photographReference)
      .then(url => {
        if (active) {
          setMemberPhoto({ memberId: member.id, url })
          setMemberPhotoError(current => current?.memberId === member.id ? null : current)
        }
      })
      .catch(error => {
        if (active) {
          setMemberPhotoError({
            memberId: member.id,
            message: error instanceof Error ? error.message : 'Could not load the member photo.',
          })
        }
      })

    return () => {
      active = false
    }
  }, [member?.id, member?.photographReference])

  useEffect(() => {
    let active = true
    if (step !== 5 || !member || memberDocuments.length === 0) return () => { active = false }

    void Promise.all(memberDocuments.map(async document => {
      try {
        return [document.key, { url: await memberService.getMemberFileUrl(member.id, document.key, true) }] as const
      } catch (error) {
        return [document.key, {
          error: error instanceof Error ? error.message : `Could not load ${document.label.toLowerCase()}.`,
        }] as const
      }
    })).then(results => {
      if (!active) return
      setMemberDocumentState({
        memberId: member.id,
        documentSetKey: memberDocuments.map(document => document.key).join('|'),
        urls: Object.fromEntries(results),
      })
    })

    return () => {
      active = false
    }
  }, [member, memberDocuments, step])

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

  function markMemberDocumentPreviewUnavailable(key: string) {
    if (!member) return
    setMemberDocumentState(current => {
      if (
        !current
        || current.memberId !== member.id
        || current.documentSetKey !== memberDocumentSetKey
      ) return current
      return {
        ...current,
        urls: {
          ...current.urls,
          [key]: {
            ...current.urls[key],
            error: 'Could not preview this file. Open it separately to check access.',
          },
        },
      }
    })
  }

  function formValue(name: string, fallback: string) {
    return formValues[name] ?? fallback
  }

  function selectMember(selectedMember: MemberSearchResult) {
    setSelectedMemberId(selectedMember.id)
    setSelectedMember(null)
    setSelectedMemberError('')
    setSelectedMemberLoading(true)
    setMemberDocumentState(null)
    setMemberSearch(`${selectedMember.memberNumber} — ${selectedMember.firstName} ${selectedMember.lastName} · ${selectedMember.mobileNumber}`)
    setFormValues(current => {
      const next = { ...current }
      for (const name of ['member_name', 'mobile_number', 'branch', 'registration_date', 'kyc_status', 'member_address']) {
        delete next[name]
      }
      return next
    })
  }

  async function saveApplication(status: Extract<LoanApplicationStatus, 'Draft' | 'Pending Verification'>) {
    if (submissionComplete || isSaving) return
    if (!member) {
      setErrors(['Search for and select a member before saving this application.'])
      setStep(0)
      return
    }
    setIsSaving(true)
    setErrors([])
    setMessage('')
    const submittedAmount = amount
    const submittedRate = rate
    const submittedMethod = method
    const submittedFrequency = frequency
    const submittedDuration = duration
    const submittedPenaltyAmount = penaltyAmount
    const submittedCustomIntervalDays = customIntervalDays
    const submittedNumberOfInstalments = getInstallmentCount(submittedDuration, submittedFrequency, submittedCustomIntervalDays)
    const submittedFees = Number(formValue('processing_fee', '0'))
    const submittedInsurance = Number(formValue('insurance_charge', '0'))
    const submittedOtherCharges = Number(formValue('other_charges', '0'))
    const submittedFirstRepaymentDate = firstRepaymentDate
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
      memberRecordId: member.id,
      applicantName: formValue('member_name', memberName),
      memberId: member.memberNumber,
      mobileNumber: formValue('mobile_number', member?.mobileNumber ?? ''),
      branch: formValue('branch', member?.branchName ?? ''),
      requestedAmount: submittedAmount,
      purpose: formValue('loan_purpose', ''),
      applicationDate,
      assignedEmployee: formValue('loan_officer', 'Admin') || 'Admin',
      member: {
        registrationDate: formValue('registration_date', member.registrationDate),
        kycStatus: formValue('kyc_status', member.status),
        address: formValue('member_address', memberAddress),
      },
      loan: {
        product: formValue('loan_product', 'Micro Personal Loan'),
        duration: submittedDuration,
        durationUnit: getDurationUnit(submittedFrequency),
        remarks: formValue('remarks', ''),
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
        name: formValue('guarantor_name', ''),
        relationship: formValue('relationship', ''),
        mobileNumber: formValue('guarantor_mobile_number', ''),
        address: formValue('address', ''),
        identityVerificationStatus: formValue('identity_verification_status', 'Pending'),
      },
      documents,
    }
    try {
      const applicationId = await onCreateApplication(application, status, draftApplicationId)
      if (status === 'Draft') setDraftApplicationId(applicationId)
      else setSubmissionComplete(true)
      setMessage(status === 'Draft'
        ? `Draft ${applicationId} saved on the server.`
        : `Application ${applicationId} saved and submitted for verification.`)
    } catch (error) {
      setErrors([error instanceof Error ? error.message : 'Could not save the personal loan application.'])
    } finally {
      setIsSaving(false)
    }
  }

  function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void saveApplication('Pending Verification')
  }

  function goToStep(nextStep: number) {
    if (nextStep === 5 && step !== 5) setMemberDocumentState(null)
    setStep(nextStep)
  }

  function next() {
    const nextErrors: string[] = []
    if (step === 0 && !member) nextErrors.push('Search for and select a member before continuing.')
    if (step === 1 && (!Number.isFinite(amount) || amount < 1000 || amount > 999999999999.99)) nextErrors.push('Loan amount must be between ₹1,000 and ₹999,999,999,999.99.')
    if (step === 1 && !formValue('loan_purpose', '').trim()) nextErrors.push('Enter the purpose of the loan.')
    if (step === 1 && (!Number.isInteger(duration) || duration < 1)) nextErrors.push(`Loan duration must be a whole number of at least one ${getDurationUnit(frequency).toLowerCase().replace(/s$/, '')}.`)
    if (step === 1 && frequency === 'Custom' && (!Number.isInteger(customIntervalDays) || customIntervalDays < 1)) nextErrors.push('Custom collection interval must be a whole number of at least one day.')
    if (step === 2 && (!Number.isFinite(rate) || rate < 0)) nextErrors.push('Interest rate must be a valid non-negative amount.')
    if (step === 2 && [processingFee, insuranceCharge, otherCharges].some(value => !Number.isFinite(value) || value < 0)) nextErrors.push('Fees and charges must be zero or a positive amount.')
    if (step === 2 && (!penaltyAmountInput.trim() || !Number.isFinite(penaltyAmount) || penaltyAmount < 0)) nextErrors.push('Penalty amount must be zero or a positive amount.')
    if (step === 3 && !getInstallmentDate(firstRepaymentDate, frequency, 0, customIntervalDays, nonWorkingDayAdjustment)) nextErrors.push('Enter a valid first repayment date.')
    if (step === 3 && (!Number.isInteger(gracePeriodDays) || gracePeriodDays < 0)) nextErrors.push('Grace period must be a whole number of zero or more days.')
    setErrors(nextErrors)
    setMessage('')
    if (!nextErrors.length) goToStep(Math.min(6, step + 1))
  }

  function previous() {
    setErrors([])
    setMessage('')
    goToStep(Math.max(0, step - 1))
  }

  function field(label: string, value: string) {
    const name = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    return <label key={label}>{label}<input name={name} defaultValue={formValue(name, value)} /></label>
  }

  const totalFees = processingFee + insuranceCharge + otherCharges
  const summaryItems: Array<[string, string]> = [
    ['Applicant', formValue('member_name', memberName)],
    ['Member ID', member?.memberNumber ?? ''],
    ['Mobile number', formValue('mobile_number', member?.mobileNumber ?? '')],
    ['Branch', formValue('branch', member?.branchName ?? '')],
    ['Registration date', formValue('registration_date', member?.registrationDate ?? '')],
    ['Member status', formValue('kyc_status', member?.status ?? '')],
    ['Member address', formValue('member_address', memberAddress)],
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
    ['Application date', applicationDate],
    ['Assigned loan officer', formValue('loan_officer', 'Admin') || 'Admin'],
    ['First repayment date', firstRepaymentDate],
    ['Grace period', `${gracePeriodDays} days`],
    ['Non-working day adjustment', nonWorkingDayAdjustment],
    ['Instalment rounding', roundingMethod],
    ['Guarantor', formValue('guarantor_name', '')],
    ['Guarantor relationship', formValue('relationship', '')],
    ['Guarantor mobile', formValue('guarantor_mobile_number', '')],
    ['Guarantor address', formValue('address', '')],
    ['Guarantor verification', formValue('identity_verification_status', 'Pending')],
    ['Remarks', formValue('remarks', '')],
    ['Supporting document file names', documents.length ? documents.map(document => document.name).join(', ') : 'None selected'],
  ]
  const summarySections = [
    { title: 'Applicant & member', items: summaryItems.slice(0, 7) },
    { title: 'Loan terms', items: summaryItems.slice(7, 15) },
    { title: 'Estimated repayment & charges', items: summaryItems.slice(15, 24) },
    { title: 'Repayment schedule settings', items: summaryItems.slice(24, 30) },
    { title: 'Guarantor & application notes', items: summaryItems.slice(30) },
  ]
  return (
    <>
      <LoanPageHeader
<<<<<<< HEAD
        title={initialApplication ? 'Correct personal loan application' : 'Personal loan application'}
        description={initialApplication
          ? 'Update the requested details and resubmit this returned application for verification.'
          : 'Complete all required details before submitting for approval.'}
=======
        eyebrow="NEW CREDIT REQUEST"
        title="Personal loan application"
        description="Complete all required details before submitting for approval."
>>>>>>> upstream/main
      />
      <form className="loan-wizard" onChange={captureFormChange} onSubmit={submitApplication}>
        <nav className="loan-stepper" aria-label="Application progress">
          {steps.map((name, index) => (
            <button
              type="button"
              key={name}
              className={index === step ? 'active' : index < step ? 'complete' : ''}
              onClick={() => index <= step && goToStep(index)}
            >
              <i>{index < step ? <Check size={13} /> : index + 1}</i>
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="loan-form-card">
          {initialApplication && (
            <div className="loan-validation" role="note">
              <strong>{initialApplication.id} was returned for correction.</strong>
              {initialApplication.internalNotes.map((note, index) => <span key={`${note}-${index}`}>{note}</span>)}
            </div>
          )}
          {errors.length > 0 && <div className="loan-validation" role="alert">{errors.map(error => <span key={error}>{error}</span>)}</div>}
          {message && <div className="loan-validation loan-validation--success" role="status">{message}</div>}
          <div className="loan-form-section-head">
            <div>
              <span>STEP {step + 1} OF {steps.length}</span>
              <h2>{steps[step]}</h2>
              <p>{stepDescriptions[step]}</p>
            </div>
            {step === 0 && <span className="loan-member-status">{member?.status ?? (selectedMemberLoading ? 'Loading profile…' : 'Select a member')}</span>}
          </div>

          {step === 0 && (
            <div className="loan-form-grid" key={member?.id ?? 'member-search'}>
              <label className="loan-span-2">Search member by ID, name, or phone number
                <input
                  type="search"
                  value={memberSearch}
                  onChange={event => {
                    setMemberSearch(event.target.value)
                    setSelectedMemberId('')
                    setSelectedMember(null)
                    setSelectedMemberError('')
                    setSelectedMemberLoading(false)
                    setMemberDocumentState(null)
                    setMemberListPage(1)
                    setFormValues(current => {
                      const next = { ...current }
                      for (const name of ['member_name', 'mobile_number', 'branch', 'registration_date', 'kyc_status', 'member_address']) {
                        delete next[name]
                      }
                      return next
                    })
                  }}
                  onKeyDown={event => {
                    if (event.key === 'Enter' && members[0]) {
                      event.preventDefault()
                      selectMember(members[0])
                    }
                  }}
                  placeholder="Enter member ID, name, or phone number"
                  aria-label="Search member by ID, name, or phone number"
                  aria-expanded={!member && !membersLoading && members.length > 0}
                  aria-controls="loan-member-search-results"
                />
              </label>
              {membersLoading && <p className="loan-member-search-message" role="status">Loading registered members…</p>}
              {membersError && <p className="loan-member-search-message loan-member-search-message--error" role="alert">{membersError}</p>}
              {!selectedMemberId && !member && !membersLoading && !membersError && memberSearch.trim().length === 1 && (
                <p className="loan-member-search-message">Type at least 2 characters to search members.</p>
              )}
              {!selectedMemberId && !member && !membersLoading && !membersError && memberSearch.trim().length !== 1 && members.length === 0 && (
                <p className="loan-member-search-message">No member matches that ID, name, or phone number.</p>
              )}
              {!member && members.length > 0 && (
                <>
                  <div className="loan-member-list-heading loan-span-2">
                    <strong>{memberSearch.trim() ? 'Matching members' : 'Registered members'}</strong>
                    <span>{membersTotal} member{membersTotal === 1 ? '' : 's'}</span>
                  </div>
                  <div className="loan-member-search-results loan-span-2" id="loan-member-search-results" role="listbox" aria-label={memberSearch.trim() ? 'Matching members' : 'Registered members'}>
                    {members.map(item => (
                      <button
                        type="button"
                        key={item.id}
                        role="option"
                        aria-selected={item.id === selectedMemberId}
                        onClick={() => selectMember(item)}
                      >
                        <strong>{item.firstName} {item.lastName}</strong>
                        <span>{item.memberNumber} · {item.mobileNumber} · {item.branchName}</span>
                      </button>
                    ))}
                  </div>
                  {memberListTotalPages > 1 && (
                    <nav className="loan-member-list-pagination loan-span-2" aria-label="Registered member pages">
                      <span>Page {memberListPage} of {memberListTotalPages}</span>
                      <div>
                        <button type="button" disabled={memberListPage <= 1} onClick={() => setMemberListPage(page => page - 1)}>Previous</button>
                        <button type="button" disabled={memberListPage >= memberListTotalPages} onClick={() => setMemberListPage(page => page + 1)}>Next</button>
                      </div>
                    </nav>
                  )}
                </>
              )}
              {selectedMemberLoading && <p className="loan-member-search-message" role="status">Loading selected member profile…</p>}
              {selectedMemberError && (
                <p className="loan-member-search-message loan-member-search-message--error" role="alert">
                  {selectedMemberError}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMemberError('')
                      setSelectedMemberLoading(true)
                      setSelectedMemberLoadAttempt(attempt => attempt + 1)
                    }}
                  >
                    Retry
                  </button>
                </p>
              )}
              {member && (
                <section className="loan-member-profile loan-span-2" aria-label="Selected member profile">
                  <div className="loan-member-profile__avatar">
                    {memberPhotoUrl
                      ? <img src={memberPhotoUrl} alt={`${memberName} profile`} onError={() => setMemberPhotoError({ memberId: member.id, message: 'Could not display the member photo.' })} />
                      : <span aria-hidden="true">{member.firstName.slice(0, 1)}{member.lastName.slice(0, 1)}</span>}
                  </div>
                  <div className="loan-member-profile__content">
                    <header>
                      <div>
                        <span>SELECTED MEMBER</span>
                        <h3>{memberName}</h3>
                        <p>{member.memberNumber}</p>
                      </div>
                      <span className="loan-member-profile__status">{member.status}</span>
                    </header>
                    <dl>
                      <div><dt>Phone</dt><dd>{member.mobileNumber || '—'}</dd></div>
                      <div><dt>Branch</dt><dd>{member.branchName || '—'}</dd></div>
                      <div><dt>Registered</dt><dd>{member.registrationDate || '—'}</dd></div>
                      <div className="loan-member-profile__address"><dt>Address</dt><dd>{memberAddress || '—'}</dd></div>
                    </dl>
                    {selectedMemberPhotoError && <small className="loan-member-profile__photo-error">{selectedMemberPhotoError}</small>}
                  </div>
                </section>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="loan-details-sections">
              <section className="loan-details-section">
                <h3>Loan Information</h3>
                <div className="loan-form-grid">
                  <label>Loan Product<select name="loan_product" defaultValue={formValue('loan_product', 'Micro Personal Loan')}><option>Micro Personal Loan</option><option>Quick Personal Loan</option><option>Emergency Loan</option></select></label>
                  {field('Loan Purpose', 'Working capital')}
                </div>
              </section>
              <section className="loan-details-section">
                <h3>Repayment Configuration</h3>
                <div className="loan-form-grid">
                  <label className="loan-span-2">Loan Amount (₹)<input name="requested_amount" type="number" min="1000" max="999999999999.99" value={amountInput} onChange={event => setAmountInput(event.target.value)} /></label>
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
                  <label>Application Date<input name="application_date" type="date" value={applicationDate} onChange={event => setApplicationDate(event.target.value)} /></label>
                  <label>Loan Officer<select name="loan_officer" defaultValue={formValue('loan_officer', 'Admin')}>
                    <option value="Admin">Admin (default)</option>
                    {loanOfficers.map(officer => <option key={officer.id} value={officer.name}>{officer.name}</option>)}
                  </select></label>
                  {loanOfficersError && <p className="loan-member-search-message loan-member-search-message--error loan-span-2" role="alert">
                    Could not load active employees: {loanOfficersError}. Admin will remain the default officer.
                  </p>}
                  <label className="loan-span-2">Remarks<textarea name="remarks" /></label>
                </div>
              </section>
            </div>
          )}

          {step === 2 && (
            <div className="loan-step-layout">
              <section className="loan-step-panel">
                <header className="loan-step-panel__heading">
                  <span>03</span>
                  <div><h3>Interest &amp; charges</h3><p>Choose how interest is calculated and enter applicable fees.</p></div>
                </header>
                <div className="loan-form-grid">
                  <label>Interest Method<select name="interest_method" value={method} onChange={event => setMethod(event.target.value as InterestMethod)}><option>Flat</option><option>Reducing Balance</option></select></label>
                  <label>Annual Interest Rate (%)<input name="annual_interest_rate" type="number" min="0" step="0.01" value={rateInput} onChange={event => setRateInput(event.target.value)} /></label>
                  <label>Processing Fee (₹)<input name="processing_fee" type="number" min="0" step="0.01" defaultValue={formValue('processing_fee', '0')} /></label>
                  <label>Insurance Charge (₹)<input name="insurance_charge" type="number" min="0" step="0.01" defaultValue={formValue('insurance_charge', '0')} /></label>
                  <label className="loan-span-2">Other Charges (₹)<input name="other_charges" type="number" min="0" step="0.01" defaultValue={formValue('other_charges', '0')} /></label>
                  <label className="loan-span-2">Penalty amount per overdue period (₹)
                    <input name="penalty_amount" type="number" min="0" step="0.01" value={penaltyAmountInput} onChange={event => setPenaltyAmountInput(event.target.value)} />
                    <small>Charged once for each full {getPenaltyPeriodLabel(frequency, customIntervalDays)} elapsed after an instalment's grace period.</small>
                  </label>
                </div>
              </section>
              <aside className="loan-live-estimate">
                <span>LIVE ESTIMATE</span>
                <p>Estimated instalment</p>
                <strong>{formatLoanCurrency(result.instalment)}</strong>
                <dl>
                  <div><dt>Interest method</dt><dd>{method}</dd></div>
                  <div><dt>Total interest</dt><dd>{formatLoanCurrency(result.totalInterest)}</dd></div>
                  <div><dt>Total repayment</dt><dd>{formatLoanCurrency(result.totalRepayment)}</dd></div>
                  <div><dt>Fees &amp; charges</dt><dd>{formatLoanCurrency(totalFees)}</dd></div>
                  <div><dt>Net disbursement</dt><dd>{formatLoanCurrency(result.netDisbursement)}</dd></div>
                </dl>
                <small>Estimate updates from the loan amount and repayment terms entered.</small>
              </aside>
            </div>
          )}

          {step === 3 && (
            <div className="loan-step-layout">
              <section className="loan-step-panel">
                <header className="loan-step-panel__heading">
                  <span>04</span>
                  <div><h3>Repayment schedule</h3><p>Set the first due date and how payments are handled on non-working days.</p></div>
                </header>
                <div className="loan-form-grid">
                  <label>First Repayment Date<input type="date" name="first_repayment_date" value={firstRepaymentDate} readOnly /><small>Automatically calculated from the application date and collection frequency.</small></label>
                  <label>Grace Period (days)<input name="grace_period" type="number" min="0" step="1" value={gracePeriodDaysInput} onChange={event => setGracePeriodDaysInput(event.target.value)} /></label>
                  <label>Non-working Day Adjustment<select name="non_working_day_adjustment" defaultValue={formValue('non_working_day_adjustment', 'No adjustment')}><option>No adjustment</option><option>Next working day</option><option>Previous working day</option></select></label>
                  <label>Instalment Rounding Method<select name="instalment_rounding_method" defaultValue={formValue('instalment_rounding_method', 'Nearest rupee')}><option>Nearest rupee</option><option>Round up</option><option>Round down</option></select></label>
                </div>
              </section>
              <aside className="loan-schedule-preview">
                <span>SCHEDULE PREVIEW</span>
                <strong>{numberOfInstalments || '—'} <small>instalments</small></strong>
                <dl>
                  <div><dt>Collection frequency</dt><dd>{frequency}</dd></div>
                  <div><dt>First due date</dt><dd>{result.schedule[0]?.date ?? firstRepaymentDate}</dd></div>
                  <div><dt>Final due date</dt><dd>{result.schedule[result.schedule.length - 1]?.date ?? '—'}</dd></div>
                  <div><dt>Regular instalment</dt><dd>{formatLoanCurrency(result.instalment)}</dd></div>
                </dl>
                <small>Dates reflect the selected collection frequency and day adjustment.</small>
              </aside>
            </div>
          )}

          {step === 4 && (
            <div className="loan-step-layout">
              <section className="loan-step-panel">
                <header className="loan-step-panel__heading">
                  <span>05</span>
                  <div><h3>Guarantor information</h3><p>Add a contact who can support this application if needed.</p></div>
                </header>
                <div className="loan-form-grid">
                  {field('Guarantor Name', '')}
                  <label>Relationship<select name="relationship" defaultValue={formValue('relationship', '')}><option value="">Select relationship</option><option>Spouse</option><option>Parent</option><option>Sibling</option><option>Friend</option></select></label>
                  {field('Guarantor Mobile Number', '')}
                  {field('Address', '')}
                  <label>Identity Verification Status<select name="identity_verification_status" defaultValue={formValue('identity_verification_status', 'Pending')}><option>Pending</option><option>Verified</option></select></label>
                  <label className="loan-span-2">Additional Guarantor Documents<input name="supporting_documents" type="file" multiple /></label>
                </div>
              </section>
              <aside className="loan-guarantor-note">
                <span>GUARANTOR CHECKLIST</span>
                <strong>Confirm the contact details</strong>
                <p>Confirm the guarantor details before saving. Selected files are recorded as metadata only; the file contents are not uploaded.</p>
                <div><span>Identity verification</span><b>Required before approval</b></div>
              </aside>
            </div>
          )}

          {step === 5 && (
            <div className="loan-documents-step">
              <div className="loan-documents-intro">
                <div><span>06</span><h3>Member document repository</h3><p>These files are reused from the selected member’s registration. You do not need to upload them again.</p></div>
                <strong>{memberDocuments.length} file{memberDocuments.length === 1 ? '' : 's'} on file</strong>
              </div>
              {memberDocumentsLoading && <p className="loan-documents-note" role="status">Loading member documents…</p>}
              {!memberDocumentsLoading && memberDocuments.length === 0 && (
                <p className="loan-documents-empty">No photograph or supporting documents are saved on this member profile.</p>
              )}
              {memberDocuments.length > 0 && (
                <div className="loan-member-documents">
                  {memberDocuments.map(document => {
                    const file = memberDocumentUrls[document.key]
                    return (
                      <article className="loan-member-document" key={document.key}>
                        <div className="loan-member-document__preview">
                          {file?.url && !file.error && document.previewType === 'image' && (
                            <img
                              src={file.url}
                              alt={`${document.label} preview`}
                              loading="lazy"
                              onError={() => markMemberDocumentPreviewUnavailable(document.key)}
                            />
                          )}
                          {file?.url && !file.error && document.previewType === 'pdf' && (
                            <iframe
                              src={file.url}
                              title={`${document.label} preview`}
                              loading="lazy"
                              onError={() => markMemberDocumentPreviewUnavailable(document.key)}
                            />
                          )}
                          {(!file?.url || file.error || document.previewType === 'file') && (
                            <span className="loan-member-document__icon"><FileText size={18} aria-hidden="true" /></span>
                          )}
                        </div>
                        <div className="loan-member-document__details">
                          <strong>{document.label}</strong>
                          <small>{file?.error ?? (file?.url ? 'Preview from member registration' : 'Loading secure document link…')}</small>
                          {file?.url && <a href={file.url} target="_blank" rel="noreferrer">Open document</a>}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
              {documents.length > 0 && <p className="loan-documents-note">{documents.length} optional guarantor file name{documents.length === 1 ? '' : 's'} selected. File contents are not uploaded.</p>}
            </div>
          )}

          {step === 6 && (
            <div className="loan-final-review">
              <section className="loan-review-hero">
                <div className="loan-review-hero__identity">
                  <span className="loan-review-hero__avatar" aria-hidden="true">
                    {memberName.split(/\s+/).filter(Boolean).map(part => part[0]).join('').slice(0, 2) || 'PL'}
                  </span>
                  <div>
                    <span className="loan-review-hero__eyebrow">PERSONAL LOAN · FINAL REVIEW</span>
                    <h3>{formValue('member_name', memberName) || 'Loan applicant'}</h3>
                    <p>{member?.memberNumber ?? 'Member'} <i /> {formValue('loan_product', 'Micro Personal Loan')} <i /> {method} interest</p>
                  </div>
                </div>
                <div className="loan-review-hero__amount">
                  <span>ESTIMATED TOTAL REPAYMENT</span>
                  <strong>{formatLoanCurrency(result.totalRepayment)}</strong>
                  <small>{numberOfInstalments || '—'} instalments · {frequency}</small>
                </div>
              </section>
              <div className="loan-review-caption">
                <span>Review application</span>
                <p>Check the loan terms and projected repayment schedule before submitting.</p>
              </div>
              <section className="loan-summary-highlights" aria-label="Loan estimate summary">
                <article><span>Principal amount</span><strong>{formatLoanCurrency(amount)}</strong><small>Requested loan</small></article>
                <article><span>Total interest</span><strong>{formatLoanCurrency(result.totalInterest)}</strong><small>{rate}% annual rate · {method}</small></article>
                <article><span>Estimated instalment</span><strong>{formatLoanCurrency(result.instalment)}</strong><small>Per {frequency === 'Custom' ? `${customIntervalDays} days` : frequency.toLowerCase()}</small></article>
                <article><span>Fees &amp; charges</span><strong>{formatLoanCurrency(totalFees)}</strong><small>Deducted from disbursement</small></article>
              </section>
              <div className="loan-summary-sections">
                {summarySections.map((section, index) => (
                  <section className="loan-summary-section" key={section.title}>
                    <header>
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      <h3>{section.title}</h3>
                      <small>{section.items.length} details</small>
                    </header>
                    <dl>
                      {section.items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}
                    </dl>
                  </section>
                ))}
              </div>
              <section className="loan-span-2 loan-summary-schedule">
                <header className="loan-summary-schedule__heading">
                  <div><h3>Repayment schedule</h3><p>{result.schedule.length} scheduled payments · First due {result.schedule[0]?.date ?? '—'}</p></div>
                  <span>{frequency === 'Custom' ? `Every ${customIntervalDays} days` : frequency}</span>
                </header>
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
                    {result.schedule.length > 0 && (
                      <tfoot><tr>
                        <th colSpan={2}>Schedule total</th>
                        <td>{formatLoanCurrency(result.schedule.reduce((sum, row) => sum + row.principal, 0))}</td>
                        <td>{formatLoanCurrency(result.totalInterest)}</td>
                        <td>{formatLoanCurrency(result.totalRepayment)}</td>
                        <td>—</td>
                      </tr></tfoot>
                    )}
                  </table>
                </div>
                <p className="loan-summary-schedule__note">Fees are shown separately and deducted from disbursement. Penalties are not included in scheduled repayment.</p>
              </section>
            </div>
          )}

          <footer className="loan-wizard-footer">
            <button type="button" className="loan-secondary" disabled={step === 0} onClick={previous}><ArrowLeft size={15} /> Previous</button>
            {step === 6 ? (
              <div>
                {!initialApplication && <button type="button" className="loan-secondary" disabled={isSaving || submissionComplete} onClick={() => void saveApplication('Draft')}>{isSaving ? 'Saving…' : 'Save as Draft'}</button>}
                <button type="submit" className="loan-primary" disabled={isSaving || submissionComplete}>{isSaving ? 'Submitting…' : initialApplication ? 'Resubmit for Verification' : 'Submit Application'}</button>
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
