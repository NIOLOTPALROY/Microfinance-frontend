import { useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, Download, Eye, FileText, MessageCircle, Pencil, Search, Send, Trash2, Users, X } from 'lucide-react'
import { demoCollections } from '../../emi-collection/data/demoEmiData'
import type { CollectionRecord } from '../../emi-collection/types'
import type { MemberDocument, MemberDocumentKind, MemberRecord } from '../types'
import '../styles/member-directory.css'

type MemberDirectoryPageProps = {
  members: MemberRecord[]
  feedback: string | null
  onClearFeedback: () => void
  onEdit: (member: MemberRecord) => void
  onDelete: (memberId: string) => void
  onRegister: () => void
}

type MemberMessage = {
  id: number
  channel: 'SMS' | 'WhatsApp'
  body: string
  createdAt: string
}

function MemberAvatar({ member, size = 'card' }: { member: MemberRecord; size?: 'card' | 'profile' }) {
  const file = member.documents?.profilePhoto ?? member.documents?.photograph
  const imageUrl = file?.type.startsWith('image/') ? file.dataUrl : ''

  return (
    <span className={`member-avatar member-avatar--${size}`}>
      {imageUrl
        ? <img src={imageUrl} alt={`${member.firstName} ${member.lastName}`} />
        : <span aria-hidden="true">{member.firstName.slice(0, 1)}{member.lastName.slice(0, 1)}</span>}
    </span>
  )
}

function MemberDocumentGallery({ member }: { member: MemberRecord }) {
  const labels: Record<MemberDocumentKind, string> = {
    photograph: 'Photograph',
    profilePhoto: 'Profile photo',
    signature: 'Signature',
    addressProof: 'Address proof',
    idProof: 'ID proof',
    bankDocument: 'Bank document',
  }
  const files: { kind: MemberDocumentKind; document: MemberDocument }[] = []
  const documentKinds = Object.keys(labels) as MemberDocumentKind[]
  documentKinds.forEach((kind) => {
    const document = member.documents?.[kind]
    if (document) files.push({ kind, document })
  })

  return (
    <section className="member-profile__section">
      <div className="member-profile__section-heading">
        <div><h3>Member documents</h3><span>{files.length} uploaded</span></div>
      </div>
      {files.length ? (
        <div className="member-profile__documents">
          {files.map(({ kind, document }) => (
            <MemberDocumentPreview key={kind} document={document} label={labels[kind]} />
          ))}
        </div>
      ) : <p className="member-profile__empty">No document images were added for this member.</p>}
    </section>
  )
}

function MemberDocumentPreview({ document, label }: { document: MemberDocument; label: string }) {
  const imageUrl = document.type.startsWith('image/') ? document.dataUrl : ''

  return (
    <article className="member-profile__document">
      <div className="member-profile__document-preview">
        {imageUrl ? <img src={imageUrl} alt={label} /> : <FileText size={22} />}
      </div>
      <strong>{label}</strong>
      <span title={document.name}>{document.name}</span>
    </article>
  )
}

function maskSensitiveValue(value?: string) {
  if (!value) return '—'
  return value.length > 4 ? `${'•'.repeat(Math.min(value.length - 4, 12))}${value.slice(-4)}` : '••••'
}

function MemberDetailSection({ title, details }: { title: string; details: [string, string | undefined, boolean?][] }) {
  return (
    <section className="member-profile__section">
      <div className="member-profile__section-heading"><h3>{title}</h3></div>
      <div className="member-profile__details">
        {details.map(([label, value, wide]) => (
          <div className={wide ? 'member-profile__detail--wide' : undefined} key={label}>
            <span>{label}</span>
            <strong>{value || '—'}</strong>
          </div>
        ))}
      </div>
    </section>
  )
}

