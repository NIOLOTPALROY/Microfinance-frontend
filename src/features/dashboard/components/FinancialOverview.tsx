import { useState } from 'react'
import { ChevronDown, TrendingUp } from 'lucide-react'
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DashboardSummary } from '../services/dashboardService'

const series = [
  { key: 'disbursement', label: 'Disbursement', color: '#0878ff' },
  { key: 'collection', label: 'Collection', color: '#09b967' },
  { key: 'pending', label: 'Pending applications', color: '#ff790c' },
]
const shortAmount = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 })

function FinancialOverview({ data, loading }: { data?: DashboardSummary['financialSeries']; loading?: boolean }) {
  const [period, setPeriod] = useState(12)
  const rows = data?.slice(-period) ?? []

  return (
    <article className="overview-card financial-card" id="financial-overview">
      <div className="overview-card__heading">
        <h2><TrendingUp size={19} /> Financial Overview</h2>
        <label className="period-select-wrap">
          <span className="sr-only">Chart time period</span>
          <select className="period-select" value={period} onChange={event => setPeriod(Number(event.target.value))}>
            {[12, 6, 3].map(months => <option key={months} value={months}>Last {months} months</option>)}
          </select>
          <ChevronDown size={13} aria-hidden="true" />
        </label>
      </div>
      <div className="chart-legend">
        {series.map(({ label, color }) => (
          <span key={label}><i className="legend-dot" style={{ backgroundColor: color }} /> {label}</span>
        ))}
      </div>
      <div className="financial-chart">
        {!rows.length ? (
          <div className="chart-empty" role="status">{loading ? 'Loading chart…' : 'No financial activity to display'}</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rows} margin={{ top: 10, bottom: 0, left: 0, right: 0 }}
              title="Monthly disbursements and collections in rupees on the left, pending application counts on the right">
              <defs>
                <linearGradient id="disbursed-area" x2="0" y2="1">
                  <stop stopColor="#0878ff" stopOpacity=".17" />
                  <stop offset="1" stopColor="#0878ff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" stroke="var(--line)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: 'var(--muted)' }} axisLine={false} tickLine={false} tickMargin={10} minTickGap={12} />
              <YAxis tickFormatter={value => '₹' + shortAmount.format(value)} width={57} tick={{ fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="count" orientation="right" width={38} allowDecimals={false} tickFormatter={shortAmount.format} tick={{ fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10 }}
                formatter={(value, name) => (name === series[2].label ? '' : '₹') + Number(value).toLocaleString('en-IN')}
              />
              <Area dataKey="disbursement" name={series[0].label} stroke={series[0].color} strokeWidth={2.5}
                fill="url(#disbursed-area)" dot={{ r: 2.5 }} isAnimationActive={false} />
              {series.slice(1).map(({ key, color, label }) => (
                <Line key={key} dataKey={key} name={label} yAxisId={key === 'pending' ? 'count' : 0}
                  stroke={color} strokeWidth={2.5} strokeDasharray={key === 'pending' ? '5 4' : undefined}
                  dot={{ r: 2.5 }} isAnimationActive={false} />
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </article>
  )
}

export default FinancialOverview
