import { useEffect, useState } from 'react'
import { Check, ChevronDown, CircleAlert, Search, UsersRound } from 'lucide-react'
import memberService, { type MemberRegistrationAgent } from '../../../members/services/memberService'
import togetherImage from '../../../../assets/together.png'
import type { LoanGroup } from '../data/groupLoanTypes'
import branchService from '../../../branches/services/branchService'
import groupLoanService from '../services/groupLoanService'
import type { BranchRecord } from '../../../branches/services/branchService'

const centers = ['Center 1', 'Center 2', 'Center 3', 'Center 4']
const groupDraftStorageKey = 'doortodoor.group-loans.create-draft'

type GroupCreationDraft = {
  name: string
  groupCode: string
  branch: string
  center: string
  formedOn: string
  selectedIds: string[]
  leaderId: string
  treasurerId: string
  assignedAgentId: string
  manualAgentName: string
}

function generateGroupCode() {
  return `GRP-${Math.floor(2000 + Math.random() * 8000)}`
}

function isGroupCreationDraft(value: unknown): value is GroupCreationDraft {
  if (!value || typeof value !== 'object') return false
  const draft = value as Record<string, unknown>
  const stringFields: Array<keyof Omit<GroupCreationDraft, 'selectedIds'>> = [
    'name', 'groupCode', 'branch', 'center', 'formedOn', 'leaderId', 'treasurerId', 'assignedAgentId',
    'manualAgentName',
  ]
  return stringFields.every(field => typeof draft[field] === 'string')
    && Array.isArray(draft.selectedIds)
    && draft.selectedIds.every(id => typeof id === 'string')
}

function readGroupCreationDraft(): GroupCreationDraft | null {
  try {
    const storedDraft = window.sessionStorage.getItem(groupDraftStorageKey)
    if (!storedDraft) return null
    const parsed: unknown = JSON.parse(storedDraft)
    if (!isGroupCreationDraft(parsed)) {
      console.error('The saved group creation draft has an invalid format.')
      return null
    }
    return parsed
  } catch (error) {
    console.error('Unable to read the saved group creation draft.', error)
    return null
  }
}

