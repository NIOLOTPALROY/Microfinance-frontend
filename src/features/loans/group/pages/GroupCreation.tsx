import { useState } from 'react'
import { Check, UsersRound } from 'lucide-react'
import { LoanPageHeader } from '../../personal/components/LoanPageHeader'
import { demoLoanGroups, type LoanGroup, type LoanGroupMember } from '../data/demoLoanGroups'

const availableMembers: LoanGroupMember[] = Array.from(
  new Map(demoLoanGroups.flatMap(group => group.members).map(member => [member.id, member])).values(),
)

export default function GroupCreation({ onCreate }: { onCreate: (group: LoanGroup) => void }) {
  const [name, setName] = useState('')
  const [branch, setBranch] = useState('Main Branch')
  const [meetingDay, setMeetingDay] = useState('Wednesday')
  const [formedOn, setFormedOn] = useState('2026-12-04')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function toggleMember(id: string) {
    setSelectedIds(current => current.includes(id) ? current.filter(memberId => memberId !== id) : [...current, id])
    setError('')
    setSuccess('')
  }

  function createGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const members = availableMembers.filter(member => selectedIds.includes(member.id))
    if (name.trim().length < 3) {
      setError('Enter a group name with at least 3 characters.')
      return
    }
    if (members.length < 3) {
      setError('Select at least 3 members to create a group.')
      return
    }

    const nextGroup: LoanGroup = {
      id: `GRP-${Math.floor(2000 + Math.random() * 8000)}`,
      name: name.trim(),
      branch,
      meetingDay,
      formedOn,
      status: members.every(member => member.kycStatus === 'Verified') ? 'Eligible' : 'Review required',
      members,
    }
    onCreate(nextGroup)
    setSuccess(`${nextGroup.name} was added to this demo session.`)
    setName('')
    setSelectedIds([])
  }

  return (
    <div className="group-loan-page">
      <LoanPageHeader eyebrow="GROUP MANAGEMENT" title="Create a group" description="Set up a lending group from existing members. No new member records are created here." />
      <form className="group-create-layout" onSubmit={createGroup}>
        <section className="group-create-card">
          <div className="group-create-card__head"><span className="group-loan-wizard__icon"><UsersRound size={20} /></span><div><h2>Group profile</h2><p>Enter the group details and meeting schedule.</p></div></div>
          <div className="group-loan-fields">
            <label>Group name<input required value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Udaya Women’s Group" /></label>
            <label>Branch<select value={branch} onChange={event => setBranch(event.target.value)}><option>Main Branch</option><option>North Branch</option><option>South Branch</option><option>East Branch</option></select></label>
            <label>Regular meeting day<select value={meetingDay} onChange={event => setMeetingDay(event.target.value)}>{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => <option key={day}>{day}</option>)}</select></label>
            <label>Formation date<input type="date" value={formedOn} onChange={event => setFormedOn(event.target.value)} /></label>
          </div>
        </section>
        <section className="group-create-card group-create-card--members">
          <div className="group-create-card__head"><span className="group-loan-wizard__icon"><Check size={19} /></span><div><h2>Select group members</h2><p>Choose existing members. At least 3 are required.</p></div><b>{selectedIds.length} selected</b></div>
          <div className="group-create-member-list">
            {availableMembers.map(member => (
              <label key={member.id}>
                <input type="checkbox" checked={selectedIds.includes(member.id)} onChange={() => toggleMember(member.id)} />
                <span><strong>{member.name}</strong><small>{member.id} · {member.kycStatus} KYC</small></span>
                <b>{member.kycStatus}</b>
              </label>
            ))}
          </div>
        </section>
        <aside className="group-create-note"><strong>Before creating</strong><span>Groups require at least three registered members. Members with pending KYC can be included, but the new group will need an eligibility review before loan application.</span></aside>
        {(error || success) && <div className={error ? 'group-loan-alert' : 'group-loan-success'} role={error ? 'alert' : 'status'}>{error || success}</div>}
        <footer className="group-create-footer"><button type="submit" className="loan-primary"><UsersRound size={15} /> Create group</button></footer>
      </form>
    </div>
  )
}
