import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import axios from 'axios'
import {
  ArrowDownRight,
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarDays,
  Calculator,
  Check,
  CircleAlert,
  Clock3,
  Coins,
  Download,
  FileCheck2,
  PiggyBank,
  Search,
  ShieldCheck,
  UsersRound,
  Wallet,
  X,
} from 'lucide-react'
import { formatLoanCurrency, exportLoanCsv } from '../../loans/personal/utils/loanFormatting'
import { notifyError, notifySuccess, notifyWarning } from '../../../services/notifications'
import type { RDAccount, RDAccountDetails as RDAccountDetailsRecord, RDAccountPayment, RDCollector, RDFrequency, RDMember, RDStatus } from '../types'
import RDAccountDetails from './RDAccountDetails'
import { termDepositsApi, type RDAccountPage } from '../services/termDepositsApi'
import {
  addFrequencyPeriods,
  calculateRDMaturity,
  formatRDDate,
  getDaysUntil,
  getLocalDateInputValue,
  getRDInstallmentSchedule,
  isValidRDDate,
} from '../utils/rdCalculations'
import '../styles/term-deposits.css'

const rdViews = [
  'RD Dashboard',
  'Open RD Account',
  'RD Accounts',
  'RD Collection',
  'Overdue RD',
  'Maturity and Closure',
  'RD Calculator',
]

const defaultProductName = 'Term Deposit (RD)'
const frequencyOptions: RDFrequency[] = ['Daily', 'Weekly', 'Monthly', 'Yearly']

function getRequestErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ error?: string; message?: string }>(error)) {
    return error.response?.data?.error ?? error.response?.data?.message ?? error.message
  }
  return error instanceof Error ? error.message : fallback
}
function getMaxLockPeriods(startDate: string, maturityDate: string, frequency: RDFrequency) {
  let maxPeriods = 0
  for (let periods = 1; periods <= 1000; periods += 1) {
    if (addFrequencyPeriods(startDate, periods, frequency) > maturityDate) break
    maxPeriods = periods
  }
  return maxPeriods
}

function getAccountNextDue(account: RDAccount) {
  if (account.nextDueDate) return account.nextDueDate
  return getRDInstallmentSchedule(
    account.startDate,
    account.tenurePeriods,
    account.installmentAmount,
    account.frequency,
    account.paidInstallments,
    getLocalDateInputValue(),
    account.gracePeriodDays,
  ).find(installment => installment.status === 'Due' || installment.status === 'Overdue')?.dueDate ?? '—'
}

function getAccountDaysPastDue(account: RDAccount) {
  const dueDate = getAccountNextDue(account)
  return Math.max(
    account.daysOverdue,
    dueDate === '—' ? 0 : Math.max(0, -getDaysUntil(dueDate)),
  )
}

function isAccountOverdue(account: RDAccount) {
  return account.status === 'Overdue'
    || (account.status === 'Active' && getAccountDaysPastDue(account) > account.gracePeriodDays)
}

function getAccountDisplayStatus(account: RDAccount): RDStatus {
  return isAccountOverdue(account) ? 'Overdue' : account.status
}

function getAccountStatusClass(status: RDStatus) {
  return `rd-status rd-status--${status.toLowerCase()}`
}

function getPaidAmount(account: RDAccount) {
  return account.installmentAmount * account.paidInstallments
}

function getLockPeriodEndDate(account: RDAccount) {
  return addFrequencyPeriods(account.startDate, account.lockPeriod, account.lockPeriodFrequency)
}

function isEarlyClosureAllowed(account: RDAccount) {
  const today = getLocalDateInputValue()
  return (account.status === 'Active' || account.status === 'Overdue')
    && today >= getLockPeriodEndDate(account)
    && today < account.maturityDate
}

function RDStatusBadge({ status }: { status: RDStatus }) {
  return <span className={getAccountStatusClass(status)}>{status}</span>
}

function PageHeading({ view }: { view: string }) {
  const descriptions: Record<string, string> = {
    'RD Dashboard': 'A clear view of recurring deposits, collections and upcoming maturities.',
    'Open RD Account': 'Open a recurring deposit for an existing KYC-verified member.',
    'RD Accounts': 'Search and review recurring deposit accounts across branches.',
    'RD Collection': 'Record scheduled instalments and review collection progress.',
    'Overdue RD': 'Prioritize missed instalments and follow up on overdue RD accounts.',
    'Maturity and Closure': 'Review accounts nearing maturity and manage maturity or early closure.',
    'RD Calculator': 'Estimate recurring deposits, interest earnings and maturity value.',
  }
  return (
    <header className="rd-page-heading">
      <div>
        <span>RECURRING DEPOSIT</span>
        <h1>{view}</h1>
        <p>{descriptions[view] ?? descriptions['RD Dashboard']}</p>
      </div>
      <span className="rd-page-heading__tag"><PiggyBank size={17} /> Term deposit portfolio</span>
    </header>
  )
}

