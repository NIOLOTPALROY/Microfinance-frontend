import { useEffect, useState, type FormEvent, type HTMLInputTypeAttribute, type InputHTMLAttributes } from 'react'
import { ArrowLeft, FileText, Users } from 'lucide-react'
import memberService, { type MemberBranch, type MemberRegistrationAgent } from '../services/memberService'
import type { MemberRecord } from '../types'
import '../styles/member-registration.css'

type ExistingMemberFile = {
  label: string
  key: string
  category: 'image' | 'document'
  target?: string
  legacy?: boolean
  url?: string
  error?: string
}

type FieldOption = {
  label: string
  value: string
}

type FieldConfig = {
  label: string
  name: string
  type?: HTMLInputTypeAttribute
  required?: boolean
  options?: FieldOption[]
  placeholder?: string
  accept?: string
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode']
  min?: number
  max?: number
  maxLength?: number
  pattern?: string
  multiline?: boolean
  wide?: boolean
}

type FormSectionProps = {
  number: string
  title: string
  description?: string
  fields: FieldConfig[]
  initialValues?: Record<string, string>
  documents?: DocumentUploadConfig[]
  addressFields?: AddressLookupFields
  onAddressFieldChange?: (field: AddressLookupField, value: string) => void
  pinLookupMessage?: string
}

type DocumentUploadConfig = {
  label: string
  name: string
  accept?: string
}

type AddressLookupField = 'villageTown' | 'postOffice' | 'district' | 'state' | 'pinCode'
type AddressLookupFields = Record<AddressLookupField, string>

const localPinCodeDirectory: Record<string, Pick<AddressLookupFields, 'villageTown' | 'district' | 'state'>> = {
  '700002': { villageTown: 'Kolkata', district: 'Kolkata', state: 'West Bengal' },
  '700029': { villageTown: 'Kolkata', district: 'Kolkata', state: 'West Bengal' },
  '700073': { villageTown: 'Kolkata', district: 'Kolkata', state: 'West Bengal' },
  '734001': { villageTown: 'Siliguri', district: 'Darjeeling', state: 'West Bengal' },
}

function isAddressLookupField(name: string): name is AddressLookupField {
  return name === 'villageTown' || name === 'postOffice' || name === 'district' || name === 'state' || name === 'pinCode'
}

function DocumentUpload({ label, name, accept = 'image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf' }: DocumentUploadConfig) {
  const [fileName, setFileName] = useState('')

  return (
    <label className="member-document-upload">
      <input
        type="file"
        name={name}
        accept={accept}
        aria-label={label}
        onChange={(event) => setFileName(event.target.files?.[0]?.name ?? '')}
      />
      <span className="member-document-upload__label">{label}</span>
      <span className="member-document-upload__tile">
        <span className="member-document-upload__icon" aria-hidden="true">IMG</span>
        <strong>{fileName || 'Tap to Upload'}</strong>
        <small>{fileName ? 'Image selected' : 'JPG or PNG allowed'}</small>
      </span>
    </label>
  )
}

function FormSection({
  number,
  title,
  description,
  fields,
  initialValues = {},
  documents,
  addressFields,
  onAddressFieldChange,
  pinLookupMessage,
}: FormSectionProps) {
  return (
    <section className={`member-form-section${documents ? ' member-form-section--kyc' : ''}`}>
      <div className="member-form-section__heading">
        <span>{number}</span>
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      <div className="member-form-grid">
        {fields.map(({ label, name, type = 'text', required, options, placeholder, accept, inputMode, min, max, maxLength, pattern, multiline, wide }) => {
          const isAddressField = isAddressLookupField(name)

          return (
            <label className={`member-form-field${wide ? ' member-form-field--wide' : ''}`} key={name}>
              <span>{label}{required && <b aria-label="required"> *</b>}</span>
              {options ? (
                <select name={name} required={required} defaultValue={initialValues[name] ?? ''}>
                  <option value="" disabled>Select {label.toLowerCase()}</option>
                  {options.map(({ label: optionLabel, value }) => <option key={value} value={value}>{optionLabel}</option>)}
                </select>
              ) : multiline ? (
                <textarea name={name} rows={3} placeholder={placeholder} defaultValue={initialValues[name] ?? ''} />
              ) : (
                <input
                  name={name}
                  type={type}
                  required={required}
                  placeholder={placeholder}
                  defaultValue={type === 'file' || isAddressField ? undefined : initialValues[name] ?? ''}
                  value={isAddressField ? addressFields?.[name] ?? initialValues[name] ?? '' : undefined}
                  onChange={isAddressField ? (event) => onAddressFieldChange?.(name, event.target.value) : undefined}
                  inputMode={inputMode}
                  maxLength={maxLength ?? (name === 'pinCode' ? 6 : undefined)}
                  pattern={pattern}
                  min={min}
                  max={max}
                  autoComplete={type === 'password' ? 'off' : undefined}
                  accept={type === 'file' ? accept : undefined}
                />
              )}
              {name === 'pinCode' && pinLookupMessage && (
                <small className="member-form-field__hint" role="status">{pinLookupMessage}</small>
              )}
            </label>
          )
        })}
      </div>
      {documents && (
        <div className="member-document-repository">
          <h3>Document Repository</h3>
          <div className="member-document-repository__grid">
            {documents.map((document) => <DocumentUpload key={document.name} {...document} />)}
          </div>
        </div>
      )}
    </section>
  )
}