function MemberLoanAccountList({ member }: { member: MemberRecord }) {
  const memberName = `${member.firstName} ${member.lastName}`.trim().toLowerCase()
  const accounts = demoCollections.filter((record) => record.memberName.trim().toLowerCase() === memberName)

  function formatMoney(value: number) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value)
  }

  return (
    <section className="member-profile__section member-loan-accounts">
      <div className="member-profile__section-heading">
        <div><h3>Loan Account List</h3><span>{accounts.length} linked {accounts.length === 1 ? 'account' : 'accounts'}</span></div>
      </div>
      {accounts.length ? (
        <div className="member-loan-accounts__list">
          {accounts.map((account: CollectionRecord) => (
            <article className="member-loan-account" key={account.loanAccount}>
              <div className="member-loan-account__heading">
                <div>
                  <span>{account.loanType}</span>
                  <strong>{account.loanAccount}</strong>
                </div>
                <span className={`member-loan-account__status member-loan-account__status--${account.status.toLowerCase().replaceAll(' ', '-')}`}>
                  {account.status}
                </span>
              </div>
              <div className="member-loan-account__details">
                <div><span>Scheduled EMI</span><strong>{formatMoney(account.scheduledEmi)}</strong></div>
                <div><span>Outstanding EMI</span><strong>{formatMoney(account.outstanding)}</strong></div>
                <div><span>Next due date</span><strong>{formatDate(account.dueDate)}</strong></div>
                <div><span>Installment</span><strong>#{account.installmentNumber}</strong></div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="member-profile__empty">No loan accounts are linked to this member in the current records.</p>
      )}
    </section>
  )
}

function formatDate(value: string) {
  if (!value) return '—'
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

type KycPrintField = {
  label: string
  value?: string
  wide?: boolean
}

function KycPrintSection({ title, fields }: { title: string; fields: KycPrintField[] }) {
  return (
    <>
      <h2>{title}</h2>
      <div className="member-kyc-print__grid">
        {fields.map(({ label, value, wide }) => (
          <div className={wide ? 'member-kyc-print__field--wide' : undefined} key={label}>
            <span>{label}</span>
            <i>{value || ''}</i>
          </div>
        ))}
      </div>
    </>
  )
}

function KycPrintDocument({ member }: { member: MemberRecord | null }) {
  const documentFields: { label: string; document?: MemberDocument }[] = [
    { label: 'Profile Photo', document: member?.documents?.profilePhoto ?? member?.documents?.photograph },
    { label: 'Signature', document: member?.documents?.signature },
    { label: 'Address Proof', document: member?.documents?.addressProof },
    { label: 'ID Proof', document: member?.documents?.idProof },
  ]

  return (
    <section className="member-kyc-print" aria-hidden="true">
      <h1>Member KYC Form</h1>
      <p>DoorToDoor MicroFoundation · Member registration and identity verification</p>
      {member && <div className="member-kyc-print__member">Prepared for: <strong>{member.firstName} {member.lastName}</strong> · {member.id}</div>}
      <KycPrintSection title="Member information" fields={[
        { label: 'Member ID', value: member?.id },
        { label: 'Registration date', value: member?.registrationDate ? formatDate(member.registrationDate) : undefined },
        { label: 'Branch', value: member?.branchName },
        { label: 'First name', value: member?.firstName },
        { label: 'Last name', value: member?.lastName },
        { label: 'Father / husband name', value: member?.guardianName },
        { label: 'Date of birth', value: member?.dateOfBirth ? formatDate(member.dateOfBirth) : undefined },
        { label: 'Gender', value: member?.gender },
        { label: 'Marital status', value: member?.maritalStatus },
        { label: 'Mobile number', value: member?.mobileNumber },
        { label: 'Alternate mobile', value: member?.alternateMobile },
        { label: 'Email address', value: member?.email },
      ]} />
      <KycPrintSection title="Address information" fields={[
        { label: 'Present address', value: member?.presentAddress, wide: true },
        { label: 'Village / town', value: member?.villageTown },
        { label: 'Post office', value: member?.postOffice },
        { label: 'Police station', value: member?.policeStation },
        { label: 'Gram panchayat / municipality', value: member?.localBody },
        { label: 'District', value: member?.district },
        { label: 'State', value: member?.state },
        { label: 'PIN code', value: member?.pinCode },
        { label: 'Residence type', value: member?.residenceType },
        { label: 'Years at current address', value: member?.yearsAtAddress },
      ]} />
      <KycPrintSection title="KYC & identity verification" fields={[
        { label: 'Aadhaar Number', value: member?.aadhaarNumber },
        { label: 'PAN Number', value: member?.panNumber },
        { label: 'Voter ID', value: member?.voterId },
        { label: 'NRLM ID', value: member?.nrlmId },
      ]} />
      <h2>Document Repository</h2>
      <div className="member-kyc-print__documents">
        {documentFields.map(({ label, document }) => (
          <div key={label}>
            <strong>{label}</strong>
            {document?.type.startsWith('image/') && <img src={document.dataUrl} alt={label} />}
          </div>
        ))}
      </div>
      <KycPrintSection title="Nominee information" fields={[
        { label: 'Nominee full name', value: member?.nomineeName },
        { label: 'Nominee mobile number', value: member?.nomineeMobile },
        { label: 'Nominee address', value: member?.nomineeAddress, wide: true },
      ]} />
      <KycPrintSection title="Bank account details" fields={[
        { label: 'Account holder name', value: member?.accountHolder },
        { label: 'Bank name', value: member?.bankName },
        { label: 'Account number', value: member?.accountNumber },
        { label: 'IFSC code', value: member?.ifscCode },
        { label: 'Account type', value: member?.accountType },
        { label: 'Bank verification status', value: member?.bankVerification },
      ]} />
      <KycPrintSection title="Internal office" fields={[
        { label: 'Created by', value: member?.createdBy },
        { label: 'Created date', value: member?.createdAt ? formatDate(member.createdAt) : undefined },
        { label: 'Internal remarks', value: member?.internalRemarks, wide: true },
      ]} />
      <div className="member-kyc-print__signatures"><span>Member signature</span><span>Authorized officer</span><span>Date</span></div>
    </section>
  )
}

function MemberDirectoryPage({
  members,
  feedback,
  onClearFeedback,
  onEdit,
  onDelete,
  onRegister,
}: MemberDirectoryPageProps) {
  const [query, setQuery] = useState('')
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [memberToDelete, setMemberToDelete] = useState<MemberRecord | null>(null)
  const [messagesByMember, setMessagesByMember] = useState<Record<string, MemberMessage[]>>({})
  const [messageDraft, setMessageDraft] = useState('')
  const [messageChannel, setMessageChannel] = useState<MemberMessage['channel']>('WhatsApp')
  const [messagePanelOpen, setMessagePanelOpen] = useState(false)

  const filteredMembers = useMemo(() => {
    const searchTerm = query.trim().toLowerCase()
    if (!searchTerm) return members

    return members.filter((member) => (
      `${member.id} ${member.firstName} ${member.lastName} ${member.mobileNumber} ${member.branchName} ${member.status}`
        .toLowerCase()
        .includes(searchTerm)
    ))
  }, [members, query])

  const selectedMember = members.find((member) => member.id === selectedMemberId) ?? null
  const memberMessages = selectedMember ? messagesByMember[selectedMember.id] ?? [] : []
  const activeCount = members.filter((member) => member.status === 'Active').length
  const pendingCount = members.filter((member) => member.status !== 'Active').length

  function confirmDelete() {
    if (!memberToDelete) return
    onDelete(memberToDelete.id)
    if (selectedMemberId === memberToDelete.id) setSelectedMemberId(null)
    setMemberToDelete(null)
  }

  function addDemoMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = messageDraft.trim()
    if (!selectedMember || !body) return
    setMessagesByMember((current) => ({
      ...current,
      [selectedMember.id]: [
        {
          id: Date.now(),
          channel: messageChannel,
          body,
          createdAt: new Date().toLocaleString(),
        },
        ...(current[selectedMember.id] ?? []),
      ],
    }))
    setMessageDraft('')
  }

  function openMember(memberId: string) {
    setSelectedMemberId(memberId)
    setMessagePanelOpen(false)
  }

  function printKycForm() {
    window.print()
  }

  return (
    <main className="member-directory">
      {!selectedMember && (
        <header className="member-directory__page-heading">
          <div>
            <span className="member-directory__eyebrow">MEMBER MANAGEMENT</span>
            <h1>Member directory</h1>
            <p>Browse member profiles and manage their details.</p>
          </div>
          <button type="button" className="member-directory__download" onClick={printKycForm} title="Choose Save as PDF in the print dialog">
            <Download size={17} /> Download blank KYC form
          </button>
        </header>
      )}

      {feedback && (
        <div className="member-directory__feedback" role="status">
          <span>{feedback}</span>
          <button type="button" onClick={onClearFeedback} aria-label="Dismiss message"><X size={16} /></button>
        </div>
      )}

      {selectedMember ? (
        <section className="member-profile">
          <div className="member-profile__top">
            <button type="button" className="member-directory__back" onClick={() => { setSelectedMemberId(null); setMessagePanelOpen(false) }}>
              <ArrowLeft size={16} /> All members
            </button>
            <div className="member-profile__actions">
              <button type="button" className="member-directory__message-button" onClick={() => setMessagePanelOpen((open) => !open)}>
                <MessageCircle size={16} /> Message
              </button>
              <button type="button" className="member-directory__download" onClick={printKycForm} title="Choose Save as PDF in the print dialog">
                <Download size={16} /> Download KYC form
              </button>
              <button type="button" className="member-directory__secondary" onClick={() => onEdit(selectedMember)}>
                <Pencil size={15} /> Edit
              </button>
              <button type="button" className="member-directory__danger" onClick={() => setMemberToDelete(selectedMember)}>
                <Trash2 size={15} /> Delete
              </button>
            </div>
          </div>

          <div className="member-profile__card">
            <div className="member-profile__hero">
              <MemberAvatar member={selectedMember} size="profile" />
              <div className="member-profile__hero-copy">
                <span className="member-profile__id">{selectedMember.id}</span>
                <h2>{selectedMember.firstName} {selectedMember.lastName}</h2>
                <p>{selectedMember.branchName || 'Branch not assigned'} · Registered {formatDate(selectedMember.registrationDate)}</p>
                <span className={`member-status member-status--${selectedMember.status.toLowerCase().replaceAll(' ', '-')}`}>
                  {selectedMember.status}
                </span>
              </div>
            </div>
            <MemberLoanAccountList member={selectedMember} />
            <MemberDetailSection title="Personal information" details={[
              ['Mobile number', selectedMember.mobileNumber],
              ['Alternate mobile', selectedMember.alternateMobile],
              ['Email address', selectedMember.email],
              ['Father / husband name', selectedMember.guardianName],
              ['Date of birth', formatDate(selectedMember.dateOfBirth)],
              ['Gender', selectedMember.gender],
              ['Marital status', selectedMember.maritalStatus],
            ]} />
            <MemberDetailSection title="Address information" details={[
              ['Present address', selectedMember.presentAddress, true],
              ['Village / town', selectedMember.villageTown],
              ['Post office', selectedMember.postOffice],
              ['Police station', selectedMember.policeStation],
              ['Gram panchayat / municipality', selectedMember.localBody],
              ['District', selectedMember.district],
              ['State', selectedMember.state],
              ['PIN code', selectedMember.pinCode],
              ['Residence type', selectedMember.residenceType],
              ['Years at current address', selectedMember.yearsAtAddress],
            ]} />
            <MemberDetailSection title="KYC & identity" details={[
              ['Aadhaar number', maskSensitiveValue(selectedMember.aadhaarNumber)],
              ['PAN number', maskSensitiveValue(selectedMember.panNumber)],
              ['Voter ID', maskSensitiveValue(selectedMember.voterId)],
              ['NRLM ID', selectedMember.nrlmId],
            ]} />
            <MemberDetailSection title="Nominee information" details={[
              ['Nominee name', selectedMember.nomineeName],
              ['Nominee mobile', selectedMember.nomineeMobile],
              ['Nominee address', selectedMember.nomineeAddress, true],
            ]} />
            <MemberDetailSection title="Bank account details" details={[
              ['Account holder', selectedMember.accountHolder],
              ['Bank name', selectedMember.bankName],
              ['Account number', maskSensitiveValue(selectedMember.accountNumber)],
              ['IFSC code', selectedMember.ifscCode],
              ['Account type', selectedMember.accountType],
              ['Bank verification', selectedMember.bankVerification],
            ]} />
            <MemberDetailSection title="Internal office" details={[
              ['Created by', selectedMember.createdBy],
              ['Created date', selectedMember.createdAt ? formatDate(selectedMember.createdAt) : undefined],
              ['Internal remarks', selectedMember.internalRemarks, true],
            ]} />
            <MemberDocumentGallery member={selectedMember} />

            {messagePanelOpen && (
              <section className="member-profile__section member-message-panel">
                <div className="member-profile__section-heading">
                  <div><h3>Message member</h3><span>Compose a message for {selectedMember.firstName}</span></div>
                  <span className="member-message-panel__demo">UI preview · API integration pending</span>
                </div>
                <form className="member-message-panel__form" onSubmit={addDemoMessage}>
                  <label>
                    <span>Channel</span>
                    <select value={messageChannel} onChange={(event) => setMessageChannel(event.target.value as MemberMessage['channel'])}>
                      <option>WhatsApp</option>
                      <option>SMS</option>
                    </select>
                  </label>
                  <label className="member-message-panel__body">
                    <span>Message</span>
                    <textarea value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} rows={3} maxLength={500} placeholder="Write a message..." required />
                  </label>
                  <button type="submit" disabled={!messageDraft.trim()}><Send size={15} /> Add to demo history</button>
                </form>
                <p className="member-message-panel__notice">Messages are stored only in this page session and are not sent to the member.</p>
                {memberMessages.length > 0 && (
                  <div className="member-message-history">
                    <h4>Session message history</h4>
                    {memberMessages.map((message) => (
                      <article key={message.id}>
                        <div><strong>{message.channel} · Not delivered</strong><time>{message.createdAt}</time></div>
                        <p>{message.body}</p>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </section>
      ) : (
        <>
          <section className="member-directory__stats" aria-label="Member summary">
            <article><span>Total members</span><strong>{members.length}</strong><Users size={20} /></article>
            <article><span>Active members</span><strong>{activeCount}</strong><span className="member-directory__stat-dot member-directory__stat-dot--green" /></article>
            <article><span>Needs review</span><strong>{pendingCount}</strong><span className="member-directory__stat-dot member-directory__stat-dot--amber" /></article>
          </section>

          <section className="member-directory__list">
            <div className="member-directory__list-head">
              <div>
                <h2>Member directory</h2>
                <span>{filteredMembers.length} of {members.length} members</span>
              </div>
              <label className="member-directory__search">
                <Search size={16} />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search name, ID, mobile or branch"
                  aria-label="Search members"
                />
              </label>
            </div>

            {filteredMembers.length ? (
              <div className="member-directory__cards">
                {filteredMembers.map((member) => (
                  <article className="member-card" key={member.id}>
                    <button type="button" className="member-card__identity" onClick={() => openMember(member.id)}>
                      <MemberAvatar member={member} />
                      <span className="member-card__identity-copy">
                        <strong>{member.firstName} {member.lastName}</strong>
                        <small>{member.id}</small>
                      </span>
                      <span className={`member-status member-status--${member.status.toLowerCase().replaceAll(' ', '-')}`}>{member.status}</span>
                    </button>
                    <div className="member-card__details">
                      <div><span>Mobile</span><strong>{member.mobileNumber || '—'}</strong></div>
                      <div><span>Branch</span><strong>{member.branchName || '—'}</strong></div>
                      <div><span>Registered</span><strong>{formatDate(member.registrationDate)}</strong></div>
                    </div>
                    <div className="member-card__actions">
                      <button type="button" onClick={() => openMember(member.id)}><Eye size={15} /> View profile</button>
                      <button type="button" onClick={() => onEdit(member)} aria-label={`Edit ${member.firstName} ${member.lastName}`}><Pencil size={15} /></button>
                      <button type="button" onClick={() => setMemberToDelete(member)} aria-label={`Delete ${member.firstName} ${member.lastName}`}><Trash2 size={15} /></button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="member-directory__empty">
                <Users size={25} />
                <strong>{members.length ? 'No matching members' : 'No members registered yet'}</strong>
                <span>{members.length ? 'Try another name, ID, mobile number or branch.' : 'Register a member to add a profile to this demo list.'}</span>
                {!members.length && <button type="button" onClick={onRegister}>Register Member</button>}
              </div>
            )}
          </section>
        </>
      )}

      <KycPrintDocument member={selectedMember} />

      {memberToDelete && (
        <div className="member-delete-backdrop">
          <section className="member-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="member-delete-title">
            <span className="member-delete-dialog__icon"><Trash2 size={20} /></span>
            <h2 id="member-delete-title">Delete member?</h2>
            <p>Delete {memberToDelete.firstName} {memberToDelete.lastName} ({memberToDelete.id}) from this demo session? This cannot be undone.</p>
            <div>
              <button type="button" className="member-directory__secondary" onClick={() => setMemberToDelete(null)}>Cancel</button>
              <button type="button" className="member-directory__danger" onClick={confirmDelete}>Delete member</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default MemberDirectoryPage
