import axios from 'axios'
import apiClient from '../../../services/apiClient'
import { uploadMemberFiles, type UploadReporter } from './memberUploads'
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
  status?: string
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
  present_address?: string | null
  identity_proof_type?: string | null
  identity_proof_number_masked?: string | null
  pan_masked?: string | null
  kyc_document_references?: string[]
  id_proof_reference?: string | null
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
  registered_by_employee_id?: string | null
  branch_id?: string
  present_address?: string | null
  identity_proof_type?: string | null
  identity_proof_number?: string | null
  pan?: string
  id_proof_reference?: string | null
  kyc_document_references?: string[]
  initial_password?: string
  new_password?: string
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
  const status = member.status || member.member_status || member.registration_status || '—'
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
    presentAddress: member.present_address ?? '',
    identityProofType: member.identity_proof_type ?? '',
    identityProofNumberMasked: member.identity_proof_number_masked ?? '',
    panMasked: member.pan_masked ?? '',
    documentReferences: [...new Set(member.kyc_document_references ?? [])],
    idProofReference: member.id_proof_reference ?? null,
  }
}

function getValue(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === 'string' ? value.trim() : ''
}

function optionalValue(formData: FormData, name: string): string | null {
  return getValue(formData, name) || null
}

async function buildPayload(
  formData: FormData,
  report: UploadReporter,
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
    present_address: optionalValue(formData, 'presentAddress'),
  }

  const memberPassword = getValue(formData, 'memberPassword')
  if (memberPassword) {
    if (existingMember) payload.new_password = memberPassword
    else payload.initial_password = memberPassword
  }

  const registeredByEmployeeId = getValue(formData, 'registeredByEmployeeId')
  if (!existingMember || registeredByEmployeeId !== (existingMember.registeredByEmployeeId ?? '')) {
    payload.registered_by_employee_id = registeredByEmployeeId || null
  }

  const branchId = getValue(formData, 'registrationBranch')
  if (branchId && branchId !== existingMember?.branchId) {
    payload.branch_id = branchId
  }

  const aadhaarNumber = getValue(formData, 'aadhaarNumber')
  const pan = getValue(formData, 'panNumber')
  if (aadhaarNumber) {
    payload.identity_proof_type = 'aadhaar'
    payload.identity_proof_number = aadhaarNumber
  } else if (pan) {
    payload.identity_proof_type = 'pan'
  } else if (!existingMember) {
    payload.identity_proof_type = null
  }
  if (pan) payload.pan = pan

  const uploaded = await uploadMemberFiles(formData, report)
  const files = [
    { field: 'photograph', target: 'photograph_reference' as const },
    { field: 'idProof', target: 'id_proof_reference' as const },
  ]
  type FileTarget = typeof files[number]['target']
  const previousReference = (target: FileTarget): string | undefined => {
    if (!existingMember) return undefined
    return target === 'photograph_reference'
      ? existingMember.photographReference ?? undefined
      : existingMember.idProofReference ?? undefined
  }
  const replacedDocumentReferences = new Set<string>()
  const uploadedDocumentReferences: string[] = []
  for (const fileConfig of files) {
    const key = uploaded.get(fileConfig.field)
    if (!key) continue

    const previousKey = previousReference(fileConfig.target)
    if (previousKey && existingMember?.documentReferences?.includes(previousKey)) {
      replacedDocumentReferences.add(previousKey)
    }

    payload[fileConfig.target] = key
  }
  for (const field of ['panCard', 'aadhaarCard']) {
    const key = uploaded.get(field)
    if (key) uploadedDocumentReferences.push(key)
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
      if (!fileConfig || uploaded.has(fileConfig.field)) continue
      const previousKey = previousReference(target)
      if (!previousKey) continue
      if (existingMember.documentReferences?.includes(previousKey)) {
        replacedDocumentReferences.add(previousKey)
      }
      payload[target] = null
    }
  }

  if (existingMember) {
    const removedLegacyFiles = new Set([
      ...replacedDocumentReferences,
      ...formData
        .getAll('removeMemberDocument')
        .filter((value): value is string => typeof value === 'string'),
    ])
    const retainedReferences = (existingMember.documentReferences ?? [])
      .filter((key) => !removedLegacyFiles.has(key))
    if (removedLegacyFiles.size || uploadedDocumentReferences.length) {
      payload.kyc_document_references = [...new Set([...retainedReferences, ...uploadedDocumentReferences])]
    }
  } else if (uploadedDocumentReferences.length) {
    payload.kyc_document_references = uploadedDocumentReferences
  }

  return payload
}

function apiError(error: unknown): Error {
  if (axios.isAxiosError<{ error?: unknown; message?: unknown }>(error)) {
    const message = error.response?.data?.message
    if (typeof message === 'string' && message) return new Error(message)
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

  async createMember(formData: FormData, report: UploadReporter): Promise<MemberRecord> {
    try {
      const payload = await buildPayload(formData, report)
      const { data } = await apiClient.post<{ member: MemberApiRecord }>('/members', payload)
      return mapMember(data.member)
    } catch (error) {
      throw apiError(error)
    }
  },

  async updateMember(id: string, formData: FormData, existingMember: MemberRecord, report: UploadReporter): Promise<MemberRecord> {
    try {
      const payload = await buildPayload(formData, report, existingMember)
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
