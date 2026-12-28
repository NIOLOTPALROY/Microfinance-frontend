import axios from 'axios'
import apiClient from '../../../services/apiClient'

export type HrEmployeeOption = {
  id: string
  employeeNumber: string
  name: string
  email: string
  branchName: string
  designation: string
  department: string
  status: string
}

export type OfferLetterRecord = {
  id: string
  offer_number: string
  employee_id: string | null
  candidate_name: string
  candidate_email: string | null
  mobile_number: string | null
  designation: string
  department: string
  branch_id: string
  branch_name: string
  issue_date: string
  joining_date: string
  offered_salary: number | null
  status: 'draft' | 'sent' | 'accepted' | 'declined' | 'withdrawn'
}

export type JoiningLetterRecord = {
  id: string
  letter_number: string
  employee_id: string
  employee_number: string
  employee_name: string
  email: string
  mobile_number: string | null
  designation: string | null
  department: string | null
  branch_name: string | null
  issue_date: string
  joining_date: string
  status: 'issued' | 'acknowledged'
}

export type AttendanceRecord = {
  id: string
  employee_id: string
  employee_number: string
  employee_name: string
  branch_name: string | null
  attendance_date: string
  status: 'present' | 'absent' | 'half_day' | 'holiday' | 'weekly_off'
  check_in: string | null
  check_out: string | null
  notes: string | null
}

export type LeaveRequestRecord = {
  id: string
  employee_id: string
  employee_number: string
  employee_name: string
  branch_name: string | null
  leave_type: string
  start_date: string
  end_date: string
  days: number
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  review_note: string | null
}

export type SalaryComponent = { name: string; amount: number }
export type SalaryMethod = 'fixed_monthly' | 'attendance_based'

export type SalaryRecord = {
  id: string
  employee_id: string
  employee_number: string
  employee_name: string
  branch_name: string | null
  salary_method: SalaryMethod
  basic_salary: number
  allowances: SalaryComponent[]
  deductions: SalaryComponent[]
  effective_date: string
  notes: string | null
}

export type SalarySlip = {
  id: string
  employee_id: string
  employee_number: string
  employee_name: string
  branch_name: string | null
  salary_month: string
  basic_salary: number
  allowances: SalaryComponent[]
  deductions: SalaryComponent[]
  gross_salary: number
  net_salary: number
  paid_days: number
  payment_status: 'draft' | 'approved' | 'paid'
  payment_date: string | null
}

export type HrReport = {
  month: string
  employee_count: number
  active_employee_count: number
  inactive_employee_count: number
  branch_headcount: Array<{ branch_name: string; count: number }>
  department_headcount: Array<{ department: string; count: number }>
  attendance: Array<{ status: AttendanceRecord['status']; count: number }>
  leave_requests: Array<{ status: LeaveRequestRecord['status']; count: number }>
  payroll: { slip_count: number; gross_total: number; net_total: number; paid_count: number }
}

type ListResponse<T> = { data: T[] }
type ItemResponse<T> = Record<string, T>

function apiError(error: unknown): Error {
  if (axios.isAxiosError<{ error?: unknown; message?: unknown }>(error)) {
    const message = error.response?.data?.error ?? error.response?.data?.message
    if (typeof message === 'string') return new Error(message)
  }
  if (error instanceof Error) return error
  return new Error('The HR request failed. Please try again.')
}

async function request<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    throw apiError(error)
  }
}

