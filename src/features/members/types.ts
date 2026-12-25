export type MemberRecord = {
  id: string
  memberNumber: string
  firstName: string
  lastName: string
  guardianName: string
  dateOfBirth: string
  gender: string
  maritalStatus?: string
  mobileNumber: string
  alternateMobileNumber?: string
  email: string
  photographReference: string | null
  registrationDate: string
  branchId?: string
  branchName: string
  status: string
  registeredByEmployeeId?: string
  registeredByEmployeeName?: string
  registeredByEmployeeNumber?: string
  createdBy?: string
  createdAt?: string
  presentAddress?: string
  identityProofType?: string
  identityProofNumberMasked?: string
  panMasked?: string
  kycDocumentReferences?: string[]
  idProofReference?: string | null
}
