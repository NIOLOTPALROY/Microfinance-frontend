import axios from 'axios'
import apiClient from '../../../services/apiClient'
import type {
  EmployeeDirectoryRecord,
  EmployeeRecord,
  EmployeeWriteInput,
} from '../types'

type EmployeeApiSummary = {
  id: string
  employee_number: string
  first_name: string
  last_name: string
  email: string
  mobile_number: string | null
  branch_id: string | null
  branch_name: string | null
  joining_date: string | null
  department: string | null
  designation: string | null
  status: 'active' | 'inactive'
  offer_letter_available?: boolean
  joining_letter_available?: boolean
}

type EmployeeApiRecord = EmployeeApiSummary & {
  name: string
  date_of_birth: string | null
  gender: string | null
  emergency_contact: string | null
  present_address: string | null
  permanent_address: string | null
  state: string | null
  district: string | null
  pin_code: string | null
  reporting_manager: string | null
  employment_type: string | null
  probation_period: string | null
  bank_name: string | null
  bank_branch_name: string | null
  bank_account_holder_name: string | null
  bank_account_number: string | null
  bank_account_type: string | null
  bank_ifsc_code: string | null
  permissions: string[]
}

type EmployeeListResponse = { data: EmployeeApiSummary[] }
type EmployeeItemResponse = { employee: EmployeeApiRecord }

function mapDirectoryRecord(employee: EmployeeApiSummary): EmployeeDirectoryRecord {
  return {
    id: employee.id,
    employeeId: employee.employee_number,
    firstName: employee.first_name,
    lastName: employee.last_name,
    mobileNumber: employee.mobile_number ?? '',
    email: employee.email,
    joiningDate: employee.joining_date ?? '',
    department: employee.department ?? '',
    designation: employee.designation ?? '',
    branchId: employee.branch_id ?? '',
    branchName: employee.branch_name ?? '',
    status: employee.status,
    offerLetterAvailable: employee.offer_letter_available ?? false,
    joiningLetterAvailable: employee.joining_letter_available ?? false,
  }
}

function mapEmployee(employee: EmployeeApiRecord): EmployeeRecord {
  return {
    ...mapDirectoryRecord(employee),
    dateOfBirth: employee.date_of_birth ?? '',
    gender: employee.gender ?? '',
    emergencyContact: employee.emergency_contact ?? '',
    presentAddress: employee.present_address ?? '',
    permanentAddress: employee.permanent_address ?? '',
    state: employee.state ?? '',
    district: employee.district ?? '',
    pinCode: employee.pin_code ?? '',
    reportingManager: employee.reporting_manager ?? '',
    employmentType: employee.employment_type ?? '',
    probationPeriod: employee.probation_period ?? '',
    bankName: employee.bank_name ?? '',
    bankBranchName: employee.bank_branch_name ?? '',
    bankAccountHolderName: employee.bank_account_holder_name ?? '',
    bankAccountNumber: employee.bank_account_number ?? '',
    bankAccountType: employee.bank_account_type ?? '',
    bankIfscCode: employee.bank_ifsc_code ?? '',
    permissions: employee.permissions,
  }
}

function toApiPayload(input: EmployeeWriteInput) {
  return {
    first_name: input.firstName.trim(),
    last_name: input.lastName.trim(),
    email: input.email.trim(),
    mobile_number: input.mobileNumber.trim(),
    branch_id: input.branchId,
    joining_date: input.joiningDate,
    department: input.department.trim(),
    designation: input.designation.trim(),
    date_of_birth: input.dateOfBirth || null,
    gender: input.gender || null,
    emergency_contact: input.emergencyContact || null,
    present_address: input.presentAddress || null,
    permanent_address: input.permanentAddress || null,
    state: input.state || null,
    district: input.district || null,
    pin_code: input.pinCode || null,
    reporting_manager: input.reportingManager || null,
    employment_type: input.employmentType.trim(),
    probation_period: input.probationPeriod || null,
    bank_name: input.bankName || null,
    bank_branch_name: input.bankBranchName || null,
    bank_account_holder_name: input.bankAccountHolderName || null,
    bank_account_number: input.bankAccountNumber || null,
    bank_account_type: input.bankAccountType || null,
    bank_ifsc_code: input.bankIfscCode || null,
    ...(input.password ? { password: input.password } : {}),
    ...(input.status ? { status: input.status } : {}),
    permissions: input.permissions,
  }
}

function apiError(error: unknown): Error {
  if (axios.isAxiosError<{ error?: unknown; message?: unknown }>(error)) {
    const message = error.response?.data?.error ?? error.response?.data?.message
    if (typeof message === 'string') return new Error(message)
  }
  if (error instanceof Error) return error
  return new Error('The employee request failed. Please try again.')
}

const employeeService = {
  async listEmployees(signal?: AbortSignal): Promise<EmployeeDirectoryRecord[]> {
    try {
      const { data } = await apiClient.get<EmployeeListResponse>('/employees', { signal })
      return data.data.map(mapDirectoryRecord)
    } catch (error) {
      throw apiError(error)
    }
  },

  async getEmployee(id: string, signal?: AbortSignal): Promise<EmployeeRecord> {
    try {
      const { data } = await apiClient.get<EmployeeItemResponse>(
        `/employees/${encodeURIComponent(id)}`,
        { signal },
      )
      return mapEmployee(data.employee)
    } catch (error) {
      throw apiError(error)
    }
  },

  async createEmployee(input: EmployeeWriteInput): Promise<EmployeeRecord> {
    try {
      const { data } = await apiClient.post<EmployeeItemResponse>(
        '/employees',
        toApiPayload(input),
      )
      return mapEmployee(data.employee)
    } catch (error) {
      throw apiError(error)
    }
  },

  async updateEmployee(id: string, input: EmployeeWriteInput): Promise<EmployeeRecord> {
    try {
      const { data } = await apiClient.patch<EmployeeItemResponse>(
        `/employees/${encodeURIComponent(id)}`,
        toApiPayload(input),
      )
      return mapEmployee(data.employee)
    } catch (error) {
      throw apiError(error)
    }
  },

  async resetPassword(id: string, password: string): Promise<void> {
    try {
      await apiClient.patch(`/employees/${encodeURIComponent(id)}`, { password })
    } catch (error) {
      throw apiError(error)
    }
  },

  async setEmployeeStatus(id: string, status: 'active' | 'inactive'): Promise<EmployeeRecord> {
    try {
      const { data } = await apiClient.patch<EmployeeItemResponse>(
        `/employees/${encodeURIComponent(id)}`,
        { status },
      )
      return mapEmployee(data.employee)
    } catch (error) {
      throw apiError(error)
    }
  },

  async getEmployeeDocumentDownloadUrl(id: string, type: 'offer' | 'joining'): Promise<string> {
    try {
      const { data } = await apiClient.get<{ url: string }>(
        `/employees/${encodeURIComponent(id)}/documents/${type}/download`,
      )
      return data.url
    } catch (error) {
      throw apiError(error)
    }
  },

  async deactivateEmployee(id: string): Promise<void> {
    try {
      await apiClient.delete(`/employees/${encodeURIComponent(id)}`)
    } catch (error) {
      throw apiError(error)
    }
  },
}

export default employeeService
