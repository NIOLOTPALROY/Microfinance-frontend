import { Activity, ArrowRight } from 'lucide-react'
import type { DashboardActivity } from '../services/dashboardService'

type RecentActivitiesProps = {
  onViewAll: () => void
  activities?: DashboardActivity[]
  loading?: boolean
}

function RecentActivities({ onViewAll, activities, loading }: RecentActivitiesProps) {
  const relativeTime = (value: string) => {
    const date = new Date(value)
    return Number.isNaN(date.getTime())
      ? ''
      : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
  }
  return (
    <article className="overview-card activities-card" id="recent-activities">
      <div className="overview-card__heading">
        <h2><Activity className="activity-bell" size={20} /> Recent Activities</h2>
        <button className="text-link" type="button" onClick={onViewAll}>View All <ArrowRight size={14} /></button>
      </div>
      <div className="activity-list">
        {loading && <div className="activity-row"><span className="activity-row__copy"><strong>Loading activities…</strong></span></div>}
        {!loading && !activities?.length && <div className="activity-row"><span className="activity-row__copy"><strong>No recent activity</strong><small>Loan and repayment updates will appear here.</small></span></div>}
        {!loading && activities?.map(({ date, tone, title, detail, tag }) => (
          <div className="activity-row" key={`${date}-${title}-${detail}`}>
            <span className={`activity-row__icon activity-row__icon--${tone}`}><Activity size={16} /></span>
            <span className="activity-row__copy"><strong>{title}</strong><small>{detail} · {relativeTime(date)}</small></span>
            <span className={`activity-tag activity-tag--${tone}`}>{tag}</span>
          </div>
        ))}
      </div>
    </article>
  )
}

export default RecentActivities
