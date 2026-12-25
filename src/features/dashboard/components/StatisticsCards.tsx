import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { BarChart3, ClipboardList, Users, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatLoanCurrency } from '../../loans/personal/utils/loanFormatting'

function getSparklinePoints(values: number[]) {
  if (values.length < 2 || !values.some(value => Number.isFinite(value) && value > 0)) return ''
  const normalized = values.map(value => Number.isFinite(value) ? Math.max(0, value) : 0)
  const maximum = Math.max(...normalized)
  const minimum = Math.min(...normalized)
  const range = maximum - minimum || 1
  return normalized
    .map((value, index) => `${(index / (normalized.length - 1)) * 100},${34 - ((value - minimum) / range) * 26}`)
    .join(' ')
}

function Sparkline({ values, label }: { values: number[]; label: string }) {
  const points = getSparklinePoints(values)
  if (!points) return null
  return (
    <svg className="metric-sparkline" viewBox="0 0 100 38" preserveAspectRatio="none" role="img" aria-label={`${label} monthly trend`}>
      <polyline points={points} fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d={`M ${points.replaceAll(' ', ' L ')} L 100 38 L 0 38 Z`} fill="currentColor" fillOpacity=".10" />
    </svg>
  )
}

type StatisticsCardsProps = {
  summary?: {
    totalMembers: number
    totalDisbursed: number
    pendingApplications: number
    monthlyCollection: number
    membersChange: number
    disbursedChange: number
    pendingChange: number
    collectionChange: number
    financialSeries: Array<{
      disbursement: number
      collection: number
      pending: number
    }>
  }
  loading?: boolean
}

function compactCurrency(value: number) {
  if (!Number.isFinite(value)) return '₹0'
  if (value >= 1_00_00_000) return `₹${(value / 1_00_00_000).toFixed(2)} Cr`
  if (value >= 1_00_000) return `₹${(value / 1_00_000).toFixed(2)} L`
  return formatLoanCurrency(value)
}

function StatisticsCards({ summary, loading }: StatisticsCardsProps) {
  const metrics: Array<{ title: string; value: string; change: number | null; icon: LucideIcon; tone: 'blue' | 'green' | 'orange' | 'purple'; trend: number[] }> = [
    { title: 'Total Members', value: summary ? summary.totalMembers.toLocaleString('en-IN') : '—', change: null, icon: Users, tone: 'blue', trend: [] },
    { title: 'Total Disbursed', value: summary ? compactCurrency(summary.totalDisbursed) : '—', change: null, icon: Wallet, tone: 'green', trend: summary?.financialSeries.map(item => item.disbursement) ?? [] },
    { title: 'Pending Applications', value: summary ? summary.pendingApplications.toLocaleString('en-IN') : '—', change: null, icon: ClipboardList, tone: 'orange', trend: summary?.financialSeries.map(item => item.pending) ?? [] },
    { title: 'Monthly Collection', value: summary ? compactCurrency(summary.monthlyCollection) : '—', change: summary?.collectionChange ?? null, icon: BarChart3, tone: 'purple', trend: summary?.financialSeries.map(item => item.collection) ?? [] },
  ]
  return (
    <section className="micro-metrics" aria-label="Key performance indicators">
      {metrics.map(({ title, value, change, icon: Icon, tone, trend }) => (
        <article className={`micro-metric micro-metric--${tone}`} key={title}>
          <span className="micro-metric__icon"><Icon size={20} /></span>
          <span className="micro-metric__title">{title}</span>
          <strong>{loading ? '…' : value}</strong>
          {change !== null && !loading && (
            <span className="micro-metric__change" aria-label={`${change}% change`}>
              {change >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
              {Math.abs(change)}%
            </span>
          )}
          <Sparkline values={trend} label={title} />
        </article>
      ))}
    </section>
  )
}

export default StatisticsCards
