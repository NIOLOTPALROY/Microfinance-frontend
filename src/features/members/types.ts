export type MemberRecord = {
  id: string
  firstName: string
  lastName: string
  guardianName: string
  dateOfBirth: string
  gender: string
  mobileNumber: string
  email: string
  registrationDate: string
  branchName: string
  status: string
  maritalStatus?: string
  alternateMobile?: string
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
  aadhaarNumber?: string
  panNumber?: string
  voterId?: string
  nrlmId?: string
  nomineeName?: string
  nomineeMobile?: string
  nomineeAddress?: string
  accountHolder?: string
  bankName?: string
  accountNumber?: string
  ifscCode?: string
  accountType?: string
  bankVerification?: string
  internalRemarks?: string
  documents?: Partial<Record<MemberDocumentKind, MemberDocument>>
}

export type MemberDocumentKind =
  | 'photograph'
  | 'profilePhoto'
  | 'signature'
  | 'addressProof'
  | 'idProof'
  | 'bankDocument'

export type MemberDocument = {
  name: string
  type: string
  dataUrl: string
}