export default function TermDepositWorkspace({
  activeView,
  onViewChange,
}: {
  activeView: string
  onViewChange: (view: string) => void
}) {
  const [accounts, setAccounts] = useState<RDAccount[]>([])
  const [accountTotal, setAccountTotal] = useState(0)
  const [accountPage, setAccountPage] = useState(1)
  const [accountReloadKey, setAccountReloadKey] = useState(0)
  const [accountSummary, setAccountSummary] = useState<RDAccountPage['summary']>({
    totalAccounts: 0,
    activeCount: 0,
    overdueCount: 0,
    maturedCount: 0,
    maturingSoonCount: 0,
    annualizedDeposits: 0,
    portfolioValue: 0,
    branches: [],
  })
  const [members, setMembers] = useState<RDMember[]>([])
  const [collectors, setCollectors] = useState<RDCollector[]>([])
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null)
  const [selectedAccountDetails, setSelectedAccountDetails] = useState<RDAccountDetailsRecord | null>(null)
  const [dataError, setDataError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [memberSearch, setMemberSearch] = useState('')
  const [selectedMemberId, setSelectedMemberId] = useState('')
  const [selectedMemberCache, setSelectedMemberCache] = useState<RDMember | null>(null)
  const [productName, setProductName] = useState(defaultProductName)
  const [annualRate, setAnnualRate] = useState('6.5')
  const [installmentAmount, setInstallmentAmount] = useState('1000')
  const [frequency, setFrequency] = useState<RDFrequency>('Monthly')
  const [tenurePeriods, setTenurePeriods] = useState('12')
  const [lockPeriod, setLockPeriod] = useState('3')
  const [lockPeriodFrequency, setLockPeriodFrequency] = useState<RDFrequency>('Monthly')
  const [gracePeriodDays, setGracePeriodDays] = useState('5')
  const [startDate, setStartDate] = useState(getLocalDateInputValue)
  const [collectedById, setCollectedById] = useState('')
  const [nomineeName, setNomineeName] = useState('')
  const [nomineeRelationship, setNomineeRelationship] = useState('Husband')
  const [nomineeDateOfBirth, setNomineeDateOfBirth] = useState('')
  const [nomineeProof, setNomineeProof] = useState('Aadhaar (on file)')
  const [formError, setFormError] = useState('')
  const [query, setQuery] = useState('')
  const [debouncedAccountQuery, setDebouncedAccountQuery] = useState('')
  const latestDebouncedAccountQuery = useRef(debouncedAccountQuery)
  const [branchFilter, setBranchFilter] = useState('All branches')
  const [statusFilter, setStatusFilter] = useState('')
  const [closureAccountId, setClosureAccountId] = useState<string | null>(null)
  const [closureType, setClosureType] = useState<'Maturity' | 'Early'>('Early')
  const [closureReference, setClosureReference] = useState('')
  const [closureReason, setClosureReason] = useState('')
  const [calculatorAmount, setCalculatorAmount] = useState('')
  const [calculatorRate, setCalculatorRate] = useState('')
  const [calculatorFrequency, setCalculatorFrequency] = useState<RDFrequency | ''>('')
  const [calculatorTenure, setCalculatorTenure] = useState('')
  const [calculatorStartDate, setCalculatorStartDate] = useState('')
  const currentView = rdViews.includes(activeView) ? activeView : 'RD Dashboard'
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextQuery = query.trim().toLowerCase()
      if (nextQuery === latestDebouncedAccountQuery.current) return
      latestDebouncedAccountQuery.current = nextQuery
      setAccountPage(1)
      setIsLoading(true)
      setDataError('')
      setDebouncedAccountQuery(nextQuery)
    }, 350)
    return () => window.clearTimeout(timeout)
  }, [query])
  const selectedMember = members.find(member => member.id === selectedMemberId) ?? selectedMemberCache
  const accountQuery = useMemo(() => ({
    search: currentView === 'RD Accounts' ? debouncedAccountQuery || undefined : undefined,
    branch: currentView === 'RD Accounts' && branchFilter !== 'All branches' ? branchFilter : undefined,
    status: currentView === 'RD Accounts' ? statusFilter || undefined
      : currentView === 'RD Collection' ? 'Open'
        : currentView === 'Overdue RD' ? 'Overdue'
          : currentView === 'Maturity and Closure' ? 'Maturity' : undefined,
    memberId: currentView === 'Open RD Account' ? selectedMember?.id : undefined,
    page: currentView === 'RD Dashboard' ? 1 : accountPage,
    limit: currentView === 'RD Dashboard' ? 5 : 25,
  }), [accountPage, branchFilter, currentView, debouncedAccountQuery, selectedMember?.id, statusFilter])
  const annualRateValue = Number(annualRate)
  const gracePeriodDaysValue = Number(gracePeriodDays)
  const tenurePeriodCount = Number(tenurePeriods)
  const validTenurePeriodCount = Number.isInteger(tenurePeriodCount) && tenurePeriodCount >= 1
    ? tenurePeriodCount
    : 0
  const amountValue = Math.max(0, Number(installmentAmount) || 0)
  const calculationStartDate = isValidRDDate(startDate) ? startDate : getLocalDateInputValue()
  const previewMaturity = calculateRDMaturity(
    amountValue,
    Number.isFinite(annualRateValue) ? annualRateValue : 0,
    validTenurePeriodCount,
    frequency,
    calculationStartDate,
  )
  const previewMaturityDate = isValidRDDate(startDate) && validTenurePeriodCount
    ? addFrequencyPeriods(startDate, validTenurePeriodCount, frequency)
    : ''
  const previewSchedule = previewMaturityDate
    ? getRDInstallmentSchedule(startDate, validTenurePeriodCount, amountValue, frequency, 0, getLocalDateInputValue(), gracePeriodDaysValue)
    : []
  const maxLockPeriod = previewMaturityDate
    ? getMaxLockPeriods(startDate, previewMaturityDate, lockPeriodFrequency)
    : 1000
  const selectedMemberAccountCount = selectedMember
    ? accountSummary.activeCount
    : 0
  const filteredMembers = members
  const filteredAccounts = accounts
  const activeAccounts = accounts.filter(account => account.status === 'Active' || account.status === 'Overdue')
  const overdueAccounts = accounts.filter(isAccountOverdue)
  const activeAccountCount = accountSummary.activeCount
  const overdueAccountCount = accountSummary.overdueCount
  const maturedAccountCount = accountSummary.maturedCount
  useEffect(() => {
    const controller = new AbortController()
    async function loadAccounts() {
      try {
        const result = await termDepositsApi.listAccounts(accountQuery, controller.signal)
        if (controller.signal.aborted) return
        setAccounts(result.data)
        setAccountTotal(result.total)
        setAccountSummary(result.summary)
      } catch (error) {
        if (!controller.signal.aborted) {
          setDataError(getRequestErrorMessage(error, 'Could not load RD accounts.'))
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }
    void loadAccounts()
    return () => controller.abort()
  }, [accountQuery, accountReloadKey])

  useEffect(() => {
    const controller = new AbortController()
    void termDepositsApi.listMembers(memberSearch, controller.signal)
      .then(setMembers)
      .catch(error => {
        if (!controller.signal.aborted) {
          setDataError(getRequestErrorMessage(error, 'Could not load members.'))
        }
      })
    return () => controller.abort()
  }, [memberSearch])

  useEffect(() => {
    const controller = new AbortController()
    void termDepositsApi.listCollectors(controller.signal)
      .then(setCollectors)
      .catch(error => {
        if (!controller.signal.aborted) {
          setDataError(getRequestErrorMessage(error, 'Could not load collectors.'))
        }
      })
    return () => controller.abort()
  }, [])
  const totalAnnualizedDeposits = accountSummary.annualizedDeposits
  const totalPortfolioValue = accountSummary.portfolioValue
  const closureAccount = accounts.find(account => account.id === closureAccountId)
  const calculatorAmountValue = Number(calculatorAmount)
  const calculatorRateValue = Number(calculatorRate)
  const calculatorTenureCount = Number(calculatorTenure)
  const calculatorInputsReady = calculatorAmount.trim() !== ''
    && Number.isFinite(calculatorAmountValue)
    && calculatorAmountValue >= 100
    && calculatorRate.trim() !== ''
    && Number.isFinite(calculatorRateValue)
    && calculatorRateValue >= 0
    && calculatorRateValue <= 30
    && calculatorFrequency !== ''
    && Number.isInteger(calculatorTenureCount)
    && calculatorTenureCount >= 1
    && calculatorTenureCount <= 1000
    && isValidRDDate(calculatorStartDate)
  const calculatorResult = calculatorFrequency !== '' && calculatorInputsReady
    ? calculateRDMaturity(
      calculatorAmountValue,
      calculatorRateValue,
      calculatorTenureCount,
      calculatorFrequency,
      calculatorStartDate,
    )
    : null
  const calculatorSchedule = calculatorFrequency !== '' && calculatorInputsReady
    ? getRDInstallmentSchedule(
      calculatorStartDate,
      calculatorTenureCount,
      calculatorAmountValue,
      calculatorFrequency,
      0,
    )
    : []

  function changeView(view: string) {
    setSelectedAccountId(null)
    setSelectedAccountDetails(null)
    setFormError('')
    setAccountPage(1)
    setIsLoading(true)
    setDataError('')
    onViewChange(view)
  }

  async function openAccountDetails(accountId: string) {
    setDataError('')
    setSelectedAccountId(accountId)
    setSelectedAccountDetails(null)
    try {
      const result = await termDepositsApi.getAccount(accountId)
      setSelectedAccountDetails(result.account)
    } catch (error) {
      setDataError(getRequestErrorMessage(error, 'Could not load RD account details.'))
      setSelectedAccountId(null)
    }
  }

  function adjustLockPeriodForMaturity(
    baseStartDate: string,
    maturityDate: string,
    periodFrequency = lockPeriodFrequency,
  ) {
    const maxPeriods = getMaxLockPeriods(baseStartDate, maturityDate, periodFrequency)
    setLockPeriod(current => {
      const currentValue = Number(current)
      return Number.isInteger(currentValue) && currentValue <= maxPeriods
        ? current
        : String(maxPeriods)
    })
  }

  async function createAccount(status: 'Active' | 'Draft') {
    if (!selectedMember || selectedMember.kycStatus !== 'Verified') {
      setFormError('Select a KYC-verified member before opening an RD account.')
      return
    }
    if (!Number.isFinite(amountValue) || amountValue < 100 || amountValue % 100 !== 0) {
      setFormError('Instalment amount must be at least ₹100 and in ₹100 increments.')
      return
    }
    if (!Number.isInteger(tenurePeriodCount) || tenurePeriodCount < 1 || tenurePeriodCount > 1000) {
      setFormError('Tenure must be a whole number between 1 and 1,000 selected-frequency periods.')
      return
    }
    const lockPeriodCount = Number(lockPeriod)
    if (!Number.isInteger(lockPeriodCount) || lockPeriodCount < 0 || lockPeriodCount > 1000) {
      setFormError('Lock period must be a whole number between 0 and 1,000 periods.')
      return
    }
    if (!productName.trim()) {
      setFormError('Enter an RD product name.')
      return
    }
    if (!annualRate.trim() || !Number.isFinite(annualRateValue) || annualRateValue < 0 || annualRateValue > 30) {
      setFormError('Annual interest rate must be between 0% and 30%.')
      return
    }
    if (!gracePeriodDays.trim() || !Number.isInteger(gracePeriodDaysValue) || gracePeriodDaysValue < 0 || gracePeriodDaysValue > 30) {
      setFormError('Grace period must be a whole number between 0 and 30 days.')
      return
    }
    if (!isValidRDDate(startDate) || !isValidRDDate(nomineeDateOfBirth)) {
      setFormError('Enter valid start and nominee birth dates.')
      return
    }
    const maturityDate = addFrequencyPeriods(startDate, tenurePeriodCount, frequency)
    if (addFrequencyPeriods(startDate, lockPeriodCount, lockPeriodFrequency) > maturityDate) {
      setFormError('Lock period cannot be longer than the RD tenure.')
      return
    }
    if (!nomineeName.trim() || !nomineeDateOfBirth || !nomineeProof) {
      setFormError('Complete the nominee details and identity proof before continuing.')
      return
    }
    setIsSubmitting(true)
    try {
      const account = await termDepositsApi.createAccount({
        memberId: selectedMember.id,
        nomineeName: nomineeName.trim(),
        nomineeRelationship,
        nomineeDateOfBirth,
        nomineeProof,
        productName: productName.trim(),
        installmentAmount: amountValue,
        frequency,
        annualRate: annualRateValue,
        tenurePeriods: tenurePeriodCount,
        lockPeriod: lockPeriodCount,
        lockPeriodFrequency,
        gracePeriodDays: gracePeriodDaysValue,
        startDate,
        ...(collectedById ? { collectedById } : {}),
        status,
      })
      setAccounts(current => [account, ...current.filter(item => item.id !== account.id)])
      setFormError('')
      changeView('RD Accounts')
      notifySuccess(`${status === 'Draft' ? 'Draft' : 'RD account'} ${account.id} ${status === 'Draft' ? 'saved' : 'opened'} for ${selectedMember.name}.`)
    } catch (error) {
      notifyError(getRequestErrorMessage(error, 'Could not save the RD account.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleOpenSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void createAccount('Active')
  }

  async function recordRDAccountPayment(
    accountId: string,
    paymentMethod: RDAccountPayment['paymentMethod'],
    reference?: string,
  ) {
    setDataError('')
    setIsSubmitting(true)
    try {
      const result = await termDepositsApi.collect(accountId, {
        paymentMethod,
        ...(reference?.trim() ? { reference: reference.trim() } : {}),
        idempotencyKey: crypto.randomUUID(),
      })
      setAccounts(current => current.map(account => account.id === accountId ? result.account : account))
      setSelectedAccountDetails(result.account)
      notifySuccess(`Collected ${formatLoanCurrency(result.payment.amount)} for ${result.account.member.name} · ${accountId}.`)
      return result.payment
    } catch (error) {
      const message = getRequestErrorMessage(error, 'Could not record the RD collection.')
      setDataError(message)
      notifyError(message)
      throw error
    } finally {
      setIsSubmitting(false)
    }
  }

  function collectNextInstallment(accountId: string) {
    const account = accounts.find(item => item.id === accountId)
    if (!account || (account.status !== 'Active' && account.status !== 'Overdue')) return
    if (account.paidInstallments >= account.tenurePeriods) {
      notifyWarning(`${account.id} has no unpaid instalments remaining.`)
      return
    }
    void recordRDAccountPayment(accountId, 'Cash').catch(() => undefined)
  }

  async function closeAccount(account: RDAccount) {
    setDataError('')
    setIsSubmitting(true)
    try {
      const updated = await termDepositsApi.closeAccount(account.id, {
        type: closureType,
        reference: closureReference.trim(),
        ...(closureReason.trim() ? { reason: closureReason.trim() } : {}),
      })
      setAccounts(current => current.map(item => item.id === account.id ? updated : item))
      setSelectedAccountDetails(updated)
      setClosureAccountId(null)
      setClosureReference('')
      setClosureReason('')
      notifySuccess(`${account.id} closed. Payout recorded: ${formatLoanCurrency(updated.payoutAmount ?? 0)}.`)
    } catch (error) {
      const message = getRequestErrorMessage(error, 'Could not close the RD account.')
      setDataError(message)
      notifyError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  function renderAccountRows(rows: RDAccount[]) {
    return rows.map(account => (
      <tr key={account.id}>
        <td><strong>{account.id}</strong><small>{account.productName} · {account.member.id}</small></td>
        <td><strong>{account.member.name}</strong><small>{account.member.mobile} · {account.member.branch}</small></td>
        <td>{formatLoanCurrency(account.installmentAmount)}<small>{account.frequency}</small></td>
        <td>{account.annualRate}% p.a.<small>{account.tenurePeriods} {account.frequency.toLowerCase()} periods · {account.gracePeriodDays}-day grace</small></td>
        <td>{formatLoanCurrency(account.payoutAmount ?? account.maturityAmount)}<small>{formatRDDate(account.maturityDate)}</small></td>
        <td><RDStatusBadge status={getAccountDisplayStatus(account)} /></td>
      </tr>
    ))
  }

  function renderAccountPagination(label: string) {
    const pageCount = Math.max(1, Math.ceil(accountTotal / 25))
    return (
      <nav className="loan-member-list-pagination" aria-label={label}>
        <span>Page {accountPage} of {pageCount}</span>
        <div>
          <button type="button" disabled={isLoading || accountPage <= 1} onClick={() => { setIsLoading(true); setDataError(''); setAccountPage(page => page - 1) }}>Previous</button>
          <button type="button" disabled={isLoading || accountPage >= pageCount} onClick={() => { setIsLoading(true); setDataError(''); setAccountPage(page => page + 1) }}>Next</button>
        </div>
      </nav>
    )
  }

  function renderDashboard() {
    const metrics = [
      { label: 'Active RD accounts', value: activeAccountCount.toLocaleString('en-IN'), detail: 'Open recurring deposits', icon: PiggyBank, tone: 'blue' },
      { label: 'Annualized deposits', value: formatLoanCurrency(totalAnnualizedDeposits), detail: 'Based on each account frequency', icon: Coins, tone: 'teal' },
      { label: 'Portfolio at maturity', value: formatLoanCurrency(totalPortfolioValue), detail: 'Projected value of active RDs', icon: Wallet, tone: 'blue' },
      { label: 'Overdue accounts', value: overdueAccountCount.toLocaleString('en-IN'), detail: 'Require collection follow-up', icon: CircleAlert, tone: 'amber' },
    ]
    return (
      <>
        <PageHeading view="RD Dashboard" />
        <section className="rd-metrics" aria-label="Recurring deposit portfolio metrics">
          {metrics.map(({ label, value, detail, icon: Icon, tone }) => (
            <article className={`rd-metric rd-metric--${tone}`} key={label}>
              <span><Icon size={20} /></span><small>{label}</small><strong>{value}</strong><p>{detail}</p>
            </article>
          ))}
        </section>
        <section className="rd-shortcuts" aria-label="Recurring deposit actions">
          <button type="button" onClick={() => changeView('Open RD Account')}><PiggyBank /><span><strong>Open RD account</strong><small>Start a recurring deposit for a member</small></span><ArrowRight /></button>
          <button type="button" onClick={() => changeView('RD Collection')}><Banknote /><span><strong>Collect instalments</strong><small>{activeAccountCount} accounts with scheduled deposits</small></span><ArrowRight /></button>
          <button type="button" onClick={() => changeView('Maturity and Closure')}><CalendarDays /><span><strong>Maturity and closure</strong><small>{maturedAccountCount} account{maturedAccountCount === 1 ? '' : 's'} ready for review</small></span><ArrowRight /></button>
        </section>
        <section className="rd-panel rd-dashboard-accounts">
          <header className="rd-panel__heading"><div><h2>Recent RD accounts</h2><p>Account balances and upcoming maturity dates</p></div><button type="button" onClick={() => changeView('RD Accounts')}>View all <ArrowRight size={16} /></button></header>
          <div className="rd-table-wrap">
            <table className="rd-table">
              <thead><tr><th>RD account</th><th>Member</th><th>Instalment amount</th><th>Maturity value</th><th>Maturity date</th><th>Status</th></tr></thead>
              <tbody>{renderAccountRows(accounts.slice(0, 5))}</tbody>
            </table>
          </div>
        </section>
      </>
    )
  }

  function renderOpenAccount() {
    return (
      <>
        <PageHeading view="Open RD Account" />
        <p className="rd-intro-note"><BadgeCheck size={17} /> Open a recurring deposit for an existing member. Only KYC-verified members can open an RD.</p>
        {formError && <p className="rd-form-error" role="alert"><CircleAlert size={17} />{formError}</p>}
        <form className="rd-open-layout" onSubmit={handleOpenSubmit}>
          <div className="rd-open-fields">
            <section className="rd-panel rd-member-panel">
              <header className="rd-panel__heading"><span className="rd-section-icon"><UsersRound /></span><div><h2>Member</h2><p>Choose an eligible member</p></div><span className="rd-step-tag">01</span></header>
              <label className="rd-search"><Search size={17} /><input value={memberSearch} onChange={event => setMemberSearch(event.target.value)} placeholder="Search by name, phone or member ID" /></label>
              <div className="rd-member-options">
                {filteredMembers.map(member => {
                  const selected = member.id === selectedMemberId
                  return (
                    <button
                      className={`rd-member-option${selected ? ' is-selected' : ''}`}
                      type="button"
                      key={member.id}
                      disabled={member.kycStatus !== 'Verified'}
                      onClick={() => {
                        setSelectedMemberId(member.id)
                        setSelectedMemberCache(member)
                        setFormError('')
                      }}
                    >
                      <span className="rd-member-avatar">{member.name.split(' ').map(part => part[0]).join('').slice(0, 2)}</span>
                      <span className="rd-member-option__details"><strong>{member.name}</strong><small>{member.id} · {member.mobile} · {member.groupName}</small></span>
                      <span className={`rd-kyc-badge${member.kycStatus === 'Verified' ? ' is-verified' : ' is-pending'}`}>{member.kycStatus === 'Verified' ? <Check size={13} /> : <CircleAlert size={13} />}{member.kycStatus}</span>
                    </button>
                  )
                })}
                {!filteredMembers.length && <p className="rd-empty">No eligible members match your search.</p>}
              </div>
              <p className="rd-member-count">Existing RD accounts: <strong>{selectedMemberAccountCount} active</strong></p>
            </section>

            <section className="rd-panel rd-nominee-panel">
              <header className="rd-panel__heading"><span className="rd-section-icon rd-section-icon--teal"><ShieldCheck /></span><div><h2>Nominee</h2><p>Who receives the maturity amount</p></div><span className="rd-step-tag">02</span></header>
              <div className="rd-form-grid">
                <label className="rd-field rd-field--wide">Nominee name<input required value={nomineeName} onChange={event => setNomineeName(event.target.value)} placeholder="Enter nominee full name" /></label>
                <label className="rd-field">Relationship<select value={nomineeRelationship} onChange={event => setNomineeRelationship(event.target.value)}><option>Husband</option><option>Wife</option><option>Son</option><option>Daughter</option><option>Parent</option><option>Other</option></select></label>
                <label className="rd-field">Date of birth<input required type="date" value={nomineeDateOfBirth} onChange={event => setNomineeDateOfBirth(event.target.value)} /></label>
                <label className="rd-field rd-field--wide">Nominee ID proof<select value={nomineeProof} onChange={event => setNomineeProof(event.target.value)}><option>Aadhaar (on file)</option><option>PAN (on file)</option><option>Voter ID (on file)</option></select></label>
              </div>
            </section>

            <section className="rd-panel rd-deposit-panel">
              <header className="rd-panel__heading"><span className="rd-section-icon rd-section-icon--teal"><Wallet /></span><div><h2>Deposit details</h2><p>Choose the product, frequency, amount and tenure</p></div><span className="rd-step-tag">03</span></header>
              <div className="rd-form-grid">
                <label className="rd-field">RD product name<input required value={productName} onChange={event => setProductName(event.target.value)} /></label>
                <label className="rd-field">Annual interest rate (%)<input required type="number" min="0" max="30" step="0.05" value={annualRate} onChange={event => setAnnualRate(event.target.value)} /></label>
                <label className="rd-field">Frequency<select value={frequency} onChange={event => {
                  const nextFrequency = event.target.value as RDFrequency
                  setFrequency(nextFrequency)
                  if (isValidRDDate(startDate) && validTenurePeriodCount) {
                    adjustLockPeriodForMaturity(startDate, addFrequencyPeriods(startDate, validTenurePeriodCount, nextFrequency))
                  }
                }}>{frequencyOptions.map(option => <option key={option}>{option}</option>)}</select></label>
                <label className="rd-field">Instalment amount (₹)<input required type="number" min="100" step="100" value={installmentAmount} onChange={event => setInstallmentAmount(event.target.value)} /></label>
                <label className="rd-field">Tenure ({frequency.toLowerCase()} deposits)<input required type="number" min="1" max="1000" step="1" value={tenurePeriods} onChange={event => {
                  const nextTenure = event.target.value
                  setTenurePeriods(nextTenure)
                  const nextPeriodCount = Number(nextTenure)
                  if (isValidRDDate(startDate) && Number.isInteger(nextPeriodCount) && nextPeriodCount > 0) {
                    adjustLockPeriodForMaturity(startDate, addFrequencyPeriods(startDate, nextPeriodCount, frequency))
                  }
                }} /><small className="rd-field__hint">Enter the number of instalments at the selected frequency.</small></label>
                <label className="rd-field">Lock period frequency<select value={lockPeriodFrequency} onChange={event => {
                  const nextFrequency = event.target.value as RDFrequency
                  setLockPeriodFrequency(nextFrequency)
                  if (isValidRDDate(startDate) && validTenurePeriodCount) {
                    adjustLockPeriodForMaturity(
                      startDate,
                      addFrequencyPeriods(startDate, validTenurePeriodCount, frequency),
                      nextFrequency,
                    )
                  }
                }}>{frequencyOptions.map(option => <option key={option}>{option}</option>)}</select></label>
                <label className="rd-field">Lock period ({lockPeriodFrequency.toLowerCase()} periods)<input required type="number" min="0" max={maxLockPeriod} step="1" value={lockPeriod} onChange={event => setLockPeriod(event.target.value)} /><small className="rd-field__hint">{Number(lockPeriod) === 0 ? 'No early-closure lock.' : `No premature closure before ${isValidRDDate(startDate) ? formatRDDate(addFrequencyPeriods(startDate, Number(lockPeriod) || 0, lockPeriodFrequency)) : 'the lock period ends'}.`}</small></label>
                <label className="rd-field">Grace period (days)<input required type="number" min="0" max="30" step="1" value={gracePeriodDays} onChange={event => setGracePeriodDays(event.target.value)} /><small className="rd-field__hint">Late fee applies after the grace period.</small></label>
                <label className="rd-field">Start date<input required type="date" value={startDate} onChange={event => {
                  const nextStartDate = event.target.value
                  setStartDate(nextStartDate)
                  if (isValidRDDate(nextStartDate) && validTenurePeriodCount) {
                    adjustLockPeriodForMaturity(nextStartDate, addFrequencyPeriods(nextStartDate, validTenurePeriodCount, frequency))
                  }
                }} /></label>
                <label className="rd-field">Collected by<select value={collectedById} onChange={event => setCollectedById(event.target.value)}><option value="">Select collector</option>{collectors.map(collector => <option key={collector.id} value={collector.id}>{collector.name}</option>)}</select></label>
              </div>
            </section>
          </div>

          <aside className="rd-opening-summary">
            <div className="rd-maturity-card">
              <span>{previewMaturityDate ? `Estimated maturity amount on ${formatRDDate(previewMaturityDate)}` : 'Maturity date appears after selecting a start date'}</span>
              <strong>{formatLoanCurrency(previewMaturity.maturityAmount)}</strong>
              <div><span>Your deposits<b>{formatLoanCurrency(previewMaturity.totalDeposited)}</b></span><span>Interest earned<b>{formatLoanCurrency(previewMaturity.interestEarned)}</b></span><span>Rate (compounded quarterly)<b>{(Number.isFinite(annualRateValue) ? annualRateValue : 0)}% p.a.</b></span></div>
            </div>
            <section className="rd-panel rd-preview-schedule">
              <header><h2>Instalment schedule</h2><span>First {Math.min(4, previewSchedule.length)} of {previewSchedule.length}</span></header>
              <div className="rd-table-wrap"><table className="rd-table rd-schedule-table"><thead><tr><th>#</th><th>Due date</th><th>Amount</th><th>Status</th></tr></thead><tbody>{previewSchedule.slice(0, 4).map(installment => <tr key={installment.number}><td>{installment.number}</td><td>{formatRDDate(installment.dueDate)}</td><td>{formatLoanCurrency(installment.amount)}</td><td><span className={`rd-installment-status rd-installment-status--${installment.status === 'Due' ? 'due' : 'collected'}`}>{installment.status}</span></td></tr>)}</tbody></table></div>
              <p>Showing {Math.min(4, previewSchedule.length)} of {previewSchedule.length} instalments</p>
            </section>
            <section className="rd-policy-card"><span><Clock3 size={16} />Grace period<b>{gracePeriodDaysValue || 0} days</b></span><span><CircleAlert size={16} />Late fees<b>Product policy</b></span><span><ArrowDownRight size={16} />Early closure<b>Server-calculated payout</b></span></section>
            <button className="rd-primary-action" type="submit" disabled={isSubmitting}><PiggyBank size={17} />{isSubmitting ? 'Saving…' : 'Open RD account'}</button>
            <button className="rd-secondary-action" type="button" disabled={isSubmitting} onClick={() => void createAccount('Draft')}>Save as draft</button>
          </aside>
        </form>
      </>
    )
  }

  function renderAccounts() {
    const branches = ['All branches', ...accountSummary.branches]
    if (selectedAccountId) {
      if (!selectedAccountDetails) {
        return <div className="rd-empty" role="status">Loading RD account details…</div>
      }
      return (
        <RDAccountDetails
          account={selectedAccountDetails}
          payments={selectedAccountDetails.payments}
          isSubmitting={isSubmitting}
          onBack={() => {
            setSelectedAccountId(null)
            setSelectedAccountDetails(null)
          }}
          onRecordRepayment={payment => recordRDAccountPayment(selectedAccountDetails.id, payment.paymentMethod, payment.reference)}
        />
      )
    }
    return (
      <>
        <PageHeading view="RD Accounts" />
        <section className="rd-summary-strip">
          <article><span>Total accounts</span><strong>{accountSummary.totalAccounts}</strong></article>
          <article><span>Active</span><strong>{activeAccountCount - overdueAccountCount}</strong></article>
          <article><span>Annualized deposits</span><strong>{formatLoanCurrency(totalAnnualizedDeposits)}</strong></article>
        </section>
        <section className="rd-panel rd-list-panel">
          <div className="rd-toolbar">
            <label className="rd-search"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search RD account, member or phone" /></label>
            <label><span>Branch</span><select value={branchFilter} onChange={event => { setBranchFilter(event.target.value); setAccountPage(1); setIsLoading(true); setDataError('') }}>{branches.map(branch => <option key={branch}>{branch}</option>)}</select></label>
            <label><span>Status</span><select value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setAccountPage(1); setIsLoading(true); setDataError('') }}><option value="">All statuses</option><option>Active</option><option>Overdue</option><option>Matured</option><option>Closed</option><option>Draft</option></select></label>
            <button type="button" className="rd-export-button" onClick={() => exportLoanCsv('rd-accounts.csv', filteredAccounts.map(account => ({ Account: account.id, Product: account.productName, Member: account.member.name, Branch: account.member.branch, Frequency: account.frequency, TenurePeriods: account.tenurePeriods, InstallmentAmount: account.installmentAmount, Rate: account.annualRate, LockPeriod: account.lockPeriod, LockPeriodFrequency: account.lockPeriodFrequency, LockPeriodEnd: getLockPeriodEndDate(account), GracePeriodDays: account.gracePeriodDays, MaturityValue: account.maturityAmount, MaturityDate: account.maturityDate, Status: getAccountDisplayStatus(account) })))}><Download size={16} />Export CSV</button>
          </div>
          <div className="rd-table-wrap"><table className="rd-table rd-account-table"><thead><tr><th>RD account</th><th>Member</th><th>Instalment amount</th><th>Rate / tenure</th><th>Lock period ends</th><th>Maturity value</th><th>Next due</th><th>Status</th></tr></thead><tbody>{filteredAccounts.map(account => <tr key={account.id}><td><button type="button" className="rd-account-link" onClick={() => void openAccountDetails(account.id)} aria-label={`View RD account ${account.id}`}>{account.id}</button><small>{account.productName}</small></td><td><strong>{account.member.name}</strong><small>{account.member.id} · {account.member.branch}</small></td><td>{formatLoanCurrency(account.installmentAmount)}<small>{account.frequency}</small></td><td>{account.annualRate}% p.a.<small>{account.tenurePeriods} {account.frequency.toLowerCase()} deposits · {account.lockPeriod === 0 ? 'No lock' : `${account.lockPeriod} ${account.lockPeriodFrequency.toLowerCase()} lock`} · {account.gracePeriodDays}-day grace</small></td><td>{formatRDDate(getLockPeriodEndDate(account))}<small>{isEarlyClosureAllowed(account) ? 'Early closure unlocked' : account.status === 'Active' || account.status === 'Overdue' ? `${Math.max(0, getDaysUntil(getLockPeriodEndDate(account)))} days remaining` : 'Not applicable'}</small></td><td>{formatLoanCurrency(account.payoutAmount ?? account.maturityAmount)}<small>{formatRDDate(account.maturityDate)}</small></td><td>{getAccountNextDue(account) === '—' ? '—' : formatRDDate(getAccountNextDue(account))}</td><td><RDStatusBadge status={getAccountDisplayStatus(account)} /></td></tr>)}</tbody></table>{filteredAccounts.length === 0 && <div className="rd-empty"><Search /><strong>No RD accounts found</strong><span>Try changing your search or filters.</span></div>}</div>
          <footer className="rd-list-footer">{filteredAccounts.length} of {accountTotal} account{accountTotal === 1 ? '' : 's'} shown</footer>
          {renderAccountPagination('RD account pages')}
        </section>
      </>
    )
  }

  function renderCollection(overdueOnly = false) {
    const rows = overdueOnly ? overdueAccounts : activeAccounts
    return (
      <>
        <PageHeading view={overdueOnly ? 'Overdue RD' : 'RD Collection'} />
        <section className={`rd-collection-banner${overdueOnly ? ' is-overdue' : ''}`}>
          <span>{overdueOnly ? <CircleAlert /> : <Banknote />}</span>
          <div><strong>{overdueOnly ? `${overdueAccountCount} overdue account${overdueAccountCount === 1 ? '' : 's'}` : `${activeAccountCount} accounts due for collection`}</strong><p>{overdueOnly ? 'Contact members and collect missed instalments before additional late fees apply.' : 'Record the next due instalment for each active recurring deposit.'}</p></div>
          <b>{formatLoanCurrency(rows.reduce((sum, account) => sum + account.installmentAmount, 0))}</b>
        </section>
        <section className="rd-panel rd-list-panel">
          <header className="rd-panel__heading"><div><h2>{overdueOnly ? 'Overdue accounts' : 'Scheduled instalments'}</h2><p>{overdueOnly ? 'Accounts requiring collection follow-up' : 'Collect each account’s next scheduled instalment'}</p></div></header>
          <div className="rd-table-wrap"><table className="rd-table rd-account-table"><thead><tr><th>RD account</th><th>Member</th><th>Instalment due</th><th>Next due date</th>{overdueOnly && <th>Days overdue</th>}<th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(account => {
            const dueDate = getAccountNextDue(account)
            return <tr key={account.id}>
              <td><strong>{account.id}</strong><small>{account.member.id}</small></td>
              <td><strong>{account.member.name}</strong><small>{account.member.mobile} · {account.member.branch}</small></td>
              <td>{formatLoanCurrency(account.installmentAmount)}<small>{account.frequency}</small></td>
              <td>{dueDate === '—' ? '—' : formatRDDate(dueDate)}</td>
              {overdueOnly && <td className="rd-overdue-cell">{getAccountDaysPastDue(account)} days</td>}
              <td><RDStatusBadge status={getAccountDisplayStatus(account)} /></td>
              <td><button className="rd-table-action" type="button" disabled={isSubmitting} onClick={() => collectNextInstallment(account.id)}><Banknote size={15} />Collect {formatLoanCurrency(account.installmentAmount)}</button></td>
            </tr>
          })}</tbody></table>{rows.length === 0 && <div className="rd-empty"><BadgeCheck /><strong>{overdueOnly ? 'No overdue RD accounts' : 'No active RD accounts'}</strong><span>{overdueOnly ? 'All members are up to date.' : 'Open an account to see upcoming collections.'}</span></div>}</div>
          <footer className="rd-list-footer">Collections are recorded to the account ledger when submitted.</footer>
          {renderAccountPagination(overdueOnly ? 'Overdue RD pages' : 'RD collection pages')}
        </section>
      </>
    )
  }

  function renderMaturity() {
    const maturityRows = accounts.filter(account => (
      account.status === 'Matured'
      || account.status === 'Active'
      || account.status === 'Overdue'
    ))
    return (
      <>
        <PageHeading view="Maturity and Closure" />
        <section className="rd-summary-strip">
          <article><span>Matured accounts</span><strong>{maturedAccountCount}</strong></article>
          <article><span>Maturing within 45 days</span><strong>{accountSummary.maturingSoonCount}</strong></article>
          <article><span>Maturity value to review</span><strong>{formatLoanCurrency(maturityRows.reduce((total, account) => total + account.maturityAmount, 0))}</strong></article>
        </section>
        <section className="rd-panel rd-list-panel">
          <header className="rd-panel__heading"><div><h2>Maturity and closure queue</h2><p>Record maturity payouts or request an eligible early closure</p></div></header>
          <div className="rd-table-wrap"><table className="rd-table rd-account-table"><thead><tr><th>RD account</th><th>Member</th><th>Maturity date</th><th>Lock period ends</th><th>Deposited</th><th>Maturity amount</th><th>Status</th><th>Action</th></tr></thead><tbody>{maturityRows.map(account => {
            const earlyClosureAllowed = isEarlyClosureAllowed(account)
            const remainingLockDays = getDaysUntil(getLockPeriodEndDate(account))
            return <tr key={account.id}>
              <td><strong>{account.id}</strong></td>
              <td><strong>{account.member.name}</strong><small>{account.member.id}</small></td>
              <td>{formatRDDate(account.maturityDate)}<small>{account.status === 'Matured' ? `${Math.abs(getDaysUntil(account.maturityDate))} days ago` : `In ${getDaysUntil(account.maturityDate)} days`}</small></td>
              <td>{formatRDDate(getLockPeriodEndDate(account))}<small>{account.status === 'Matured' ? 'Lock period complete' : earlyClosureAllowed ? 'Early closure unlocked' : `${Math.max(0, remainingLockDays)} days remaining`}</small></td>
              <td>{formatLoanCurrency(getPaidAmount(account))}</td>
              <td><strong>{formatLoanCurrency(account.maturityAmount)}</strong></td>
              <td><RDStatusBadge status={getAccountDisplayStatus(account)} /></td>
              <td>{account.status === 'Matured'
                ? <button className="rd-table-action" type="button" onClick={() => {
                  setClosureType('Maturity')
                  setClosureReference('')
                  setClosureReason('')
                  setClosureAccountId(account.id)
                }}><Check size={15} />Pay maturity</button>
                : <button className="rd-table-action rd-table-action--secondary" type="button" disabled={!earlyClosureAllowed} title={earlyClosureAllowed ? 'Record early closure payout' : `Locked until ${formatRDDate(getLockPeriodEndDate(account))}`} onClick={() => {
                  setClosureType('Early')
                  setClosureReference('')
                  setClosureReason('')
                  setClosureAccountId(account.id)
                }}>{earlyClosureAllowed ? 'Early closure' : 'Locked'}</button>}</td>
            </tr>
          })}</tbody></table>{maturityRows.length === 0 && <div className="rd-empty"><CalendarDays /><strong>No accounts due for maturity</strong><span>Accounts approaching maturity will appear here.</span></div>}</div>
          {renderAccountPagination('Maturity and closure pages')}
        </section>
      </>
    )
  }

  function renderCalculator() {
    return (
      <>
        <PageHeading view="RD Calculator" />
        <div className="rd-calculator-layout">
          <section className="rd-panel rd-calculator-inputs">
            <header className="rd-panel__heading"><span className="rd-section-icon"><Calculator /></span><div><h2>Deposit assumptions</h2><p>Adjust values to update the maturity estimate</p></div></header>
            <div className="rd-form-grid">
              <label className="rd-field rd-field--wide">Instalment amount (₹)<input type="number" min="100" step="0.01" value={calculatorAmount} onChange={event => setCalculatorAmount(event.target.value)} /></label>
              <label className="rd-field">Annual interest rate (%)<input type="number" min="0" max="30" step="0.05" value={calculatorRate} onChange={event => setCalculatorRate(event.target.value)} /></label>
              <label className="rd-field">Frequency<select value={calculatorFrequency} onChange={event => setCalculatorFrequency(event.target.value as RDFrequency | '')}><option value="">Select frequency</option>{frequencyOptions.map(option => <option key={option}>{option}</option>)}</select></label>
              <label className="rd-field">Tenure ({calculatorFrequency ? calculatorFrequency.toLowerCase() : 'deposit'} periods)<input type="number" min="1" max="1000" step="1" value={calculatorTenure} onChange={event => setCalculatorTenure(event.target.value)} /></label>
              <label className="rd-field">Start date<input type="date" value={calculatorStartDate} onChange={event => setCalculatorStartDate(event.target.value)} /></label>
              <p className="rd-calculator-note"><ShieldCheck size={16} />Estimate assumes one deposit at the start of each selected frequency period and quarterly compounding.</p>
            </div>
          </section>
          <aside className="rd-calculator-result">
            <span>ESTIMATED MATURITY VALUE</span>
            <strong>{calculatorResult ? formatLoanCurrency(calculatorResult.maturityAmount) : '—'}</strong>
            <div><span>Total deposits<b>{calculatorResult ? formatLoanCurrency(calculatorResult.totalDeposited) : '—'}</b></span><span>Estimated interest<b>{calculatorResult ? formatLoanCurrency(calculatorResult.interestEarned) : '—'}</b></span><span>Annual rate<b>{calculatorResult ? `${calculatorRate}% p.a.` : '—'}</b></span></div>
            <p>Planning estimate only. Actual maturity amount may vary according to the final RD product terms.</p>
          </aside>
          <section className="rd-panel rd-calculator-schedule">
            <header className="rd-panel__heading"><div><h2>First instalments</h2><p>{calculatorFrequency ? `Estimated ${calculatorFrequency.toLowerCase()} deposits for the selected tenure` : 'Enter assumptions to preview a schedule'}</p></div><span>{calculatorInputsReady ? `${calculatorTenureCount} instalments` : '—'}</span></header>
            {calculatorInputsReady ? (
              <div className="rd-table-wrap"><table className="rd-table"><thead><tr><th>#</th><th>Due date</th><th>Deposit amount</th><th>Deposits to date</th></tr></thead><tbody>{calculatorSchedule.slice(0, 6).map(installment => <tr key={installment.number}><td>{installment.number}</td><td>{formatRDDate(installment.dueDate)}</td><td>{formatLoanCurrency(installment.amount)}</td><td>{formatLoanCurrency(calculatorAmountValue * installment.number)}</td></tr>)}</tbody></table></div>
            ) : <div className="rd-empty"><Calculator /><strong>Complete the calculator inputs</strong><span>Enter a valid amount, rate, frequency, tenure and start date to calculate an estimate.</span></div>}
          </section>
        </div>
      </>
    )
  }

  return (
    <main className="rd-workspace">
      <nav className="rd-tabs" aria-label="Term deposit navigation">
        {rdViews.map(view => <button key={view} type="button" className={currentView === view ? 'is-active' : ''} aria-current={currentView === view ? 'page' : undefined} onClick={() => changeView(view)}>{view}</button>)}
      </nav>
      {isLoading && <p className="rd-intro-note" role="status">Loading RD data…</p>}
      {dataError && <p className="rd-form-error" role="alert"><CircleAlert size={17} />{dataError}<button type="button" onClick={() => { setDataError(''); setIsLoading(true); setAccountReloadKey(key => key + 1) }}>Retry</button></p>}
      {currentView === 'RD Dashboard' && renderDashboard()}
      {currentView === 'Open RD Account' && renderOpenAccount()}
      {currentView === 'RD Accounts' && renderAccounts()}
      {currentView === 'RD Collection' && renderCollection()}
      {currentView === 'Overdue RD' && renderCollection(true)}
      {currentView === 'Maturity and Closure' && renderMaturity()}
      {currentView === 'RD Calculator' && renderCalculator()}
      {closureAccount && (
        <div className="rd-dialog-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setClosureAccountId(null) }}>
          <section className="rd-closure-dialog" role="dialog" aria-modal="true" aria-labelledby="rd-closure-title">
            <button className="rd-dialog-close" type="button" aria-label="Close dialog" onClick={() => setClosureAccountId(null)}><X size={18} /></button>
            <span className="rd-dialog-icon"><FileCheck2 /></span>
            <h2 id="rd-closure-title">{closureType === 'Maturity' ? 'Record maturity payout' : 'Record early closure'}</h2>
            <p>{closureAccount.id} · {closureAccount.member.name}</p>
            <dl><div><dt>Deposits collected</dt><dd>{formatLoanCurrency(getPaidAmount(closureAccount))}</dd></div>{closureType === 'Maturity' && <div className="rd-closure-total"><dt>Maturity payout</dt><dd>{formatLoanCurrency(closureAccount.maturityAmount)}</dd></div>}</dl>
            <small>{closureType === 'Maturity' ? 'The server validates maturity eligibility and records the payout reference.' : 'The server validates the lock period and calculates the payout from recorded collections.'}</small>
            <label className="rd-field">Payout reference<input required maxLength={200} value={closureReference} onChange={event => setClosureReference(event.target.value)} placeholder="Receipt or transaction reference" /></label>
            {closureType === 'Early' && <label className="rd-field">Closure reason<input maxLength={2000} value={closureReason} onChange={event => setClosureReason(event.target.value)} placeholder="Reason for early closure" /></label>}
            {dataError && <p className="rd-form-error" role="alert">{dataError}</p>}
            <div><button type="button" className="rd-secondary-action" onClick={() => setClosureAccountId(null)}>Cancel</button><button type="button" className="rd-primary-action" disabled={!closureReference.trim() || isSubmitting} onClick={() => void closeAccount(closureAccount)}>{isSubmitting ? 'Saving…' : 'Confirm payout'}</button></div>
          </section>
        </div>
      )}
    </main>
  )
}
