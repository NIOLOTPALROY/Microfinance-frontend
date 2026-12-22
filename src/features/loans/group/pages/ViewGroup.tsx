import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowRight,
  CircleAlert,
  MapPin,
  Search,
  ShieldCheck,
  UsersRound,
  X,
} from 'lucide-react'
import { formatLoanCurrency } from '../../personal/utils/loanFormatting'
import type { LoanGroup } from '../data/groupLoanTypes'

function savingsSummary(members: LoanGroup['members']): string {
  if (!members.length || members.some(member => (
    member.savingsBalance === null || member.savingsBalance === undefined
  ))) return 'Not tracked'
  const total = members.reduce((sum, member) => sum + (member.savingsBalance ?? 0), 0)
  return formatLoanCurrency(total)
}

export default function ViewGroup({ groups }: { groups: LoanGroup[] }) {
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('All branches')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const branches = useMemo(() => ['All branches', ...new Set(groups.map(group => group.branch))], [groups])
  const filtered = useMemo(() => groups.filter(group => {
    const matchesText = `${group.name} ${group.id}`.toLowerCase().includes(query.trim().toLowerCase())
    return matchesText && (branch === 'All branches' || group.branch === branch)
  }), [branch, groups, query])
  const selected = groups.find(group => group.id === selectedId)
  const eligibleGroupCount = groups.filter(group => group.status === 'Eligible').length
  const memberCount = groups.reduce((sum, group) => sum + group.members.length, 0)
  const reviewGroupCount = groups.length - eligibleGroupCount

  const metrics = [
    { label: 'Total groups', value: groups.length, detail: 'Registered lending groups', icon: UsersRound },
    { label: 'Eligible groups', value: eligibleGroupCount, detail: 'Ready for loan applications', icon: ShieldCheck },
    { label: 'Needs review', value: reviewGroupCount, detail: 'Eligibility follow-up required', icon: CircleAlert },
    { label: 'Group members', value: memberCount, detail: 'Across all registered groups', icon: UsersRound },
  ]

  return (
    <div className="group-loan-page group-loan-dashboard group-view-page">
      <header className="group-dashboard-hero">
        <div>
          <span>GROUP MANAGEMENT</span>
          <h1>View groups</h1>
          <p>Explore group profiles, membership and lending eligibility.</p>
        </div>
        <span className="group-dashboard-hero__scope">
          <UsersRound size={15} aria-hidden="true" /> Group directory
        </span>
      </header>

      <section className="group-dashboard-metrics" aria-label="Group directory summary">
        {metrics.map(({ label, value, detail, icon: Icon }) => (
          <article className="group-dashboard-metric" key={label}>
            <span className="group-dashboard-metric__icon">
              <Icon size={18} aria-hidden="true" />
            </span>
            <small>{label}</small>
            <strong>{value.toLocaleString('en-IN')}</strong>
            <span className="group-dashboard-metric__detail">{detail}</span>
          </article>
        ))}
      </section>

      <section className="group-directory-panel" aria-label="Registered groups">
        <header className="group-directory-panel__heading">
          <div>
            <h2>Registered groups</h2>
            <p>Find a group and review its profile and members.</p>
          </div>
          <span>{filtered.length} {filtered.length === 1 ? 'group' : 'groups'}</span>
        </header>
        <div className="group-directory-toolbar">
          <label>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search groups"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search by group name or ID"
            />
          </label>
          <select aria-label="Filter by branch" value={branch} onChange={event => setBranch(event.target.value)}>
            {branches.map(item => <option key={item}>{item}</option>)}
          </select>
        </div>
        <div className="group-directory-grid">
          {filtered.map(group => {
            const leader = group.members.find(member => member.id === group.leaderId)
            const formedDate = new Date(`${group.formedOn}T00:00:00`).toLocaleDateString('en-IN', {
              month: 'short',
              year: 'numeric',
            })

            return (
              <article className="group-directory-card" key={group.id}>
                <header>
                  <span className="group-directory-card__avatar"><UsersRound size={19} aria-hidden="true" /></span>
                  <span className={`group-loan-eligibility ${group.status === 'Eligible' ? 'is-eligible' : 'needs-review'}`}>
                    {group.status}
                  </span>
                </header>
                <div className="group-directory-card__identity">
                  <small>{group.id}</small>
                  <h3>{group.name}</h3>
                </div>
                <p className="group-directory-card__location">
                  <MapPin size={14} aria-hidden="true" />
                  <span>{group.branch}</span>
                  <i aria-hidden="true" />
                  <span>{group.meetingDay ? `Meets ${group.meetingDay}` : 'Schedule not set'}</span>
                </p>
                <div className="group-directory-card__stats">
                  <span><small>Members</small><strong>{group.members.length}</strong></span>
                  <span><small>Total savings</small><strong>{savingsSummary(group.members)}</strong></span>
                </div>
                <div className="group-directory-card__assignments">
                  <span>Group leader<strong>{leader?.name ?? 'Not assigned'}</strong></span>
                  <span>Assigned agent<strong>{group.assignedAgentName ?? 'Not assigned'}</strong></span>
                </div>
                <footer>
                  <span>Formed {formedDate}</span>
                  <button type="button" onClick={() => setSelectedId(group.id)}>
                    View details <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </footer>
              </article>
            )
          })}
          {!filtered.length && (
            <div className="group-directory-empty">
              <span><Search size={20} aria-hidden="true" /></span>
              <strong>No groups match your search</strong>
              <p>Try a different group name, ID, or branch.</p>
            </div>
          )}
        </div>
      </section>

      {selected && createPortal(
        <div
          className="group-detail-backdrop"
          role="presentation"
          onMouseDown={event => { if (event.target === event.currentTarget) setSelectedId(null) }}
        >
          <aside className="group-detail-drawer" role="dialog" aria-modal="true" aria-labelledby="group-detail-title">
            <header>
              <div>
                <span className="group-detail-drawer__eyebrow">GROUP PROFILE</span>
                <small>{selected.id} · {selected.branch}</small>
                <h2 id="group-detail-title">{selected.name}</h2>
              </div>
              <button type="button" aria-label="Close group details" onClick={() => setSelectedId(null)}>
                <X size={17} aria-hidden="true" /> Close
              </button>
            </header>
            <div className="group-detail-meta">
              <span><small>Meeting schedule</small><strong>{selected.meetingDay ? `${selected.meetingDay} · ${selected.meetingTime ?? '—'}` : 'Not set'}</strong></span>
              <span><small>Members</small><strong>{selected.members.length}</strong></span>
              <span><small>Total savings</small><strong>{savingsSummary(selected.members)}</strong></span>
            </div>
            <div className="group-detail-assignments">
              <span>Group leader<strong>{selected.members.find(member => member.id === selected.leaderId)?.name ?? 'Not assigned'}</strong></span>
              <span>Treasurer<strong>{selected.members.find(member => member.id === selected.treasurerId)?.name ?? 'Not assigned'}</strong></span>
              <span>Assigned agent<strong>{selected.assignedAgentName ?? 'Not assigned'}</strong></span>
            </div>
            {(selected.center || selected.meetingPlace) && (
              <p className="group-detail-meeting-place">
                {selected.center && `Center · ${selected.center}`}
                {selected.center && selected.meetingPlace && ' · '}
                {selected.meetingPlace && `Meeting place · ${selected.meetingPlace}`}
              </p>
            )}
            <div className="group-detail-members__heading">
              <div><h3>Member roster</h3><p>Members assigned to this group</p></div>
              <span>{selected.members.length} members</span>
            </div>
            <div className="group-detail-members">
              {selected.members.map(member => (
                <article key={member.id}>
                  <span className="member-avatar">{member.name.split(' ').map(part => part[0]).join('').slice(0, 2)}</span>
                  <span>
                    <strong>{member.name}</strong>
                    <small>{member.id} · Joined {member.memberSince}</small>
                  </span>
                  <b className={member.kycStatus === 'Verified' ? 'is-verified' : 'is-pending'}>{member.kycStatus}</b>
                </article>
              ))}
            </div>
          </aside>
        </div>,
        document.body,
      )}
    </div>
  )
}
