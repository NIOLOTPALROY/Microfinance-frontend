import { useState, type FormEvent, type HTMLInputTypeAttribute, type InputHTMLAttributes } from 'react'
import { ArrowLeft, FileText } from 'lucide-react'
import type { MemberDocument, MemberDocumentKind, MemberRecord } from '../types'
import '../styles/member-registration.css'

type FieldConfig = {
  label: string
  name: string
  type?: HTMLInputTypeAttribute
  required?: boolean
  options?: string[]
  placeholder?: string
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
  initialDocuments?: MemberRecord['documents']
  addressFields?: AddressLookupFields
  onAddressFieldChange?: (field: AddressLookupField, value: string) => void
  pinLookupMessage?: string
}

type DocumentUploadConfig = {
  label: string
  name: MemberDocumentKind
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

function DocumentUpload({ label, name, initialFileName }: DocumentUploadConfig & { initialFileName?: string }) {
  const [fileName, setFileName] = useState(initialFileName ?? '')

  return (
    <label className="member-document-upload">
      <input
        type="file"
        name={name}
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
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
  initialDocuments,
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
        {fields.map(({ label, name, type = 'text', required, options, placeholder, inputMode, min, max, maxLength, pattern, multiline, wide }) => {
          const isAddressField = isAddressLookupField(name)

          return (
            <label className={`member-form-field${wide ? ' member-form-field--wide' : ''}`} key={name}>
              <span>{label}{required && <b aria-label="required"> *</b>}</span>
              {options ? (
                <select name={name} required={required} defaultValue={initialValues[name] ?? ''}>
                  <option value="" disabled>Select {label.toLowerCase()}</option>
                  {options.map((option) => <option key={option} value={option}>{option}</option>)}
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
                  accept={type === 'file' ? '.pdf,.jpg,.jpeg,.png' : undefined}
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
            {documents.map((document) => (
              <DocumentUpload key={document.name} {...document} initialFileName={initialDocuments?.[document.name]?.name} />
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
      { label: 'First name', name: 'firstName', required: true },
      { label: 'Last name', name: 'lastName', required: true },
      { label: 'Father / husband name', name: 'guardianName', required: true },
      { label: 'Date of birth', name: 'dateOfBirth', type: 'date', required: true },
      { label: 'Gender', name: 'gender', options: ['Female', 'Male', 'Other'], required: true },
      { label: 'Marital status', name: 'maritalStatus', options: ['Single', 'Married', 'Widowed', 'Divorced', 'Other'] },
      { label: 'Mobile number', name: 'mobileNumber', type: 'tel', required: true },
      { label: 'Alternate mobile number', name: 'alternateMobile', type: 'tel' },
      { label: 'Email address', name: 'email', type: 'email' },
      { label: 'Photograph', name: 'photograph', type: 'file' },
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
      { label: 'Residence type', name: 'residenceType', options: ['Own', 'Rented', 'Other'] },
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
      { label: 'Profile Photo', name: 'profilePhoto' },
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
      { label: 'Account type', name: 'accountType', options: ['Savings', 'Current', 'Other'] },
      { label: 'Passbook / cancelled cheque', name: 'bankDocument', type: 'file' },
      { label: 'Bank verification status', name: 'bankVerification', options: ['Pending', 'Verified', 'Requires review'] },
    ],
  },
  {
    number: '06',
    title: 'Internal office',
    fields: [
      { label: 'Created by', name: 'createdBy' },
      { label: 'Created date', name: 'createdAt', type: 'date' },
    ],
  },
]

type MemberRegistrationPageProps = {
  initialMember?: MemberRecord | null
  memberId: string
  onBack: () => void
  onSave: (member: MemberRecord) => void
}

function getTodayDate() {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function readDocument(file: File): Promise<MemberDocument> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Selected file could not be read as an image.'))
        return
      }
      resolve({ name: file.name, type: file.type, dataUrl: reader.result })
    }
    reader.onerror = () => reject(new Error('Selected file could not be read. Please choose it again.'))
    reader.readAsDataURL(file)
  })
}

function MemberRegistrationPage({ initialMember, memberId, onBack, onSave }: MemberRegistrationPageProps) {
  const [addressFields, setAddressFields] = useState<AddressLookupFields>(() => ({
    villageTown: initialMember?.villageTown ?? '',
    postOffice: initialMember?.postOffice ?? '',
    district: initialMember?.district ?? '',
    state: initialMember?.state ?? '',
    pinCode: initialMember?.pinCode ?? '',
  }))
  const [pinLookupMessage, setPinLookupMessage] = useState('')
  const [documentError, setDocumentError] = useState('')
  const initialValues: Record<string, string> = {
    firstName: initialMember?.firstName ?? '',
    lastName: initialMember?.lastName ?? '',
    guardianName: initialMember?.guardianName ?? '',
    dateOfBirth: initialMember?.dateOfBirth ?? '',
    gender: initialMember?.gender ?? '',
    mobileNumber: initialMember?.mobileNumber ?? '',
    email: initialMember?.email ?? '',
    registrationDate: initialMember?.registrationDate ?? getTodayDate(),
    createdBy: initialMember?.createdBy ?? '',
    createdAt: initialMember?.createdAt ?? getTodayDate(),
    maritalStatus: initialMember?.maritalStatus ?? '',
    alternateMobile: initialMember?.alternateMobile ?? '',
    registrationBranch: initialMember?.branchName ?? '',
    villageTown: initialMember?.villageTown ?? '',
    postOffice: initialMember?.postOffice ?? '',
    policeStation: initialMember?.policeStation ?? '',
    localBody: initialMember?.localBody ?? '',
    district: initialMember?.district ?? '',
    state: initialMember?.state ?? '',
    pinCode: initialMember?.pinCode ?? '',
    residenceType: initialMember?.residenceType ?? '',
    yearsAtAddress: initialMember?.yearsAtAddress ?? '',
    presentAddress: initialMember?.presentAddress ?? '',
    aadhaarNumber: initialMember?.aadhaarNumber ?? '',
    panNumber: initialMember?.panNumber ?? '',
    voterId: initialMember?.voterId ?? '',
    nrlmId: initialMember?.nrlmId ?? '',
    nomineeName: initialMember?.nomineeName ?? '',
    nomineeMobile: initialMember?.nomineeMobile ?? '',
    nomineeAddress: initialMember?.nomineeAddress ?? '',
    accountHolder: initialMember?.accountHolder ?? '',
    bankName: initialMember?.bankName ?? '',
    accountNumber: initialMember?.accountNumber ?? '',
    ifscCode: initialMember?.ifscCode ?? '',
    accountType: initialMember?.accountType ?? '',
    bankVerification: initialMember?.bankVerification ?? '',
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
    const formData = new FormData(event.currentTarget)
    const getValue = (name: string) => String(formData.get(name) ?? '').trim()
    const documents: MemberRecord['documents'] = { ...initialMember?.documents }
    const documentFields: MemberDocumentKind[] = [
      'photograph',
      'profilePhoto',
      'signature',
      'addressProof',
      'idProof',
      'bankDocument',
    ]
    try {
      await Promise.all(documentFields.map(async (name) => {
        const file = formData.get(name)
        if (file instanceof File && file.size > 0) documents[name] = await readDocument(file)
      }))
    } catch (error) {
      setDocumentError(error instanceof Error ? error.message : 'Unable to read the selected document.')
      return
    }
    setDocumentError('')
    onSave({
      id: initialMember?.id ?? memberId,
      firstName: getValue('firstName'),
      lastName: getValue('lastName'),
      guardianName: getValue('guardianName'),
      dateOfBirth: getValue('dateOfBirth'),
      gender: getValue('gender'),
      mobileNumber: getValue('mobileNumber'),
      email: getValue('email'),
      registrationDate: getValue('registrationDate') || getTodayDate(),
      createdBy: getValue('createdBy'),
      createdAt: getValue('createdAt') || getTodayDate(),
      maritalStatus: getValue('maritalStatus'),
      alternateMobile: getValue('alternateMobile'),
      branchName: getValue('registrationBranch') || initialMember?.branchName || '',
      status: initialMember?.status ?? 'Draft',
      villageTown: getValue('villageTown'),
      postOffice: getValue('postOffice'),
      policeStation: getValue('policeStation'),
      localBody: getValue('localBody'),
      district: getValue('district'),
      state: getValue('state'),
      pinCode: getValue('pinCode'),
      residenceType: getValue('residenceType'),
      yearsAtAddress: getValue('yearsAtAddress'),
      presentAddress: getValue('presentAddress'),
      aadhaarNumber: getValue('aadhaarNumber'),
      panNumber: getValue('panNumber'),
      voterId: getValue('voterId'),
      nrlmId: getValue('nrlmId'),
      nomineeName: getValue('nomineeName'),
      nomineeMobile: getValue('nomineeMobile'),
      nomineeAddress: getValue('nomineeAddress'),
      accountHolder: getValue('accountHolder'),
      bankName: getValue('bankName'),
      accountNumber: getValue('accountNumber'),
      ifscCode: getValue('ifscCode'),
      accountType: getValue('accountType'),
      bankVerification: getValue('bankVerification'),
      internalRemarks: getValue('internalRemarks'),
      documents,
    })
  }

  return (
    <main className="member-registration">
      <div className="member-registration__topline">
        <button className="member-registration__back" type="button" onClick={onBack}>
          <ArrowLeft size={17} /> Back to member list
        </button>
        <span className="member-registration__office-label"><FileText size={15} /> Member ID · {memberId}</span>
        <span className="member-registration__required">* Required fields</span>
      </div>

      <form className="member-registration__form" onSubmit={handleSubmit}>
        <section className="member-form-section member-form-section--office">
          <div className="member-form-section__heading">
            <span>00</span>
            <div>
              <h2>Registration details</h2>
              <p>Member ID, registration date and branch.</p>
            </div>
          </div>
          <div className="member-form-grid">
            <label className="member-form-field">
              <span>Member ID</span>
              <input value={memberId} readOnly />
            </label>
            <label className="member-form-field">
              <span>Registration date</span>
              <input name="registrationDate" type="date" defaultValue={initialValues.registrationDate} />
            </label>
            <label className="member-form-field">
              <span>Branch name</span>
              <select name="registrationBranch" defaultValue={initialValues.registrationBranch}>
                <option value="" disabled>Select branch</option>
                <option>Main Branch</option><option>North Branch</option><option>South Branch</option><option>East Branch</option>
              </select>
            </label>
          </div>
        </section>

        {sections.map((section) => (
          <FormSection
            key={section.number}
            {...section}
            initialValues={initialValues}
            initialDocuments={initialMember?.documents}
            addressFields={addressFields}
            onAddressFieldChange={handleAddressFieldChange}
            pinLookupMessage={pinLookupMessage}
          />
        ))}

        {documentError && <p className="member-registration__error" role="alert">{documentError}</p>}

        <label className="member-form-field member-form-field--remarks">
          <span>Internal remarks</span>
          <textarea name="internalRemarks" rows={3} placeholder="Add any notes for the internal review" />
        </label>

        <div className="member-registration__actions">
          <button type="reset" className="member-registration__reset">Reset form</button>
          <button type="submit" className="member-registration__submit">{initialMember ? 'Save changes' : 'Save member'}</button>
        </div>
      </form>

      <footer className="member-registration__footer">
        Required personal fields must be completed before saving. Identity documents and bank details should only be collected where lawful and necessary.
      </footer>
    </main>
  )
}

export default MemberRegistrationPage
