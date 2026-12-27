import { useEffect, useState, type FormEvent, type HTMLInputTypeAttribute, type InputHTMLAttributes } from 'react'
import { ArrowLeft, FileText, Users } from 'lucide-react'
import { MemberUploadError, type UploadProgress, type UploadReporter } from '../services/memberUploads'
import memberService, { type MemberBranch, type MemberRegistrationAgent } from '../services/memberService'
import type { MemberRecord } from '../types'
import { notifyError, notifySuccess } from '../../../services/notifications'
import { focusField, registrationErrorField, validateRegistration, type FieldErrors } from '../memberRegistrationValidation'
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
  existingFiles?: ExistingMemberFile[]
  existingFilesLoading?: boolean
  errors?: FieldErrors
}

type DocumentUploadConfig = {
  label: string
  name: string
  accept?: string
}

function errorProps(name: string, errors: FieldErrors) {
  return errors[name] ? { 'aria-invalid': true, 'aria-describedby': 'member-error-' + name } : {}
}

function fieldError(name: string, errors: FieldErrors) {
  return errors[name] && (
    <small className="member-form-field__error" id={'member-error-' + name}>{errors[name]}</small>
  )
}

function DocumentUpload({
  errors,
  label,
  name,
  accept = 'image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf',
}: DocumentUploadConfig & { errors: FieldErrors }) {
  const [fileName, setFileName] = useState('')

  return (
    <label className="member-document-upload">
      <input
        type="file"
        name={name}
        accept={accept}
        aria-label={label}
        {...errorProps(name, errors)}
        onChange={(event) => setFileName(event.target.files?.[0]?.name ?? '')}
      />
      <span className="member-document-upload__label">{label}</span>
      <span className="member-document-upload__tile">
        <span className="member-document-upload__icon" aria-hidden="true">IMG</span>
        <strong>{fileName || 'Tap to Upload'}</strong>
        <small>{fileName ? 'File selected' : name === 'photograph' ? 'JPG, PNG or WebP allowed' : 'JPG, PNG or PDF allowed'}</small>
      </span>
      {fieldError(name, errors)}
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
  existingFiles,
  existingFilesLoading,
  errors = {},
}: FormSectionProps) {
  return (
    <section className={`member-form-section${documents ? ' member-form-section--documents' : ''}`}>
      <div className="member-form-section__heading">
        <span>{number}</span>
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      <div className="member-form-grid">
        {fields.map(({ label, name, type = 'text', required, options, placeholder, accept, inputMode, min, max, maxLength, pattern, multiline, wide }) => {
          return (
            <label className={`member-form-field${wide ? ' member-form-field--wide' : ''}`} key={name}>
              <span>{label}{required && <b aria-label="required"> *</b>}</span>
              {options ? (
                <select name={name} {...errorProps(name, errors)} required={required} defaultValue={initialValues[name] ?? ''}>
                  <option value="" disabled>Select {label.toLowerCase()}</option>
                  {options.map(({ label: optionLabel, value }) => <option key={value} value={value}>{optionLabel}</option>)}
                </select>
              ) : multiline ? (
                <textarea name={name} {...errorProps(name, errors)} maxLength={maxLength} rows={3} placeholder={placeholder} defaultValue={initialValues[name] ?? ''} />
              ) : (
                <input
                  name={name}
                  {...errorProps(name, errors)}
                  type={type}
                  required={required}
                  placeholder={placeholder}
                  defaultValue={type === 'file' ? undefined : initialValues[name] ?? ''}
                  inputMode={inputMode}
                  maxLength={maxLength}
                  pattern={pattern}
                  min={min}
                  max={max}
                  autoComplete={type === 'password' ? 'off' : undefined}
                  accept={type === 'file' ? accept : undefined}
                />
              )}
              {fieldError(name, errors)}
            </label>
          )
        })}
      </div>
      {documents && (
        <div className="member-document-repository">
          <h3>Document Repository</h3>
          <div className="member-document-repository__grid">
            {documents.map((document) => <DocumentUpload key={document.name} {...document} errors={errors} />)}
          </div>
        </div>
      )}
      {existingFiles && (
        <div className="member-document-repository">
          <h3>Existing documents</h3>
          <div className="member-document-repository__grid">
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
                    <input type="checkbox" name="removeMemberDocument" value={file.key} />
                    Remove this document
                  </label>
                )}
              </div>
            ))}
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
      { label: 'First name', name: 'firstName', maxLength: 100, required: true },
      { label: 'Last name', name: 'lastName', maxLength: 100, required: true },
      { label: 'Father / husband name', name: 'guardianName', maxLength: 150, required: true },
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
      { label: 'Email address', name: 'email', maxLength: 255, type: 'email' },
      { label: 'Address', name: 'presentAddress', maxLength: 2000, multiline: true, wide: true },
    ],
  },
  {
    number: '02',
    title: 'Member documents',
    description: 'PAN, Aadhaar, a photo and supporting files are optional.',
    fields: [
      { label: 'Aadhaar Number', name: 'aadhaarNumber', placeholder: '12-digit number', inputMode: 'numeric', maxLength: 12, pattern: '[0-9]{12}' },
      { label: 'PAN Number', name: 'panNumber', maxLength: 100, placeholder: 'e.g. ABCDE1234F' },
    ],
    documents: [
      { label: 'PAN Card', name: 'panCard' },
      { label: 'Aadhaar Card', name: 'aadhaarCard' },
      { label: 'Passport Photo', name: 'photograph', accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp' },
      { label: 'ID Proof', name: 'idProof' },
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
  onSave: (formData: FormData, report: UploadReporter) => Promise<void>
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
  const [progress, setProgress] = useState<UploadProgress | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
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
        ? { label: 'Passport photo', key: initialMember.photographReference, category: 'image', target: 'photograph_reference' }
        : null,
      initialMember.idProofReference
        ? { label: 'ID proof', key: initialMember.idProofReference, category: 'document', target: 'id_proof_reference' }
        : null,
      ...(initialMember.documentReferences ?? []).map((key, index) => ({
        label: `Member document ${index + 1}`,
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
    registeredByEmployeeId: initialRegistrationAgentId,
    presentAddress: initialMember?.presentAddress ?? '',
    panNumber: '',
  }

  function clearError(event: FormEvent<HTMLFormElement>) {
    const field = event.target
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return
    const name = field.name
    const confirmation = event.currentTarget.elements.namedItem('confirmMemberPassword')
    const matches = name === 'memberPassword' && confirmation instanceof HTMLInputElement
      && field.value !== '' && field.value === confirmation.value
    setErrors(current => {
      if (!current[name] && !(matches && current.confirmMemberPassword)) return current
      const next = { ...current }
      delete next[name]
      if (matches) delete next.confirmMemberPassword
      return next
    })
  }

  function resetForm() {
    setErrors({})
    setSelectedBranchId(initialMember?.branchId ?? '')
    setSelectedRegistrationAgentId(initialRegistrationAgentId)
    setShowMemberPassword(false)
    setShowPasswordConfirmation(false)
    setFormResetVersion(version => version + 1)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return
    const form = event.currentTarget
    const problems = validateRegistration(form)
    setErrors(problems)
    const first = Object.keys(problems)[0]
    if (first) {
      focusField(form, first)
      return
    }
    const formData = new FormData(form)
    setIsSubmitting(true)
    try {
      await onSave(formData, setProgress)
      notifySuccess(initialMember
        ? 'Member profile updated.'
        : 'Member registration completed successfully.')
      if (!initialMember) {
        setHasSavedNewMember(true)
        resetForm()
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save this member.'
      const field = error instanceof MemberUploadError ? error.field : registrationErrorField(message)
      const control = field && form.elements.namedItem(field)
      if (field && control instanceof HTMLElement && !control.matches(':disabled')) {
        setErrors({ [field]: message })
        focusField(form, field)
      } else {
        notifyError(message)
      }
    } finally {
      setProgress(null)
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

      <form key={formResetVersion} className="member-registration__form" noValidate
        onSubmit={handleSubmit} onChange={clearError} onReset={resetForm}>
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
            {branches.length > 0 ? (
              <label className="member-form-field">
                <span>Branch</span>
                <select
                  name="registrationBranch"
                  {...errorProps('registrationBranch', errors)}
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
                {fieldError('registrationBranch', errors)}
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
                {...errorProps('registeredByEmployeeId', errors)}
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
              {fieldError('registeredByEmployeeId', errors)}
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
            errors={errors}
            existingFiles={section.documents && initialMember ? existingFiles : undefined}
            existingFilesLoading={section.documents ? existingFilesLoading : undefined}
          />
        ))}

        <section className="member-form-section">
          <div className="member-form-section__heading">
            <span>03</span>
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
                  {...errorProps('memberPassword', errors)}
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
              {fieldError('memberPassword', errors)}
            </div>
            <div className="member-form-field">
              <label htmlFor="confirm-member-password">Confirm password{!initialMember && <b aria-label="required"> *</b>}</label>
              <div className="member-password-input">
                <input
                  id="confirm-member-password"
                  name="confirmMemberPassword"
                  {...errorProps('confirmMemberPassword', errors)}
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
              {fieldError('confirmMemberPassword', errors)}
            </div>
          </div>
        </section>

        {progress !== null && (
          <div className="member-upload-progress" role="status">
            <span>{progress === 'preparing' ? 'Preparing files…' : progress === 100 ? 'Files uploaded · Saving member…' : 'Uploading files…'}</span>
            {typeof progress === 'number' && <strong>{progress}%</strong>}
            <progress aria-label="File upload" max={100} value={progress === 'preparing' ? undefined : progress} />
          </div>
        )}
        <div className="member-registration__actions">
          <button type="reset" className="member-registration__reset" disabled={isSubmitting}>Reset form</button>
          <button type="submit" className="member-registration__submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : initialMember ? 'Save changes' : 'Save member'}
          </button>
        </div>
      </form>

      <footer className="member-registration__footer">
        Files upload to private storage only when you save.
      </footer>
    </main>
  )
}

export default MemberRegistrationPage
