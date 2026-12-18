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
  villageTown?: string
  postOffice?: string
  policeStation?: string
  localBody?: string
  district?: string
  state?: string
  pinCode?: string
  residenceType?: string
  yearsAtAddress?: string
  presentAddress?: string
  identityProofType?: string
  identityProofNumberMasked?: string
  nrlmIdMasked?: string
  panMasked?: string
  voterIdMasked?: string
  kycDocumentReferences?: string[]
  signatureReference?: string | null
  addressProofFileReference?: string | null
  idProofReference?: string | null
  nomineeName?: string
  nomineeMobile?: string
  nomineeAddress?: string
  accountHolder?: string
  bankName?: string
  bankAccountNumberMasked?: string
  ifscCode?: string
  accountType?: string
  bankDocumentReference?: string
  bankVerification?: string
  communicationWhatsappConsent?: boolean
  internalRemarks?: string
}
