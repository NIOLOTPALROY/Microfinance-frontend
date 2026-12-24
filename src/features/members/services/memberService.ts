import axios from 'axios'
import apiClient from '../../../services/apiClient'
import type { MemberRecord } from '../types'

export type MemberBranch = {
  id: string
  name: string
  is_default: boolean
  is_active: boolean
}

export type MemberRegistrationAgent = {
  id: string
  employee_number: string
  first_name: string
  last_name: string
}

export type MemberPage = {
  members: MemberSearchResult[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export type MemberSearchResult = {
  id: string
  memberNumber: string
  firstName: string
  lastName: string
  mobileNumber: string
  registrationDate: string
  status: string
  branchName: string
  registeredByEmployeeName?: string
  registeredByEmployeeNumber?: string
}

type MemberApiRecord = {
  id: string
  member_number: string
  first_name: string
  last_name: string
  father_or_husband_name: string
  date_of_birth: string
  gender: string
  marital_status?: string | null
  mobile_number: string
  alternate_mobile_number?: string | null
  email?: string | null
  photograph_reference?: string | null
  registration_date?: string | null
  registration_status?: string | null
  member_status?: string | null
  registered_by_employee_id?: string | null
  registered_by_employee_name?: string | null
  registered_by_employee_number?: string | null
  branch_id?: string
  branch_name?: string
  village_town?: string | null
  post_office?: string | null
  police_station?: string | null
  gram_panchayat_municipality?: string | null
  district?: string | null
  state?: string | null
  pin_code?: string | null
  residence_type?: string | null
  years_at_current_address?: number | string | null
  present_address?: string | null
  identity_proof_type?: string | null
  identity_proof_number_masked?: string | null
  nrlm_id_masked?: string | null
  pan_masked?: string | null
  voter_id_masked?: string | null
  kyc_document_references?: string[]
  signature_reference?: string | null
  address_proof_file_reference?: string | null
  id_proof_reference?: string | null
  nominee_full_name?: string | null
  nominee_mobile_number?: string | null
  nominee_address?: string | null
  account_holder_name?: string | null
  bank_name?: string | null
  bank_account_number_masked?: string | null
  ifsc_code?: string | null
  bank_account_type?: string | null
  bank_document_reference?: string | null
  bank_verification_status?: string | null
  internal_remarks?: string | null
}

type MemberPayload = {
  first_name: string
  last_name: string
  father_or_husband_name: string
  date_of_birth: string
  gender: string
  mobile_number: string
  marital_status?: string | null
  alternate_mobile_number?: string | null
  email?: string | null
  photograph_reference?: string | null
  registration_date?: string
  registration_status?: string
  member_status?: string
  registered_by_employee_id?: string | null
  branch_id?: string
  village_town?: string | null
  post_office?: string | null
  police_station?: string | null
  gram_panchayat_municipality?: string | null
  district?: string | null
  state?: string | null
  pin_code?: string | null
  residence_type?: string | null
  years_at_current_address?: number | null
  present_address?: string | null
  identity_proof_type?: string | null
  identity_proof_number?: string
  nrlm_id?: string
  pan?: string
  voter_id?: string
  address_proof_type?: string | null
  address_proof_reference?: string | null
  signature_reference?: string | null
  address_proof_file_reference?: string | null
  id_proof_reference?: string | null
  kyc_document_references?: string[]
  nominee_full_name?: string | null
  nominee_mobile_number?: string | null
  nominee_address?: string | null
  account_holder_name?: string | null
  bank_name?: string | null
  bank_account_number?: string
  ifsc_code?: string | null
  bank_account_type?: string | null
  bank_document_reference?: string | null
  bank_verification_status?: string
  initial_password?: string
  new_password?: string
  internal_remarks?: string | null
}

type MemberFileUploadResponse = {
  method: 'POST'
  file_field: 'file'
  key: string
  url: string
  fields: Record<string, string>
}

type MemberListResponse = {
  data: Array<{
    id: string
    member_number: string
    first_name: string
    last_name: string
    mobile_number: string
    registration_date: string | null
    status: string
    branch_name: string
    registered_by_employee_name: string | null
    registered_by_employee_number: string | null
  }>
  page: number
  limit: number
  total: number
  total_pages: number
}

type MemberSearchResponse = MemberListResponse

function mapMemberSummary(member: MemberListResponse['data'][number]): MemberSearchResult {
  return {
    id: member.id,
    memberNumber: member.member_number,
    firstName: member.first_name,
    lastName: member.last_name,
    mobileNumber: member.mobile_number,
    registrationDate: member.registration_date ?? '',
    status: member.status.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
    branchName: member.branch_name,
    registeredByEmployeeName: member.registered_by_employee_name ?? '',
    registeredByEmployeeNumber: member.registered_by_employee_number ?? '',
  }
}

function mapMember(member: MemberApiRecord): MemberRecord {
  const status = member.registration_status || member.member_status || 'draft'
  return {
    id: member.id,
    memberNumber: member.member_number,
    firstName: member.first_name,
    lastName: member.last_name,
    guardianName: member.father_or_husband_name,
    dateOfBirth: member.date_of_birth,
    gender: member.gender,
    maritalStatus: member.marital_status ?? '',
    mobileNumber: member.mobile_number,
    alternateMobileNumber: member.alternate_mobile_number ?? '',
    email: member.email ?? '',
    photographReference: member.photograph_reference ?? null,
    registrationDate: member.registration_date ?? '',
    branchId: member.branch_id,
    branchName: member.branch_name ?? '',
    registeredByEmployeeId: member.registered_by_employee_id ?? '',
    registeredByEmployeeName: member.registered_by_employee_name ?? '',
    registeredByEmployeeNumber: member.registered_by_employee_number ?? '',
    status: status.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
    villageTown: member.village_town ?? '',
    postOffice: member.post_office ?? '',
    policeStation: member.police_station ?? '',
    localBody: member.gram_panchayat_municipality ?? '',
    district: member.district ?? '',
    state: member.state ?? '',
    pinCode: member.pin_code ?? '',
    residenceType: member.residence_type ?? '',
    yearsAtAddress: member.years_at_current_address?.toString() ?? '',
    presentAddress: member.present_address ?? '',
    identityProofType: member.identity_proof_type ?? '',
    identityProofNumberMasked: member.identity_proof_number_masked ?? '',
    nrlmIdMasked: member.nrlm_id_masked ?? '',
    panMasked: member.pan_masked ?? '',
    voterIdMasked: member.voter_id_masked ?? '',
    kycDocumentReferences: [...new Set(member.kyc_document_references ?? [])],
    signatureReference: member.signature_reference ?? null,
    addressProofFileReference: member.address_proof_file_reference ?? null,
    idProofReference: member.id_proof_reference ?? null,
    nomineeName: member.nominee_full_name ?? '',
    nomineeMobile: member.nominee_mobile_number ?? '',
    nomineeAddress: member.nominee_address ?? '',
    accountHolder: member.account_holder_name ?? '',
    bankName: member.bank_name ?? '',
    bankAccountNumberMasked: member.bank_account_number_masked ?? '',
    ifscCode: member.ifsc_code ?? '',
    accountType: member.bank_account_type ?? '',
    bankDocumentReference: member.bank_document_reference ?? '',
    bankVerification: member.bank_verification_status ?? '',
    internalRemarks: member.internal_remarks ?? '',
  }
}

function getValue(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

function optionalValue(formData: FormData, name: string): string | null {
  return getValue(formData, name) || null
}

function getFile(formData: FormData, name: string): File | null {
  const value = formData.get(name)
  return value instanceof File && value.size > 0 ? value : null
}

async function uploadMemberFile(file: File, category: 'image' | 'document'): Promise<string> {
  const { data: upload } = await apiClient.post<MemberFileUploadResponse>('/members/files/upload', {
    category,
    content_type: file.type,
    content_length: file.size,
  })

  const body = new FormData()
  for (const [name, value] of Object.entries(upload.fields)) {
    body.append(name, value)
  }
  body.append(upload.file_field, file)

  const response = await fetch(upload.url, { method: upload.method, body })
  if (!response.ok) {
    throw new Error(`The file upload failed (HTTP ${response.status}). Check the S3 bucket CORS settings and try again.`)
  }
  return upload.key
}

async function buildPayload(
  formData: FormData,
  existingMember?: MemberRecord,
): Promise<MemberPayload> {
  const payload: MemberPayload = {
    first_name: getValue(formData, 'firstName'),
    last_name: getValue(formData, 'lastName'),
    father_or_husband_name: getValue(formData, 'guardianName'),
    date_of_birth: getValue(formData, 'dateOfBirth'),
    gender: getValue(formData, 'gender'),
    mobile_number: getValue(formData, 'mobileNumber'),
    marital_status: optionalValue(formData, 'maritalStatus'),
    alternate_mobile_number: optionalValue(formData, 'alternateMobile'),
    email: optionalValue(formData, 'email'),
    village_town: optionalValue(formData, 'villageTown'),
    post_office: optionalValue(formData, 'postOffice'),
    police_station: optionalValue(formData, 'policeStation'),
    gram_panchayat_municipality: optionalValue(formData, 'localBody'),
    district: optionalValue(formData, 'district'),
    state: optionalValue(formData, 'state'),
    pin_code: optionalValue(formData, 'pinCode'),
    residence_type: optionalValue(formData, 'residenceType'),
    present_address: optionalValue(formData, 'presentAddress'),
    nominee_full_name: optionalValue(formData, 'nomineeName'),
    nominee_mobile_number: optionalValue(formData, 'nomineeMobile'),
    nominee_address: optionalValue(formData, 'nomineeAddress'),
    account_holder_name: optionalValue(formData, 'accountHolder'),
    bank_name: optionalValue(formData, 'bankName'),
    ifsc_code: optionalValue(formData, 'ifscCode'),
    bank_account_type: optionalValue(formData, 'accountType'),
    internal_remarks: optionalValue(formData, 'internalRemarks'),
  }
  const fieldsNotShownInRegistrationForm = [
    ['villageTown', 'village_town'],
    ['postOffice', 'post_office'],
    ['policeStation', 'police_station'],
    ['localBody', 'gram_panchayat_municipality'],
    ['district', 'district'],
    ['state', 'state'],
    ['pinCode', 'pin_code'],
    ['residenceType', 'residence_type'],
    ['nomineeName', 'nominee_full_name'],
    ['nomineeMobile', 'nominee_mobile_number'],
    ['nomineeAddress', 'nominee_address'],
    ['accountHolder', 'account_holder_name'],
    ['bankName', 'bank_name'],
    ['ifscCode', 'ifsc_code'],
    ['accountType', 'bank_account_type'],
    ['internalRemarks', 'internal_remarks'],
  ] as const
  for (const [formField, payloadField] of fieldsNotShownInRegistrationForm) {
    if (existingMember && !formData.has(formField)) delete payload[payloadField]
  }
  const memberPassword = getValue(formData, 'memberPassword')
  if (memberPassword) {
    if (existingMember) payload.new_password = memberPassword
    else payload.initial_password = memberPassword
  }
  const registrationDate = getValue(formData, 'registrationDate')
  if (registrationDate) payload.registration_date = registrationDate

  const registeredByEmployeeId = getValue(formData, 'registeredByEmployeeId')
  if (!existingMember || registeredByEmployeeId !== (existingMember.registeredByEmployeeId ?? '')) {
    payload.registered_by_employee_id = registeredByEmployeeId || null
  }

  if (formData.has('yearsAtAddress') || !existingMember) {
    const yearsAtAddress = getValue(formData, 'yearsAtAddress')
    payload.years_at_current_address = yearsAtAddress ? Number(yearsAtAddress) : null
  }

  const branchId = getValue(formData, 'registrationBranch')
  if (branchId && branchId !== existingMember?.branchId) {
    payload.branch_id = branchId
  }

  if (!existingMember) {
    payload.registration_status = 'draft'
    payload.member_status = 'draft'
    payload.bank_verification_status = getValue(formData, 'bankVerification') || 'pending'
  } else {
    const bankVerification = getValue(formData, 'bankVerification')
    if (bankVerification) payload.bank_verification_status = bankVerification
  }

  const aadhaarNumber = getValue(formData, 'aadhaarNumber')
  const nrlmId = getValue(formData, 'nrlmId')
  const pan = getValue(formData, 'panNumber')
  const voterId = getValue(formData, 'voterId')
  if (aadhaarNumber) {
    payload.identity_proof_type = 'aadhaar'
    payload.identity_proof_number = aadhaarNumber
  } else if (pan || voterId) {
    payload.identity_proof_type = pan ? 'pan' : 'voter_id'
  } else if (!existingMember) {
    payload.identity_proof_type = null
  }
  if (nrlmId) payload.nrlm_id = nrlmId
  if (pan) payload.pan = pan
  if (voterId) payload.voter_id = voterId
  if (!existingMember) {
    if (!nrlmId) payload.nrlm_id = ''
    if (!pan) payload.pan = ''
    if (!voterId) payload.voter_id = ''
    if (!aadhaarNumber) payload.identity_proof_number = ''
  }

  const files = [
    { field: 'photograph', category: 'image' as const, target: 'photograph_reference' as const },
    { field: 'signature', category: 'document' as const, target: 'signature_reference' as const },
    { field: 'addressProof', category: 'document' as const, target: 'address_proof_file_reference' as const },
    { field: 'idProof', category: 'document' as const, target: 'id_proof_reference' as const },
    { field: 'bankDocument', category: 'document' as const, target: 'bank_document_reference' as const },
  ]
  type FileTarget = typeof files[number]['target']
  const previousReference = (target: FileTarget): string | undefined => {
    if (!existingMember) return undefined
    switch (target) {
      case 'photograph_reference':
        return existingMember.photographReference ?? undefined
      case 'signature_reference':
        return existingMember.signatureReference ?? undefined
      case 'address_proof_file_reference':
        return existingMember.addressProofFileReference ?? undefined
      case 'id_proof_reference':
        return existingMember.idProofReference ?? undefined
      case 'bank_document_reference':
        return existingMember.bankDocumentReference || undefined
    }
  }
  const replacedLegacyReferences = new Set<string>()
  const uploadedKycDocumentReferences: string[] = []
  for (const fileConfig of files) {
    const file = getFile(formData, fileConfig.field)
    if (!file) continue

    const previousKey = previousReference(fileConfig.target)
    if (previousKey && existingMember?.kycDocumentReferences?.includes(previousKey)) {
      replacedLegacyReferences.add(previousKey)
    }

    const key = await uploadMemberFile(file, fileConfig.category)
    if (fileConfig.target === 'photograph_reference') {
      payload.photograph_reference = key
    } else if (fileConfig.target === 'address_proof_file_reference') {
      payload.address_proof_type = 'supporting_document'
      payload.address_proof_file_reference = key
      payload.address_proof_reference = key
    } else {
      payload[fileConfig.target] = key
    }
  }
  for (const field of ['panCard', 'aadhaarCard']) {
    const file = getFile(formData, field)
    if (file) uploadedKycDocumentReferences.push(await uploadMemberFile(file, 'document'))
  }

  if (existingMember) {
    const removedTargets = new Set(
      formData
        .getAll('removeMemberFile')
        .filter((value): value is FileTarget => (
          typeof value === 'string' &&
          files.some((fileConfig) => fileConfig.target === value)
        )),
    )
    for (const target of removedTargets) {
      const fileConfig = files.find((candidate) => candidate.target === target)
      if (!fileConfig || getFile(formData, fileConfig.field)) continue
      const previousKey = previousReference(target)
      if (!previousKey) continue
      if (existingMember.kycDocumentReferences?.includes(previousKey)) {
        replacedLegacyReferences.add(previousKey)
      }

      switch (target) {
        case 'photograph_reference':
          payload.photograph_reference = null
          break
        case 'signature_reference':
          payload.signature_reference = null
          break
        case 'address_proof_file_reference':
          payload.address_proof_file_reference = null
          payload.address_proof_reference = null
          payload.address_proof_type = null
          break
        case 'id_proof_reference':
          payload.id_proof_reference = null
          break
        case 'bank_document_reference':
          payload.bank_document_reference = null
          break
      }
    }
  }

  if (existingMember) {
    const removedLegacyFiles = new Set([
      ...replacedLegacyReferences,
      ...formData
        .getAll('removeKycDocument')
        .filter((value): value is string => typeof value === 'string'),
    ])
    const retainedReferences = (existingMember.kycDocumentReferences ?? [])
      .filter((key) => !removedLegacyFiles.has(key))
    if (removedLegacyFiles.size || uploadedKycDocumentReferences.length) {
      payload.kyc_document_references = [...new Set([...retainedReferences, ...uploadedKycDocumentReferences])]
    }
  } else if (uploadedKycDocumentReferences.length) {
    payload.kyc_document_references = uploadedKycDocumentReferences
  }

  const bankAccountNumber = getValue(formData, 'accountNumber')
  if (bankAccountNumber) payload.bank_account_number = bankAccountNumber
  else if (!existingMember) payload.bank_account_number = ''

  return payload
}

function apiError(error: unknown): Error {
  if (axios.isAxiosError<{ error?: unknown }>(error)) {
    if (typeof error.response?.data?.error === 'string') {
      return new Error(error.response.data.error)
    }
  }
  if (error instanceof Error) return error
  return new Error('The member request failed. Please try again.')
}

const memberService = {
  async searchMembers(page: number, limit: number, query: string, signal?: AbortSignal): Promise<{
    members: MemberSearchResult[]
    page: number
    limit: number
    total: number
    totalPages: number
  }> {
    try {
      const { data } = await apiClient.post<MemberSearchResponse>(
        '/members/search',
        { page, limit, ...(query ? { q: query } : {}) },
        { signal },
      )
      return {
        members: data.data.map(mapMemberSummary),
        page: data.page,
        limit: data.limit,
        total: data.total,
        totalPages: data.total_pages,
      }
    } catch (error) {
      throw apiError(error)
    }
  },

  async listMembers(page: number, limit = 20, signal?: AbortSignal): Promise<MemberPage> {
    try {
      const { data } = await apiClient.get<MemberListResponse>('/members', {
        params: { page, limit },
        signal,
      })
      return {
        members: data.data.map(mapMemberSummary),
        page: data.page,
        limit: data.limit,
        total: data.total,
        totalPages: data.total_pages,
      }
    } catch (error) {
      throw apiError(error)
    }
  },

  async listBranches(signal?: AbortSignal): Promise<MemberBranch[]> {
    try {
      const { data } = await apiClient.get<{ data: MemberBranch[] }>('/branches', { signal })
      return data.data
    } catch (error) {
      throw apiError(error)
    }
  },

  async listRegistrationAgents(signal?: AbortSignal): Promise<MemberRegistrationAgent[]> {
    try {
      const { data } = await apiClient.get<{ data: MemberRegistrationAgent[] }>(
        '/members/registration-agents',
        { signal },
      )
      return data.data
    } catch (error) {
      throw apiError(error)
    }
  },

  async getMember(id: string, signal?: AbortSignal): Promise<MemberRecord> {
    try {
      const { data } = await apiClient.get<{ member: MemberApiRecord }>(
        `/members/${encodeURIComponent(id)}`,
        { signal },
      )
      return mapMember(data.member)
    } catch (error) {
      throw apiError(error)
    }
  },

  async createMember(formData: FormData): Promise<MemberRecord> {
    try {
      const payload = await buildPayload(formData)
      const { data } = await apiClient.post<{ member: MemberApiRecord }>('/members', payload)
      return mapMember(data.member)
    } catch (error) {
      throw apiError(error)
    }
  },

  async updateMember(id: string, formData: FormData, existingMember: MemberRecord): Promise<MemberRecord> {
    try {
      const payload = await buildPayload(formData, existingMember)
      const { data } = await apiClient.patch<{ member: MemberApiRecord }>(
        `/members/${encodeURIComponent(id)}`,
        payload,
      )
      return mapMember(data.member)
    } catch (error) {
      throw apiError(error)
    }
  },

  async deleteMember(id: string): Promise<void> {
    try {
      await apiClient.delete(`/members/${encodeURIComponent(id)}`)
    } catch (error) {
      throw apiError(error)
    }
  },

  async getMemberFileUrl(memberId: string, key: string, inline = false): Promise<string> {
    try {
      const response = await apiClient.get<{ url: string; expires_in: number }>(
        `/members/${encodeURIComponent(memberId)}/files/download`,
        { params: { key, ...(inline ? { inline: true } : {}) } },
      )
      return response.data.url
    } catch (error) {
      throw apiError(error)
    }
  },
}

export default memberService