export default function GroupCreation({ onCreate }: { onCreate: (group: LoanGroup) => void }) {
  const [draft] = useState(readGroupCreationDraft)
  const [name, setName] = useState(draft?.name ?? '')
  const [groupCode, setGroupCode] = useState(draft?.groupCode ?? generateGroupCode)
  const [branch, setBranch] = useState(draft?.branch ?? 'Main Branch')
  const [center, setCenter] = useState(draft?.center ?? 'Center 4')
  const [formedOn, setFormedOn] = useState(draft?.formedOn ?? '2026-12-19')
  const [selectedIds, setSelectedIds] = useState<string[]>(draft?.selectedIds ?? [])
  const [leaderId, setLeaderId] = useState(draft?.leaderId ?? '')
  const [treasurerId, setTreasurerId] = useState(draft?.treasurerId ?? '')
  const [memberQuery, setMemberQuery] = useState('')
  const [registrationAgents, setRegistrationAgents] = useState<MemberRegistrationAgent[]>([])
  const [assignedAgentId, setAssignedAgentId] = useState(draft?.assignedAgentId ?? '')
  const [agentQuery, setAgentQuery] = useState('')
  const [agentOptionsOpen, setAgentOptionsOpen] = useState(false)
  const [activeAgentIndex, setActiveAgentIndex] = useState(-1)
  const [manualAgentName, setManualAgentName] = useState(draft?.manualAgentName ?? '')
  const [agentsLoading, setAgentsLoading] = useState(true)
  const [agentsError, setAgentsError] = useState('')
  const [agentReloadKey, setAgentReloadKey] = useState(0)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [availableMembers, setAvailableMembers] = useState<Array<{
    id: string
    name: string
    memberNumber: string
    memberSince: string
    savingsBalance: number
    kycStatus: 'Verified' | 'Pending'
  }>>([])
  const [branches, setBranches] = useState<BranchRecord[]>([])
  const [meetingDay, setMeetingDay] = useState('Wednesday')

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      groupLoanService.listMembers(controller.signal),
      branchService.list(controller.signal),
    ]).then(([members, branchRows]) => {
      if (controller.signal.aborted) return
      setAvailableMembers(members.map(member => ({
        id: member.id,
        name: member.name,
        memberNumber: member.memberNumber,
        memberSince: 'Registered',
        savingsBalance: 0,
        kycStatus: member.kycStatus,
      })))
      if (branchRows.length) setBranch(branchRows.find(branch => branch.is_default)?.name ?? branchRows[0].name)
      setBranches(branchRows.filter(branch => branch.is_active))
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load group setup data.')
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void memberService.listRegistrationAgents(controller.signal)
      .then(agents => {
        if (controller.signal.aborted) return
        setRegistrationAgents(agents)
        setAssignedAgentId(current => (
          agents.some(agent => agent.id === current) ? current : agents[0]?.id ?? ''
        ))
      })
      .catch(loadError => {
        if (!controller.signal.aborted) {
          setAgentsError(loadError instanceof Error ? loadError.message : 'Unable to load active agents.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setAgentsLoading(false)
      })
    return () => controller.abort()
  }, [agentReloadKey])

  const selectedMembers = availableMembers.filter(member => selectedIds.includes(member.id))
  const filteredMembers = availableMembers.filter(member => (
    `${member.name} ${member.id}`.toLowerCase().includes(memberQuery.trim().toLowerCase())
  ))
  const filteredAgents = registrationAgents.filter(agent => (
    `${agent.first_name} ${agent.last_name} ${agent.employee_number}`
      .toLowerCase()
      .includes(agentQuery.trim().toLowerCase())
  ))
  const leader = selectedMembers.find(member => member.id === leaderId)
  const treasurer = selectedMembers.find(member => member.id === treasurerId)
  const assignedAgent = registrationAgents.find(agent => agent.id === assignedAgentId)
  const assignedAgentLabel = assignedAgent
    ? `${assignedAgent.first_name} ${assignedAgent.last_name}`.trim()
    : ''
  const assignedAgentName = assignedAgent
    ? assignedAgentLabel
    : manualAgentName.trim()
  const pendingKycCount = selectedMembers.filter(member => member.kycStatus !== 'Verified').length

  function retryAgentLoad() {
    setAgentsLoading(true)
    setAgentsError('')
    setRegistrationAgents([])
    setAssignedAgentId('')
    setAgentReloadKey(value => value + 1)
  }

  function saveAsDraft() {
    const currentDraft: GroupCreationDraft = {
      name,
      groupCode,
      branch,
      center,
      formedOn,
      selectedIds,
      leaderId,
      treasurerId,
      assignedAgentId,
      manualAgentName,
    }
    try {
      window.sessionStorage.setItem(groupDraftStorageKey, JSON.stringify(currentDraft))
      setError('')
      setSuccess('Draft saved for this browser session.')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save the group draft.')
      setSuccess('')
    }
  }

  function toggleMember(id: string) {
    const isSelected = selectedIds.includes(id)
    if (!isSelected && selectedIds.length >= 20) {
      setError('A group can include no more than 20 members.')
      return
    }

    const nextIds = isSelected
      ? selectedIds.filter(memberId => memberId !== id)
      : [...selectedIds, id]
    const nextLeaderId = nextIds.includes(leaderId) ? leaderId : nextIds[0] ?? ''
    const nextTreasurerId = nextIds.includes(treasurerId) && treasurerId !== nextLeaderId
      ? treasurerId
      : nextIds.find(memberId => memberId !== nextLeaderId) ?? ''

    setSelectedIds(nextIds)
    setLeaderId(nextLeaderId)
    setTreasurerId(nextTreasurerId)
    setError('')
    setSuccess('')
  }

  function chooseAgent(agent: MemberRegistrationAgent) {
    setAssignedAgentId(agent.id)
    setManualAgentName('')
    setAgentQuery('')
    setAgentOptionsOpen(false)
    setActiveAgentIndex(-1)
    setError('')
    setSuccess('')
  }

  function handleAgentSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setAgentOptionsOpen(true)
      setActiveAgentIndex(index => Math.min(index + 1, filteredAgents.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setAgentOptionsOpen(true)
      setActiveAgentIndex(index => filteredAgents.length ? Math.max(index - 1, 0) : -1)
    } else if (event.key === 'Enter' && agentOptionsOpen && filteredAgents.length) {
      event.preventDefault()
      const agent = filteredAgents[activeAgentIndex >= 0 ? activeAgentIndex : 0]
      if (agent) chooseAgent(agent)
    } else if (event.key === 'Escape') {
      setAgentOptionsOpen(false)
      setAgentQuery('')
      setActiveAgentIndex(-1)
    }
  }

  async function createGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (name.trim().length < 3) {
      setError('Enter a group name with at least 3 characters.')
      return
    }
    if (selectedMembers.length < 3) {
      setError('Select at least 3 members to create a group.')
      return
    }
    if (!leader) {
      setError('Select a group leader from the selected members.')
      return
    }
    if (!treasurer || treasurer.id === leader.id) {
      setError('Select a treasurer who is different from the group leader.')
      return
    }
    if (!assignedAgentName) {
      setError('Select or enter an assigned agent to create a group.')
      return
    }

    const selectedBranch = branches.find(item => item.name === branch)
    if (!selectedBranch) {
      setError('Choose a valid active branch.')
      return
    }
    let createdGroup: LoanGroup | null = null
    try {
      createdGroup = await groupLoanService.createGroup({
        name: name.trim(),
        branchId: selectedBranch.id,
        meetingDay,
        formedOn,
        memberIds: selectedIds,
        leaderMemberId: leader.id,
        treasurerMemberId: treasurer.id,
        center,
        assignedAgentId: assignedAgent?.id,
        assignedAgentName,
      })
      onCreate({
        ...createdGroup,
        center,
        treasurerId: treasurer.id,
        assignedAgentId: assignedAgent?.id,
        assignedAgentName,
      })
      setSuccess(`${createdGroup.name} was created successfully.`)
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Could not create the group.')
      setSuccess('')
      return
    }
    try {
      window.sessionStorage.removeItem(groupDraftStorageKey)
    } catch (storageError) {
      console.error('Unable to clear the saved group creation draft.', storageError)
      setSuccess(`${createdGroup?.name ?? 'Group'} was created, but the saved draft could not be cleared.`)
    }
    setName('')
    setGroupCode(generateGroupCode())
    setSelectedIds([])
    setLeaderId('')
    setTreasurerId('')
  }

  function renderValidation(isValid: boolean, text: string) {
    return (
      <li className={isValid ? 'is-valid' : ''} key={text}>
        {isValid ? <Check size={14} aria-hidden="true" /> : <CircleAlert size={14} aria-hidden="true" />}
        <span>{text}</span>
      </li>
    )
  }

  return (
    <div className="group-loan-page group-create-page">
      <header className="group-dashboard-hero group-create-hero">
        <div>
          <span>GROUP MANAGEMENT</span>
          <h1>Create a group</h1>
          <p>Set up a lending group from existing members. No new member records are created here.</p>
        </div>
        <span className="group-dashboard-hero__scope">
          <UsersRound size={15} aria-hidden="true" /> 3-step group setup
        </span>
      </header>
      <form className="group-create-layout" onSubmit={createGroup}>
        <section className="group-create-card">
          <div className="group-create-card__head">
            <span className="group-loan-wizard__icon"><UsersRound size={20} aria-hidden="true" /></span>
            <div><h2>Group profile</h2><p>Basic details and group assignments</p></div>
            <span className="group-create-step">STEP 01</span>
          </div>
          <div className="group-loan-fields">
            <label>Group name
              <input required value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Udaya Women’s Group" />
            </label>
            <label>Group code
              <input readOnly value={groupCode} />
            </label>
            <label>Branch
              <select value={branch} onChange={event => setBranch(event.target.value)}>
                {branches.map(item => <option key={item.id} value={item.name}>{item.name}</option>)}
              </select>
            </label>
            <label>Meeting day
              <select value={meetingDay} onChange={event => setMeetingDay(event.target.value)}>
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day =>
                  <option key={day}>{day}</option>,
                )}
              </select>
            </label>
            <label>Center
              <select value={center} onChange={event => setCenter(event.target.value)}>
                {centers.map(item => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="group-create-field--wide">Group leader
              <select required disabled={!selectedIds.length} value={leaderId} onChange={event => { setLeaderId(event.target.value); setError('') }}>
                <option value="">{selectedIds.length ? 'Select group leader' : 'Select members first'}</option>
                {selectedMembers.map(member => <option key={member.id} value={member.id}>{member.name} · {member.id}</option>)}
              </select>
            </label>
            {registrationAgents.length > 0 && !agentsError ? (
              <div className="group-create-field--wide group-create-agent-field">
                <label htmlFor="group-create-agent-search">Assigned agent</label>
                <div className="group-create-agent-select">
                  <input
                    id="group-create-agent-search"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={agentOptionsOpen}
                    aria-controls="group-create-agent-options"
                    aria-activedescendant={activeAgentIndex >= 0 ? `group-create-agent-option-${activeAgentIndex}` : undefined}
                    autoComplete="off"
                    required={!assignedAgentId}
                    disabled={agentsLoading}
                    value={agentOptionsOpen ? agentQuery : assignedAgentLabel}
                    onFocus={() => {
                      setAgentQuery('')
                      setAgentOptionsOpen(true)
                      setActiveAgentIndex(-1)
                    }}
                    onBlur={() => {
                      setAgentOptionsOpen(false)
                      setAgentQuery('')
                      setActiveAgentIndex(-1)
                    }}
                    onChange={event => {
                      setAgentQuery(event.target.value)
                      setAssignedAgentId('')
                      setAgentOptionsOpen(true)
                      setActiveAgentIndex(-1)
                      setError('')
                    }}
                    onKeyDown={handleAgentSearchKeyDown}
                    placeholder={agentsLoading ? 'Loading agents…' : 'Search or select an agent'}
                  />
                  <ChevronDown size={16} aria-hidden="true" />
                  {agentOptionsOpen && (
                    <div className="group-create-agent-options" id="group-create-agent-options" role="listbox" aria-label="Registration agents">
                      {filteredAgents.length ? filteredAgents.map((agent, index) => (
                        <button
                          type="button"
                          id={`group-create-agent-option-${index}`}
                          role="option"
                          aria-selected={agent.id === assignedAgentId}
                          className={[
                            agent.id === assignedAgentId ? 'is-selected' : '',
                            index === activeAgentIndex ? 'is-active' : '',
                          ].filter(Boolean).join(' ')}
                          key={agent.id}
                          onMouseDown={event => event.preventDefault()}
                          onClick={() => chooseAgent(agent)}
                        >
                          <span>{agent.first_name} {agent.last_name}</span>
                          <small>{agent.employee_number}</small>
                        </button>
                      )) : (
                        <p>No agents match your search.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <label className="group-create-field--wide">Assigned agent
                <input
                  required
                  disabled={agentsLoading}
                  value={manualAgentName}
                  onChange={event => { setManualAgentName(event.target.value); setError('') }}
                  placeholder={agentsLoading ? 'Loading agents…' : 'Enter agent full name'}
                />
              </label>
            )}
            {agentsError && (
              <p className="group-create-agent-error" role="alert">
                {agentsError} Enter the agent name manually or retry.
                <button type="button" onClick={retryAgentLoad}>Retry</button>
              </p>
            )}
            {!agentsLoading && !agentsError && registrationAgents.length === 0 && (
              <p className="group-create-agent-error" role="status">No active agent records are available. Enter the agent name manually.</p>
            )}
            <label className="group-create-field--wide">Formation date
              <input type="date" value={formedOn} onChange={event => setFormedOn(event.target.value)} />
            </label>
          </div>
        </section>

        <section className="group-create-card group-create-card--members">
          <div className="group-create-card__head">
            <span className="group-loan-wizard__icon"><Check size={19} aria-hidden="true" /></span>
            <div><h2>Select group members</h2><p>Choose at least 3, up to 20 existing members</p></div>
            <span className="group-create-step">STEP 02</span>
            <b>{selectedIds.length} selected</b>
          </div>
          <label className="group-create-member-search">
            <Search size={16} aria-hidden="true" />
            <input value={memberQuery} onChange={event => setMemberQuery(event.target.value)} placeholder="Search by name or member ID" />
          </label>
          <div className="group-create-member-list">
            {filteredMembers.map(member => (
              <label className={selectedIds.includes(member.id) ? 'is-selected' : ''} key={member.id}>
                <input type="checkbox" checked={selectedIds.includes(member.id)} onChange={() => toggleMember(member.id)} />
                <i aria-hidden="true">{member.name.split(/\s+/).slice(0, 2).map(part => part[0] ?? '').join('').toUpperCase()}</i>
                <span><strong>{member.name}</strong><small>{member.id}</small></span>
                <b className={member.kycStatus === 'Verified' ? 'is-verified' : 'is-pending'}>{member.kycStatus}</b>
              </label>
            ))}
            {!filteredMembers.length && <p className="group-create-empty">No members match your search.</p>}
          </div>
        </section>

        <aside className="group-create-summary">
          <div className="group-create-card__head">
            <span className="group-loan-wizard__icon"><Check size={19} aria-hidden="true" /></span>
            <div><h2>Group summary</h2><p>Live preview before creating</p></div>
            <span className="group-create-step">STEP 03</span>
          </div>
          <div className="group-create-summary__body">
            <img className="group-create-summary__image" src={togetherImage} alt="Women standing together" />
            <div className="group-create-summary__group-name">
              <span>Group name</span>
              <strong>{name.trim() || 'Your group name'}</strong>
              <small>{groupCode}</small>
            </div>
            <div className="group-create-summary__count">
              <span>Members</span><strong>{selectedIds.length} / 20</strong>
            </div>
            <div className="group-create-summary__progress" aria-hidden="true">
              <i style={{ width: `${Math.min(selectedIds.length / 20 * 100, 100)}%` }} />
            </div>
            <div className="group-create-summary__field">
              <span>Group leader</span><strong>{leader?.name ?? 'Choose from selected members'}</strong>
            </div>
            <label className="group-create-summary__field">Treasurer
              <select required disabled={!selectedIds.length} value={treasurerId} onChange={event => { setTreasurerId(event.target.value); setError('') }}>
                <option value="">{selectedIds.length ? 'Select treasurer' : 'Select members first'}</option>
                {selectedMembers.filter(member => member.id !== leaderId).map(member => (
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
              </select>
            </label>
            <ul className="group-create-summary__checks">
              {renderValidation(selectedIds.length >= 3, 'Minimum 3 members selected')}
              {renderValidation(Boolean(leader), 'Group leader assigned')}
              {renderValidation(Boolean(treasurer && treasurer.id !== leader?.id), 'Treasurer assigned')}
              {renderValidation(Boolean(assignedAgentName), 'Assigned agent selected')}
            </ul>
            {pendingKycCount > 0 && (
              <p className="group-create-summary__warning">
                {pendingKycCount} selected member{pendingKycCount === 1 ? ' has' : 's have'} pending KYC. This group will need an eligibility review before a loan application.
              </p>
            )}
            {(error || success) && (
              <div className={error ? 'group-loan-alert' : 'group-loan-success'} role={error ? 'alert' : 'status'}>
                {error || success}
              </div>
            )}
            <div className="group-create-summary__actions">
              <button type="submit" className="loan-primary" disabled={agentsLoading || (!assignedAgentId && !manualAgentName.trim())}>
                <UsersRound size={15} aria-hidden="true" /> Create group
              </button>
              <button type="button" className="loan-secondary" onClick={saveAsDraft}>Save as draft</button>
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}
