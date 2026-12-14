export type EmployeeStatus = string

export type AttendanceDayStatus = 'Present' | 'Absent' | 'Half Day' | 'Approved Leave' | 'Holiday' | 'Weekly Off' | 'Not Marked'

export type EmployeeAttendanceDay = {
  date: string
  status: AttendanceDayStatus
}

export type EmployeeLeaveRecord = {
  type: string
  startDate: string
  endDate: string
  days: number
  status: string
}

export type EmployeeSalaryInfo = {
  method: string
  basicSalary: number
  allowances: Array<{ name: string; amount: number }>
  deductions: Array<{ name: string; amount: number }>
  grossSalary: number
  netSalary: number
  effectiveDate: string
}

export type EmployeeSalarySlip = {
  id: string
  month: string
  grossSalary: number
  netSalary: number
  paymentStatus: string
  paymentDate: string
  paidDays: number
}

export type EmployeeDocumentRecord = {
  id: string
  name: string
  type: string
  uploadDate: string
  verificationStatus: string
  expiryDate: string
  fileUrl?: string
}

export type EmployeeActivityRecord = {
  id: string
  action: string
  date: string
  detail: string
}

export type EmployeeRecord = {
  id: string
  employeeId: string
  photoUrl?: string
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: string
  mobileNumber: string
  email: string
  emergencyContact: string
  presentAddress: string
  permanentAddress: string
  state: string
  district: string
  pinCode: string
  joiningDate: string
  department: string
  designation: string
  branchId: string
  branchName: string
  reportingManager: string
  employmentType: string
  probationPeriod: string
  status: EmployeeStatus
  bankName: string
  bankBranchName: string
  bankAccountHolderName: string
  bankAccountNumber: string
  bankAccountType: string
  bankIfscCode: string
  offerLetterAvailable: boolean
  joiningLetterAvailable: boolean
  permissions?: string[]
  attendance?: {
    month: string
    presentDays: number
    absentDays: number
    halfDays: number
    approvedLeaveDays: number
    calendar: EmployeeAttendanceDay[]
  }
  leaveHistory?: EmployeeLeaveRecord[]
  salaryInfo?: EmployeeSalaryInfo
  salarySlips?: EmployeeSalarySlip[]
  documents?: EmployeeDocumentRecord[]
  activityHistory?: EmployeeActivityRecord[]
}

export type EmployeeDirectoryRecord = Pick<
  EmployeeRecord,
  | 'id'
  | 'employeeId'
  | 'firstName'
  | 'lastName'
  | 'mobileNumber'
  | 'email'
  | 'joiningDate'
  | 'department'
  | 'designation'
  | 'branchId'
  | 'branchName'
  | 'status'
  | 'offerLetterAvailable'
  | 'joiningLetterAvailable'
>

export type EmployeeWriteInput = Omit<
  Pick<
    EmployeeRecord,
    | 'firstName'
    | 'lastName'
    | 'dateOfBirth'
    | 'gender'
    | 'mobileNumber'
    | 'email'
    | 'emergencyContact'
    | 'presentAddress'
    | 'permanentAddress'
    | 'state'
    | 'district'
    | 'pinCode'
    | 'joiningDate'
    | 'department'
    | 'designation'
    | 'branchId'
    | 'reportingManager'
    | 'employmentType'
    | 'probationPeriod'
    | 'bankName'
    | 'bankBranchName'
    | 'bankAccountHolderName'
    | 'bankAccountNumber'
    | 'bankAccountType'
    | 'bankIfscCode'
    | 'permissions'
  >,
  'permissions'
> & {
  permissions: string[]
  password?: string
  status?: 'active' | 'inactive'
}

export type EmployeeDirectoryFilters = {
  query: string
  branchId: string
  department: string
  designation: string
  status: EmployeeStatus
  joiningDateFrom: string
  joiningDateTo: string
}
