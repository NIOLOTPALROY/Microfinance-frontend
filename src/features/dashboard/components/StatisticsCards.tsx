import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { BarChart3, ClipboardList, Users, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatLoanCurrency } from '../../loans/personal/utils/loanFormatting'

function Sparkline({ points }: { points: string }) {
  return (
    <svg className="metric-sparkline" viewBox="0 0 100 38" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} fill="none" stroke="rgba(255,255,255,.82)" strokeWidth="2" />
      <path d={`M ${points.replaceAll(' ', ' L ')} L 100 38 L 0 38 Z`} fill="rgba(255,255,255,.12)" />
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
  const metrics: Array<{ title: string; value: string; change: number; icon: LucideIcon; tone: 'blue' | 'green' | 'orange' | 'purple'; sparkline: string }> = [
    { title: 'Total Members', value: summary ? String(summary.totalMembers) : '—', change: summary?.membersChange ?? 0, icon: Users, tone: 'blue', sparkline: '0,31 18,28 33,33 48,21 64,26 80,12 98,6' },
    { title: 'Total Disbursed', value: summary ? compactCurrency(summary.totalDisbursed) : '—', change: summary?.disbursedChange ?? 0, icon: Wallet, tone: 'green', sparkline: '0,29 16,27 30,18 45,22 62,14 78,16 98,5' },
    { title: 'Pending Applications', value: summary ? String(summary.pendingApplications) : '—', change: summary?.pendingChange ?? 0, icon: ClipboardList, tone: 'orange', sparkline: '0,32 17,27 33,28 49,19 62,26 79,11 98,7' },
    { title: 'Monthly Collection', value: summary ? compactCurrency(summary.monthlyCollection) : '—', change: summary?.collectionChange ?? 0, icon: BarChart3, tone: 'purple', sparkline: '0,31 17,24 33,28 49,13 64,19 81,10 98,4' },
  ]
  return (
    <section className="micro-metrics" aria-label="Key performance indicators">
      {metrics.map(({ title, value, change, icon: Icon, tone, sparkline }) => (
        <article className={`micro-metric micro-metric--${tone}`} key={title}>
          <span className="micro-metric__icon"><Icon size={34} strokeWidth={2.2} /></span>
          <div className="micro-metric__content">
            <strong>{value}</strong>
            <span>{title}</span>
          </div>
          <span className="micro-metric__change">
            {change >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
            {loading ? 'Loading' : `${Math.abs(change)}%`}
          </span>
          <Sparkline points={sparkline} />
        </article>
      ))}
    </section>
  )
}

export default StatisticsCards
