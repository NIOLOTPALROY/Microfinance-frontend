import { CalendarDays } from 'lucide-react'
import Valley from '../../../components/Valley'

function WelcomeBanner({ administratorName }: { administratorName: string }) {
  const today = new Intl.DateTimeFormat('en-IN', { dateStyle: 'full' }).format(new Date())
  return (
    <section className="welcome-banner" aria-label="Welcome">
      <Valley />
      <div className="welcome-copy">
        <span><CalendarDays size={15} /> {today}</span>
        <h1>Welcome back, {administratorName}</h1>
        <p>Here’s your portfolio at a glance.</p>
      </div>
    </section>
  )
}

export default WelcomeBanner
