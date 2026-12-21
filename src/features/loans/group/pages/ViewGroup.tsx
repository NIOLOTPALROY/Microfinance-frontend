import { useMemo, useState } from 'react'
import { MapPin, Search, UsersRound } from 'lucide-react'
import { LoanPageHeader } from '../../personal/components/LoanPageHeader'
import { formatLoanCurrency } from '../../personal/utils/loanFormatting'
import type { LoanGroup } from '../data/groupLoanTypes'

export default function ViewGroup({ groups }: { groups: LoanGroup[] }) {
  const [query, setQuery] = useState('')
  const [branch, setBranch] = useState('All branches')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const filtered = useMemo(() => groups.filter(group => {
    const matchesText = `${group.name} ${group.id}`.toLowerCase().includes(query.toLowerCase())
    return matchesText && (branch === 'All branches' || group.branch === branch)
  }), [branch, groups, query])
  const selected = groups.find(group => group.id === selectedId)

  return (
    <div className="group-loan-page">
      <LoanPageHeader eyebrow="GROUP MANAGEMENT" title="View groups" description="Browse registered lending groups, member rosters and eligibility." />
      <section className="group-directory-summary">
        <article><span>Total groups</span><strong>{groups.length}</strong></article>
        <article><span>Eligible groups</span><strong>{groups.filter(group => group.status === 'Eligible').length}</strong></article>
        <article><span>Registered members</span><strong>{groups.reduce((sum, group) => sum + group.members.length, 0)}</strong></article>
      </section>
      <div className="group-directory-toolbar">
        <label><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search group name or ID" /></label>
        <select value={branch} onChange={event => setBranch(event.target.value)}>
          <option>All branches</option>
          {[...new Set(groups.map(group => group.branch).filter(Boolean))].map(branchName =>
            <option key={branchName}>{branchName}</option>,
          )}
        </select>
      </div>
      <section className="group-directory-grid">
        {filtered.map(group => (
          <article className="group-directory-card" key={group.id}>
            <header><span className="group-loan-profile__avatar"><UsersRound size={20} /></span><span className={`group-loan-eligibility ${group.status === 'Eligible' ? 'is-eligible' : 'needs-review'}`}>{group.status}</span></header>
            <small>{group.id}</small><h2>{group.name}</h2><p><MapPin size={13} />{group.branch} <i /> Meets {group.meetingDay}</p>
            <div className="group-directory-card__stats"><span><strong>{group.members.length}</strong> members</span><span>Formed {new Date(`${group.formedOn}T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span></div>
            <button type="button" className="loan-secondary" onClick={() => setSelectedId(group.id)}>View members</button>
          </article>
        ))}
        {!filtered.length && <div className="loan-empty"><Search size={23} /><strong>No groups match your search</strong><span>Try another group name or branch.</span></div>}
      </section>
      {selected && (
        <div className="group-detail-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedId(null) }}>
          <aside className="group-detail-drawer">
            <header><div><small>{selected.id} · {selected.branch}</small><h2>{selected.name}</h2></div><button type="button" onClick={() => setSelectedId(null)}>Close</button></header>
            <div className="group-detail-meta"><span>Meeting day<strong>{selected.meetingDay}</strong></span><span>Members<strong>{selected.members.length}</strong></span><span>Total savings<strong>{formatLoanCurrency(selected.members.reduce((sum, member) => sum + member.savingsBalance, 0))}</strong></span></div>
            <h3>Member roster</h3>
            <div className="group-detail-members">{selected.members.map(member => <article key={member.id}><span className="member-avatar">{member.name.split(' ').map(part => part[0]).join('').slice(0, 2)}</span><span><strong>{member.name}</strong><small>{member.id} · Joined {member.memberSince}</small></span><b>{member.kycStatus}</b></article>)}</div>
          </aside>
        </div>
      )}
    </div>
  )
}