const hrWorkflowService = {
  async listOfferLetters() {
    return request(async () => (await apiClient.get<ListResponse<OfferLetterRecord>>('/hr/offer-letters')).data.data)
  },
  async createOfferLetter(input: {
    candidate_name: string
    candidate_email?: string
    mobile_number?: string
    designation: string
    department: string
    branch_id: string
    issue_date: string
    joining_date: string
    offered_salary?: number | null
  }) {
    return request(async () => (await apiClient.post<ItemResponse<OfferLetterRecord>>('/hr/offer-letters', input)).data.offer_letter)
  },
  async updateOfferLetterStatus(id: string, status: Exclude<OfferLetterRecord['status'], 'draft'>) {
    return request(async () => (await apiClient.patch<ItemResponse<OfferLetterRecord>>(`/hr/offer-letters/${encodeURIComponent(id)}/status`, { status })).data.offer_letter)
  },
  async listJoiningLetters() {
    return request(async () => (await apiClient.get<ListResponse<JoiningLetterRecord>>('/hr/joining-letters')).data.data)
  },
  async createJoiningLetter(input: { employee_id: string; issue_date: string; joining_date: string }) {
    return request(async () => (await apiClient.post<ItemResponse<JoiningLetterRecord>>('/hr/joining-letters', input)).data.joining_letter)
  },
  async acknowledgeJoiningLetter(id: string) {
    return request(async () => (await apiClient.patch<ItemResponse<JoiningLetterRecord>>(`/hr/joining-letters/${encodeURIComponent(id)}/status`, { status: 'acknowledged' })).data.joining_letter)
  },
  async listAttendance(month: string) {
    return request(async () => (await apiClient.get<ListResponse<AttendanceRecord>>('/hr/attendance', { params: { month } })).data.data)
  },
  async saveAttendance(input: {
    employee_id: string
    attendance_date: string
    status: AttendanceRecord['status']
    check_in?: string | null
    check_out?: string | null
    notes?: string | null
  }) {
    return request(async () => (await apiClient.put<ItemResponse<AttendanceRecord>>('/hr/attendance', input)).data.attendance)
  },
  async listLeaveRequests() {
    return request(async () => (await apiClient.get<ListResponse<LeaveRequestRecord>>('/hr/leave-requests')).data.data)
  },
  async createLeaveRequest(input: {
    employee_id: string
    leave_type: string
    start_date: string
    end_date: string
    days: number
    reason: string
  }) {
    return request(async () => (await apiClient.post<ItemResponse<LeaveRequestRecord>>('/hr/leave-requests', input)).data.leave_request)
  },
  async reviewLeaveRequest(id: string, status: 'approved' | 'rejected', review_note?: string) {
    return request(async () => (await apiClient.patch<ItemResponse<LeaveRequestRecord>>(`/hr/leave-requests/${encodeURIComponent(id)}/review`, { status, review_note })).data.leave_request)
  },
  async listSalaryRecords() {
    return request(async () => (await apiClient.get<ListResponse<SalaryRecord>>('/hr/salary-records')).data.data)
  },
  async createSalaryRecord(input: {
    employee_id: string
    salary_method: SalaryMethod
    basic_salary: number
    allowances: SalaryComponent[]
    deductions: SalaryComponent[]
    effective_date: string
    notes?: string
  }) {
    return request(async () => (await apiClient.post<ItemResponse<SalaryRecord>>('/hr/salary-records', input)).data.salary_record)
  },
  async updateSalaryRecord(id: string, input: Partial<Omit<SalaryRecord, 'id' | 'employee_id' | 'employee_number' | 'employee_name' | 'branch_name'>>) {
    return request(async () => (await apiClient.patch<ItemResponse<SalaryRecord>>(`/hr/salary-records/${encodeURIComponent(id)}`, input)).data.salary_record)
  },
  async listSalarySlips(month: string) {
    return request(async () => (await apiClient.get<ListResponse<SalarySlip>>('/hr/salary-slips', { params: { month } })).data.data)
  },
  async generateSalarySlips(month: string) {
    type PayrollResult = ListResponse<SalarySlip> & { generated_count?: number }
    return request(async () => (await apiClient.post<PayrollResult>('/hr/salary-slips/generate', { month })).data)
  },
  async updateSalarySlip(id: string, input: { payment_status: 'approved' | 'paid'; paid_days?: number; payment_date?: string | null }) {
    return request(async () => (await apiClient.patch<ItemResponse<SalarySlip>>(`/hr/salary-slips/${encodeURIComponent(id)}`, input)).data.salary_slip)
  },
  async getReport(month: string) {
    return request(async () => (await apiClient.get<HrReport>('/hr/reports', { params: { month } })).data)
  },
}

export default hrWorkflowService