const sections: FormSectionProps[] = [
  {
    number: '01',
    title: 'Personal information',
    fields: [
      { label: 'First name', name: 'firstName', required: true },
      { label: 'Last name', name: 'lastName', required: true },
      { label: 'Father / husband name', name: 'guardianName', required: true },
      { label: 'Date of birth', name: 'dateOfBirth', type: 'date', required: true },
      { label: 'Gender', name: 'gender', options: [
        { label: 'Female', value: 'female' },
        { label: 'Male', value: 'male' },
        { label: 'Other', value: 'other' },
        { label: 'Prefer not to say', value: 'prefer_not_to_say' },
      ], required: true },
      { label: 'Marital status', name: 'maritalStatus', options: [
        { label: 'Single', value: 'single' },
        { label: 'Married', value: 'married' },
        { label: 'Widowed', value: 'widowed' },
        { label: 'Divorced', value: 'divorced' },
        { label: 'Separated', value: 'separated' },
      ] },
      { label: 'Mobile number', name: 'mobileNumber', type: 'tel', required: true },
      { label: 'Alternate mobile number', name: 'alternateMobile', type: 'tel' },
      { label: 'Email address', name: 'email', type: 'email' },
      { label: 'Photograph', name: 'photograph', type: 'file', accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp' },
    ],
  },
  {
    number: '02',
    title: 'Address information',
    description: 'Supported demo PIN codes fill locality, district and state from a local lookup. Other PIN codes can be entered manually.',
    fields: [
      { label: 'Village / town', name: 'villageTown' },
      { label: 'Post office', name: 'postOffice' },
      { label: 'Police station', name: 'policeStation' },
      { label: 'Gram panchayat / municipality', name: 'localBody' },
      { label: 'District', name: 'district' },
      { label: 'State', name: 'state' },
      { label: 'PIN code', name: 'pinCode', inputMode: 'numeric' },
      { label: 'Residence type', name: 'residenceType', options: [
        { label: 'Own', value: 'own' },
        { label: 'Rented', value: 'rented' },
        { label: 'Other', value: 'other' },
      ] },
      { label: 'Years at current address', name: 'yearsAtAddress', type: 'number', min: 0 },
      { label: 'Present address', name: 'presentAddress', multiline: true, wide: true },
    ],
  },
  {
    number: '03',
    title: 'KYC & identity verification',
    description: 'Enter the member identity details and select supporting images.',
    fields: [
      { label: 'Aadhaar Number', name: 'aadhaarNumber', placeholder: '12-digit number', inputMode: 'numeric', maxLength: 12, pattern: '[0-9]{12}' },
      { label: 'PAN Number', name: 'panNumber', placeholder: 'e.g. ABCDE1234F' },
      { label: 'Voter ID', name: 'voterId' },
      { label: 'NRLM ID', name: 'nrlmId', placeholder: 'Optional' },
    ],
    documents: [
      { label: 'Signature', name: 'signature' },
      { label: 'Address Proof', name: 'addressProof' },
      { label: 'ID Proof', name: 'idProof' },
    ],
  },
  {
    number: '04',
    title: 'Nominee information',
    fields: [
      { label: 'Nominee full name', name: 'nomineeName' },
      { label: 'Nominee mobile number', name: 'nomineeMobile', type: 'tel' },
      { label: 'Nominee address', name: 'nomineeAddress', multiline: true, wide: true },
    ],
  },
  {
    number: '05',
    title: 'Bank account details',
    description: 'Bank details are sensitive and must be restricted to authorized staff.',
    fields: [
      { label: 'Account holder name', name: 'accountHolder' },
      { label: 'Bank name', name: 'bankName' },
      { label: 'Account number', name: 'accountNumber', type: 'password', placeholder: 'Sensitive information' },
      { label: 'IFSC code', name: 'ifscCode' },
      { label: 'Account type', name: 'accountType', options: [
        { label: 'Savings', value: 'savings' },
        { label: 'Current', value: 'current' },
        { label: 'Other', value: 'other' },
      ] },
      { label: 'Passbook / cancelled cheque', name: 'bankDocument', type: 'file' },
      { label: 'Bank verification status', name: 'bankVerification', options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Verified', value: 'verified' },
        { label: 'Rejected', value: 'rejected' },
        { label: 'Not required', value: 'not_required' },
      ] },
    ],
  },
]

