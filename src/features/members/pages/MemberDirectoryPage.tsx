import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Download, Eye, LayoutGrid, List, Pencil, Search, Trash2, Users } from 'lucide-react'
import memberService, { type MemberSearchResult } from '../services/memberService'
import type { MemberRecord } from '../types'
import { notifyError, notifySuccess } from '../../../services/notifications'
import '../styles/member-directory.css'

type MemberDirectoryPageProps = {
  members: MemberSearchResult[]
  totalMembers: number
  currentPage: number
  totalPages: number
  error: string | null
  isLoading: boolean
  canEdit: boolean
  canRegister: boolean
  canDelete: boolean
  onEdit: (memberId: string) => void
  onDelete: (memberId: string) => Promise<void>
  onPageChange: (page: number) => void
  onRegister: () => void
}

function formatDate(value: string) {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function KycDownload({ memberNumber }: { memberNumber: string }) {
  const [busy, setBusy] = useState(false)

  async function generate() {
    if (busy) return
    setBusy(true)
    try {
      const { downloadMemberKyc } = await import('../services/memberKycPdf')
      await downloadMemberKyc(memberNumber)
    } catch {
      notifyError('Could not generate the KYC PDF. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button className="member-profile__kyc" type="button" onClick={generate} disabled={busy} aria-busy={busy}>
      <Download size={16} aria-hidden="true" /> {busy ? 'Generating PDF…' : 'KYC Generate'}
    </button>
  )
}

function MemberDirectoryPage({
  members,
  totalMembers,
  currentPage,
  totalPages,
  error,
  isLoading,
  canEdit,
  canRegister,
  canDelete,
  onEdit,
  onDelete,
  onPageChange,
  onRegister,
}: MemberDirectoryPageProps) {
  const [query, setQuery] = useState('')
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('cards')
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [selectedMember, setSelectedMember] = useState<MemberRecord | null>(null)
  const [selectedMemberLoading, setSelectedMemberLoading] = useState(false)
  const [selectedMemberError, setSelectedMemberError] = useState<string | null>(null)
  const [selectedMemberLoadAttempt, setSelectedMemberLoadAttempt] = useState(0)
  const [memberToDelete, setMemberToDelete] = useState<MemberSearchResult | null>(null)
  const [photograph, setPhotograph] = useState<{ memberId: string; url: string } | null>(null)
  const [photographError, setPhotographError] = useState<{ memberId: string; message: string } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const filteredMembers = useMemo(() => {
    const searchTerm = query.trim().toLowerCase()
    if (!searchTerm) return members

    return members.filter((member) => (
      `${member.id} ${member.memberNumber} ${member.firstName} ${member.lastName} ${member.mobileNumber} ${member.branchName} ${member.status}`
        .toLowerCase()
        .includes(searchTerm)
    ))
  }, [members, query])

  const selectedPhotograph = selectedMember && photograph?.memberId === selectedMember.id
    ? photograph.url
    : null
  const selectedPhotographError = selectedMember && photographError?.memberId === selectedMember.id
    ? photographError.message
    : null
  const activeCount = members.filter((member) => member.status === 'Approved' || member.status === 'Active').length
  const pendingCount = members.filter((member) => !['Approved', 'Active', 'Inactive'].includes(member.status)).length

  async function confirmDelete() {
    if (!memberToDelete) return
    setIsDeleting(true)
    try {
      await onDelete(memberToDelete.id)
      if (selectedMemberId === memberToDelete.id) {
        setSelectedMemberId(null)
        setSelectedMember(null)
      }
      setMemberToDelete(null)
      notifySuccess('Member and unshared uploaded files permanently deleted.')
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Could not permanently delete this member.')
    } finally {
      setIsDeleting(false)
    }
  }

  function openMember(memberId: string) {
    setSelectedMemberId(memberId)
    setSelectedMember(null)
    setSelectedMemberError(null)
    setSelectedMemberLoading(true)
  }

  useEffect(() => {
    if (!selectedMemberId) return

    const controller = new AbortController()
    memberService.getMember(selectedMemberId, controller.signal)
      .then((member) => {
        if (!controller.signal.aborted) setSelectedMember(member)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setSelectedMemberError(error instanceof Error ? error.message : 'Could not load member details.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setSelectedMemberLoading(false)
      })

    return () => controller.abort()
  }, [selectedMemberId, selectedMemberLoadAttempt])

  useEffect(() => {
    if (!selectedMember?.photographReference) return

    let active = true
    memberService
      .getMemberFileUrl(selectedMember.id, selectedMember.photographReference)
      .then((url) => {
        if (active) setPhotograph({ memberId: selectedMember.id, url })
      })
      .catch((error: unknown) => {
        if (active) {
          setPhotographError({
            memberId: selectedMember.id,
            message: error instanceof Error ? error.message : 'Could not load the member photograph.',
          })
        }
      })

    return () => {
      active = false
    }
  }, [selectedMember?.id, selectedMember?.photographReference])

  return (
    <main className="member-directory">
      {error && <div className="member-directory__error" role="alert">{error}</div>}

      {isLoading ? (
        <div className="member-directory__empty" role="status">Loading members…</div>
      ) : selectedMemberId && selectedMemberLoading ? (
        <div className="member-directory__empty" role="status">Loading member profile…</div>
      ) : selectedMemberId && selectedMemberError ? (
        <div className="member-directory__empty" role="alert">
          <strong>Could not load this member</strong>
          <span>{selectedMemberError}</span>
          <button type="button" onClick={() => {
            setSelectedMemberError(null)
            setSelectedMemberLoading(true)
            setSelectedMemberLoadAttempt((attempt) => attempt + 1)
          }}>Retry</button>
          <button type="button" onClick={() => setSelectedMemberId(null)}>Back to members</button>
        </div>
      ) : selectedMember ? (
        <section className="member-profile">
          <div className="member-profile__top">
            <button type="button" className="member-directory__back" onClick={() => {
              setSelectedMemberId(null)
              setSelectedMember(null)
            }}>
              <ArrowLeft size={16} /> All members
            </button>
            <div className="member-profile__actions">
              {canEdit && (
                <button type="button" className="member-directory__secondary" onClick={() => onEdit(selectedMember.id)}>
                  <Pencil size={15} /> Edit
                </button>
              )}
              {canDelete && (
                <button type="button" className="member-directory__danger" onClick={() => setMemberToDelete(selectedMember)}>
                  <Trash2 size={15} /> Delete
                </button>
              )}
            </div>
          </div>

          <div className="member-profile__card">
            <div className="member-profile__identity">
              {selectedPhotograph ? (
                <img
                  className="member-profile__photo"
                  src={selectedPhotograph}
                  alt={`${selectedMember.firstName} ${selectedMember.lastName}`}
                />
              ) : (
                <span className="member-profile__avatar">{selectedMember.firstName.slice(0, 1)}{selectedMember.lastName.slice(0, 1)}</span>
              )}
              <div className="member-profile__name">
                <span className="member-profile__id">{selectedMember.memberNumber}</span>
                <h2>{selectedMember.firstName} {selectedMember.lastName}</h2>
                <span className={`member-status member-status--${selectedMember.status.toLowerCase().replaceAll(' ', '-')}`}>
                  {selectedMember.status}
                </span>
              </div>
              <KycDownload key={selectedMember.id} memberNumber={selectedMember.memberNumber} />
            </div>
            {selectedPhotographError && (
              <p className="member-profile__photo-error" role="status">{selectedPhotographError}</p>
            )}
            <div className="member-profile__details">
              <div><span>Mobile number</span><strong>{selectedMember.mobileNumber}</strong></div>
              <div><span>Email address</span><strong>{selectedMember.email || '—'}</strong></div>
              <div><span>Father / husband name</span><strong>{selectedMember.guardianName || '—'}</strong></div>
              <div><span>Date of birth</span><strong>{formatDate(selectedMember.dateOfBirth)}</strong></div>
              <div><span>Gender</span><strong>{selectedMember.gender || '—'}</strong></div>
              <div><span>Marital status</span><strong>{selectedMember.maritalStatus || '—'}</strong></div>
              <div><span>Branch</span><strong>{selectedMember.branchName || '—'}</strong></div>
              <div className="member-profile__detail--wide"><span>Present address</span><strong>{selectedMember.presentAddress || '—'}</strong></div>
              <div><span>Registration date</span><strong>{formatDate(selectedMember.registrationDate)}</strong></div>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="member-directory__hero" aria-label="Member directory introduction">
            <span className="member-directory__hero-icon" aria-hidden="true"><Users size={25} /></span>
            <div className="member-directory__hero-copy">
              <span>MEMBER MANAGEMENT</span>
              <h1>View members</h1>
              <p>Find profiles, check membership status, and manage member records.</p>
            </div>
          </section>

          <section className="member-directory__stats" aria-label="Member summary">
            <article><span>Total members</span><strong>{totalMembers}</strong></article>
            <article><span>Active on this page</span><strong>{activeCount}</strong></article>
            <article><span>Needs review on this page</span><strong>{pendingCount}</strong></article>
          </section>

          <section className="member-directory__list">
            <div className="member-directory__list-head">
              <div>
                <h2>Member directory</h2>
                <span>{filteredMembers.length} of {members.length} members on this page</span>
              </div>
              <div className="member-directory__controls">
                <label className="member-directory__search">
                  <Search size={16} />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search this page by name, ID, mobile or branch"
                    aria-label="Search members on this page"
                  />
                </label>
                <div className="member-directory__view-toggle" role="group" aria-label="Member display">
                  <button
                    type="button"
                    className={viewMode === 'list' ? 'is-active' : ''}
                    aria-label="List view"
                    aria-pressed={viewMode === 'list'}
                    onClick={() => setViewMode('list')}
                  >
                    <List size={17} />
                  </button>
                  <button
                    type="button"
                    className={viewMode === 'cards' ? 'is-active' : ''}
                    aria-label="Card view"
                    aria-pressed={viewMode === 'cards'}
                    onClick={() => setViewMode('cards')}
                  >
                    <LayoutGrid size={17} />
                  </button>
                </div>
              </div>
            </div>

            {filteredMembers.length ? (
              viewMode === 'list' ? (
                <div className="member-directory__table-wrap">
                  <table className="member-directory__table">
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Mobile</th>
                        <th>Branch</th>
                        <th>Registered</th>
                        <th>Status</th>
                        <th><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMembers.map((member) => (
                        <tr key={member.id}>
                          <td>
                            <button type="button" className="member-directory__name" onClick={() => openMember(member.id)}>
                              <span className="member-directory__avatar">{member.firstName.slice(0, 1)}{member.lastName.slice(0, 1)}</span>
                              <span><strong>{member.firstName} {member.lastName}</strong><small>{member.memberNumber}</small></span>
                            </button>
                          </td>
                          <td>{member.mobileNumber}</td>
                          <td>{member.branchName}</td>
                          <td>{formatDate(member.registrationDate)}</td>
                          <td><span className={`member-status member-status--${member.status.toLowerCase().replaceAll(' ', '-')}`}>{member.status}</span></td>
                          <td>
                            <div className="member-directory__row-actions">
                              <button type="button" onClick={() => openMember(member.id)} aria-label={`View ${member.firstName} ${member.lastName}`}>
                                <Eye size={15} /><span>View</span>
                              </button>
                              {canEdit && (
                                <button type="button" onClick={() => onEdit(member.id)} aria-label={`Edit ${member.firstName} ${member.lastName}`}>
                                  <Pencil size={15} /><span>Edit</span>
                                </button>
                              )}
                              {canDelete && (
                                <button type="button" onClick={() => setMemberToDelete(member)} aria-label={`Delete ${member.firstName} ${member.lastName}`}>
                                  <Trash2 size={15} /><span>Delete</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="member-directory__cards">
                  {filteredMembers.map((member) => (
                    <article className="member-card" key={member.id}>
                      <button
                        type="button"
                        className="member-card__identity"
                        onClick={() => openMember(member.id)}
                      >
                        <span className="member-avatar member-avatar--card">
                          {member.firstName.slice(0, 1)}{member.lastName.slice(0, 1)}
                        </span>
                        <span className="member-card__identity-copy">
                          <strong>{member.firstName} {member.lastName}</strong>
                          <small>{member.memberNumber}</small>
                        </span>
                        <span className={`member-status member-status--${member.status.toLowerCase().replaceAll(' ', '-')}`}>
                          {member.status}
                        </span>
                      </button>
                      <div className="member-card__details">
                        <div><span>Mobile</span><strong>{member.mobileNumber}</strong></div>
                        <div><span>Branch</span><strong>{member.branchName || '—'}</strong></div>
                        <div><span>Registered</span><strong>{formatDate(member.registrationDate)}</strong></div>
                      </div>
                      <div className="member-card__actions">
                        <button type="button" onClick={() => openMember(member.id)} aria-label={`View ${member.firstName} ${member.lastName}`}>
                          <Eye size={15} /> View
                        </button>
                        {canEdit && (
                          <button type="button" onClick={() => onEdit(member.id)} aria-label={`Edit ${member.firstName} ${member.lastName}`}>
                            <Pencil size={15} /> Edit
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className="member-card__delete"
                            onClick={() => setMemberToDelete(member)}
                            aria-label={`Delete ${member.firstName} ${member.lastName}`}
                          >
                            <Trash2 size={15} /> Delete
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : (
              <div className="member-directory__empty">
                <Users size={25} />
                <strong>{members.length ? 'No matching members' : 'No members registered yet'}</strong>
                <span>{members.length ? 'Try another name, ID, mobile number or branch.' : totalMembers ? 'There are no members on this page.' : 'Register a member to add the first profile.'}</span>
                {!totalMembers && canRegister && <button type="button" onClick={onRegister}>Register Member</button>}
              </div>
            )}
            {totalPages > 1 && (
              <nav className="member-directory__pagination" aria-label="Member pages">
                <button type="button" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>
                  Previous
                </button>
                <span>Page {currentPage} of {totalPages}</span>
                <button type="button" disabled={currentPage >= totalPages} onClick={() => onPageChange(currentPage + 1)}>
                  Next
                </button>
              </nav>
            )}
          </section>
        </>
      )}

      {memberToDelete && (
        <div className="member-delete-backdrop">
          <section className="member-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="member-delete-title">
            <span className="member-delete-dialog__icon"><Trash2 size={20} /></span>
            <h2 id="member-delete-title">Permanently delete member?</h2>
            <p>Delete {memberToDelete.firstName} {memberToDelete.lastName} ({memberToDelete.memberNumber}), their registration records, credit-bureau checks, and unshared uploaded files? This cannot be undone.</p>
            <div>
              <button type="button" className="member-directory__secondary" disabled={isDeleting} onClick={() => setMemberToDelete(null)}>Cancel</button>
              <button type="button" className="member-directory__danger" disabled={isDeleting} onClick={() => void confirmDelete()}>
                {isDeleting ? 'Deleting…' : 'Permanently delete'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default MemberDirectoryPage