type MemberRegistrationPageProps = {
  initialMember?: MemberRecord | null
  branches: MemberBranch[]
  branchError: string | null
  registrationAgents: MemberRegistrationAgent[]
  registrationAgentsLoading: boolean
  registrationAgentsError: string | null
  currentUserId: string
  currentUserIsEmployee: boolean
  onBack: () => void
  onSave: (formData: FormData) => Promise<void>
}

function getTodayDate() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function MemberRegistrationPage({
  initialMember,
  branches,
  branchError,
  registrationAgents,
  registrationAgentsLoading,
  registrationAgentsError,
  currentUserId,
  currentUserIsEmployee,
  onBack,
  onSave,
}: MemberRegistrationPageProps) {
  const defaultBranchId = branches.find((branch) => branch.is_default && branch.is_active)?.id
  const initialRegistrationAgentId = initialMember?.registeredByEmployeeId
    ?? (!initialMember && currentUserIsEmployee ? currentUserId : '')
  const [addressFields, setAddressFields] = useState<AddressLookupFields>(() => ({
    villageTown: initialMember?.villageTown ?? '',
    postOffice: initialMember?.postOffice ?? '',
    district: initialMember?.district ?? '',
    state: initialMember?.state ?? '',
    pinCode: initialMember?.pinCode ?? '',
  }))
  const [pinLookupMessage, setPinLookupMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null)
  const [existingFiles, setExistingFiles] = useState<ExistingMemberFile[]>([])
  const [existingFilesLoading, setExistingFilesLoading] = useState(Boolean(initialMember))
  const [selectedBranchId, setSelectedBranchId] = useState(initialMember?.branchId ?? '')
  const [formResetVersion, setFormResetVersion] = useState(0)
  const [hasSavedNewMember, setHasSavedNewMember] = useState(false)
  const [selectedRegistrationAgentId, setSelectedRegistrationAgentId] = useState(initialRegistrationAgentId)
  const [showMemberPassword, setShowMemberPassword] = useState(false)
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false)

  useEffect(() => {
    let active = true
    if (!initialMember) {
      return () => {
        active = false
      }
    }

    const fileEntries: Array<ExistingMemberFile | null> = [
      initialMember.photographReference
        ? { label: 'Photograph', key: initialMember.photographReference, category: 'image', target: 'photograph_reference' }
        : null,
      initialMember.signatureReference
        ? { label: 'Signature', key: initialMember.signatureReference, category: 'document', target: 'signature_reference' }
        : null,
      initialMember.addressProofFileReference
        ? { label: 'Address proof', key: initialMember.addressProofFileReference, category: 'document', target: 'address_proof_file_reference' }
        : null,
      initialMember.idProofReference
        ? { label: 'ID proof', key: initialMember.idProofReference, category: 'document', target: 'id_proof_reference' }
        : null,
      initialMember.bankDocumentReference
        ? { label: 'Bank document', key: initialMember.bankDocumentReference, category: 'document', target: 'bank_document_reference' }
        : null,
      ...(initialMember.kycDocumentReferences ?? []).map((key, index) => ({
        label: `Legacy KYC document ${index + 1}`,
        key,
        category: 'document' as const,
        legacy: true,
      })),
    ]
    const files = fileEntries.filter(
      (file): file is ExistingMemberFile => file !== null,
    )
    const uniqueFiles = files.filter(
      (file, index) => files.findIndex((candidate) => candidate.key === file.key) === index,
    )

    void Promise.all(uniqueFiles.map(async (file) => {
      try {
        return {
          ...file,
          url: await memberService.getMemberFileUrl(initialMember.id, file.key),
        }
      } catch (error) {
        return {
          ...file,
          error: error instanceof Error ? error.message : 'Could not load this file.',
        }
      }
    })).then((resolvedFiles) => {
      if (active) {
        setExistingFiles(resolvedFiles)
        setExistingFilesLoading(false)
      }
    })

    return () => {
      active = false
    }
  }, [initialMember])
  const initialValues: Record<string, string> = {
    firstName: initialMember?.firstName ?? '',
    lastName: initialMember?.lastName ?? '',
    guardianName: initialMember?.guardianName ?? '',
    dateOfBirth: initialMember?.dateOfBirth ?? '',
    gender: initialMember?.gender ?? '',
    maritalStatus: initialMember?.maritalStatus ?? '',
    mobileNumber: initialMember?.mobileNumber ?? '',
    alternateMobile: initialMember?.alternateMobileNumber ?? '',
    email: initialMember?.email ?? '',
    registrationDate: initialMember?.registrationDate || (hasSavedNewMember ? '' : getTodayDate()),
    registeredByEmployeeId: initialRegistrationAgentId,
    villageTown: initialMember?.villageTown ?? '',
    postOffice: initialMember?.postOffice ?? '',
    policeStation: initialMember?.policeStation ?? '',
    localBody: initialMember?.localBody ?? '',
    district: initialMember?.district ?? '',
    state: initialMember?.state ?? '',
    pinCode: initialMember?.pinCode ?? '',
    presentAddress: initialMember?.presentAddress ?? '',
    residenceType: initialMember?.residenceType ?? '',
    yearsAtAddress: initialMember?.yearsAtAddress ?? '',
    panNumber: '',
    voterId: '',
    nrlmId: '',
    nomineeName: initialMember?.nomineeName ?? '',
    nomineeMobile: initialMember?.nomineeMobile ?? '',
    nomineeAddress: initialMember?.nomineeAddress ?? '',
    accountHolder: initialMember?.accountHolder ?? '',
    bankName: initialMember?.bankName ?? '',
    ifscCode: initialMember?.ifscCode ?? '',
    accountType: initialMember?.accountType ?? '',
    bankVerification: initialMember?.bankVerification ?? 'pending',
    internalRemarks: initialMember?.internalRemarks ?? '',
  }

  function handleAddressFieldChange(field: AddressLookupField, value: string) {
    if (field !== 'pinCode') {
      setAddressFields((current) => ({ ...current, [field]: value }))
      return
    }

    const pinCode = value.replace(/\D/g, '').slice(0, 6)
    const lookup = pinCode.length === 6 ? localPinCodeDirectory[pinCode] : undefined
    setAddressFields((current) => ({
      ...current,
      pinCode,
      villageTown: lookup?.villageTown ?? '',
      postOffice: '',
      district: lookup?.district ?? '',
      state: lookup?.state ?? '',
    }))
    setPinLookupMessage(pinCode.length < 6
      ? 'Enter a 6-digit PIN code to check local address details.'
      : lookup
        ? 'Local address details filled. You can edit them if needed.'
        : 'No local match for this PIN code. Enter the address details manually.')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)
    setSubmitSuccess(null)
    const formData = new FormData(event.currentTarget)
    const memberPassword = String(formData.get('memberPassword') ?? '')
    const passwordConfirmation = String(formData.get('confirmMemberPassword') ?? '')
    if ((!initialMember || memberPassword) && (memberPassword.length < 4 || memberPassword.length > 8)) {
      setSubmitError('The member password must contain between 4 and 8 characters.')
      return
    }
    if (memberPassword && memberPassword !== passwordConfirmation) {
      setSubmitError('The member passwords do not match.')
      return
    }
    setIsSubmitting(true)
    try {
      await onSave(formData)
      setSubmitSuccess(initialMember
        ? 'Member profile updated.'
        : 'Member registered successfully. The form is now clear for the next registration.')
      if (!initialMember) {
        setAddressFields({
          villageTown: '',
          postOffice: '',
          district: '',
          state: '',
          pinCode: '',
        })
        setPinLookupMessage('')
        setSelectedBranchId('')
        setSelectedRegistrationAgentId(initialRegistrationAgentId)
        setHasSavedNewMember(true)
        setFormResetVersion((version) => version + 1)
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not save this member.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const displayMemberNumber = initialMember?.memberNumber ?? 'Assigned after saving'
  return (
    <main className="member-registration">
      <div className="member-registration__topline">
        <button className="member-registration__back" type="button" onClick={onBack}>
          <ArrowLeft size={17} /> Back to member list
        </button>
        <span className="member-registration__office-label"><FileText size={15} /> Member ID · {displayMemberNumber}</span>
        <span className="member-registration__required">* Required fields</span>
      </div>

      <section className="member-registration__hero" aria-label="Member registration">
        <span className="member-registration__hero-icon" aria-hidden="true"><Users size={24} /></span>
        <div>
          <span>MEMBER MANAGEMENT</span>
          <h1>{initialMember ? 'Update member profile' : 'Register a member'}</h1>
          <p>Complete member details and supporting documents in one place.</p>
        </div>
      </section>

      <form key={formResetVersion} className="member-registration__form" onSubmit={handleSubmit}>
        <section className="member-form-section member-form-section--office">
          <div className="member-form-section__heading">
            <span>00</span>
            <div>
              <h2>Registration details</h2>
              <p>Member number is assigned by the server after registration.</p>
            </div>
          </div>
          <div className="member-form-grid">
            <label className="member-form-field">
              <span>Member ID</span>
              <input value={displayMemberNumber} readOnly />
            </label>
            <label className="member-form-field">
              <span>Registration date</span>
              <input name="registrationDate" type="date" defaultValue={initialValues.registrationDate} />
            </label>
            {branches.length > 0 ? (
              <label className="member-form-field">
                <span>Branch</span>
                <select
                  name="registrationBranch"
                  value={selectedBranchId || (!hasSavedNewMember ? defaultBranchId ?? '' : '')}
                  onChange={(event) => setSelectedBranchId(event.target.value)}
                >
                  <option value="" disabled>Select branch</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id} disabled={!branch.is_active}>
                      {branch.name}{branch.is_default ? ' (default)' : branch.is_active ? '' : ' (inactive)'}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="member-registration__branch-note">
                {branchError || 'The server will assign the default active branch.'}
              </p>
            )}
            <label className="member-form-field">
              <span>
                Employee / Agent
                {!initialMember && !registrationAgentsLoading && registrationAgents.length > 0 && (
                  <b aria-label="required"> *</b>
                )}
              </span>
              <select
                name="registeredByEmployeeId"
                required={!initialMember && !registrationAgentsLoading && registrationAgents.length > 0}
                disabled={registrationAgentsLoading || (registrationAgents.length === 0 && !initialMember)}
                value={selectedRegistrationAgentId}
                onChange={(event) => setSelectedRegistrationAgentId(event.target.value)}
              >
                <option value="" disabled>
                  {registrationAgentsLoading
                    ? 'Loading employees…'
                    : registrationAgentsError
                      ? 'Employee list unavailable'
                      : registrationAgents.length === 0
                        ? 'No active employees'
                        : 'Select employee'}
                </option>
                {initialMember?.registeredByEmployeeId
                  && !registrationAgents.some(agent => agent.id === initialMember.registeredByEmployeeId)
                  && (
                    <option value={initialMember.registeredByEmployeeId}>
                      {initialMember.registeredByEmployeeName || 'Previously selected employee'} · unavailable
                    </option>
                  )}
                {registrationAgents.map(agent => (
                  <option key={agent.id} value={agent.id}>
                    {agent.first_name} {agent.last_name} · {agent.employee_number}
                  </option>
                ))}
              </select>
              {registrationAgentsError ? (
                <small role="alert">
                  {registrationAgentsError} The signed-in user is recorded as the creator; agent assignment is optional.
                </small>
              ) : !registrationAgentsLoading && registrationAgents.length === 0 ? (
                <small className="member-form-field__hint" role="status">
                  No active employees are available. The signed-in user is recorded as the creator; agent assignment is optional.
                </small>
              ) : null}
            </label>
          </div>
        </section>

        {sections.map((section) => (
          <FormSection
            key={section.number}
              {...section}
              fields={section.fields.map((field) => (
                field.name === 'email' ? { ...field, required: !initialMember } : field
              ))}
            initialValues={initialValues}
            addressFields={addressFields}
            onAddressFieldChange={handleAddressFieldChange}
            pinLookupMessage={pinLookupMessage}
          />
        ))}

        <section className="member-form-section">
          <div className="member-form-section__heading">
            <span>06</span>
            <div>
              <h2>{initialMember ? 'Set member password' : 'Member account access'}</h2>
              <p>
                {initialMember
                  ? 'Optional: set a new password for the member and hand it over securely.'
                  : 'Set the initial password and hand it to the member securely. Do not send the password by email.'}
              </p>
            </div>
          </div>
          <div className="member-form-grid">
            <div className="member-form-field">
              <label htmlFor="member-password">{initialMember ? 'New password' : 'Initial password'}{!initialMember && <b aria-label="required"> *</b>}</label>
              <div className="member-password-input">
                <input
                  id="member-password"
                  name="memberPassword"
                  type={showMemberPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={4}
                  maxLength={8}
                  required={!initialMember}
                />
                <button
                  className="member-password-input__toggle"
                  type="button"
                  aria-label={showMemberPassword ? 'Hide member password' : 'Show member password'}
                  aria-pressed={showMemberPassword}
                  onClick={() => setShowMemberPassword(visible => !visible)}
                >
                  {showMemberPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div className="member-form-field">
              <label htmlFor="confirm-member-password">Confirm password{!initialMember && <b aria-label="required"> *</b>}</label>
              <div className="member-password-input">
                <input
                  id="confirm-member-password"
                  name="confirmMemberPassword"
                  type={showPasswordConfirmation ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={initialMember ? undefined : 4}
                  maxLength={8}
                  required={!initialMember}
                />
                <button
                  className="member-password-input__toggle"
                  type="button"
                  aria-label={showPasswordConfirmation ? 'Hide password confirmation' : 'Show password confirmation'}
                  aria-pressed={showPasswordConfirmation}
                  onClick={() => setShowPasswordConfirmation(visible => !visible)}
                >
                  {showPasswordConfirmation ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {initialMember && (
          <section className="member-form-section">
            <div className="member-form-section__heading">
              <span>07</span>
              <div>
                <h2>Current uploaded files</h2>
                <p>Choose a replacement or mark a file for removal. Saved replacements are cleaned up after the update succeeds.</p>
              </div>
            </div>
            <div className="member-form-grid">
              {existingFilesLoading && <p role="status">Loading current files…</p>}
              {!existingFilesLoading && existingFiles.length === 0 && (
                <p>No uploaded files are attached to this member.</p>
              )}
              {existingFiles.map((file) => (
                <div className="member-form-field" key={file.key}>
                  <span>{file.label}</span>
                  {file.url ? (
                    file.category === 'image' ? (
                      <a href={file.url} target="_blank" rel="noreferrer">
                        <img
                          className="member-registration__existing-image"
                          src={file.url}
                          alt={`Current ${file.label.toLowerCase()}`}
                        />
                        <span>Open full image</span>
                      </a>
                    ) : (
                      <a href={file.url} target="_blank" rel="noreferrer">Open current document</a>
                    )
                  ) : (
                    <small role="status">{file.error}</small>
                  )}
                  {file.target && (
                    <label>
                      <input type="checkbox" name="removeMemberFile" value={file.target} />
                      Remove this file
                    </label>
                  )}
                  {file.legacy && (
                    <label>
                      <input type="checkbox" name="removeKycDocument" value={file.key} />
                      Remove this legacy document
                    </label>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <label className="member-form-field member-form-field--remarks">
          <span>Internal remarks</span>
          <textarea name="internalRemarks" rows={3} defaultValue={initialValues.internalRemarks} placeholder="Add any notes for the internal review" />
        </label>

        {submitSuccess && <p className="member-registration__success" role="status">{submitSuccess}</p>}
        {submitError && <p className="member-registration__error" role="alert">{submitError}</p>}

        <div className="member-registration__actions">
          <button type="reset" className="member-registration__reset" disabled={isSubmitting}>Reset form</button>
          <button type="submit" className="member-registration__submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : initialMember ? 'Save changes' : 'Save member'}
          </button>
        </div>
      </form>

      <footer className="member-registration__footer">
        Required personal fields must be completed before saving. Sensitive identity and bank details are encrypted by the server; files are uploaded to private S3 storage.
      </footer>
    </main>
  )
}

export default MemberRegistrationPage
