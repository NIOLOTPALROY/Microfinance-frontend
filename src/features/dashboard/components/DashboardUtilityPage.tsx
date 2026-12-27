import { Mail, Moon, Settings2, Sun, UserRound } from 'lucide-react'
import type { AuthUser } from '../../auth/types'
import type { DashboardTheme } from '../types'
import LoanGuide from './LoanGuide'

type Props = {
  view: 'Preferences' | 'Account settings' | 'Help & Support'
  user: AuthUser
  theme: DashboardTheme
  onThemeChange: (theme: DashboardTheme) => void
}

const supportEmail = 'support@doortodoor.com'

export default function DashboardUtilityPage({ view, user, theme, onThemeChange }: Props) {
  if (view === 'Preferences') {
    return (
      <main className="dashboard-utility">
        <header className="dashboard-utility__heading">
          <span>SETTINGS</span>
          <h1>Preferences</h1>
          <p>Choose the appearance used in your workspace.</p>
        </header>
        <section className="dashboard-utility__card" aria-labelledby="workspace-appearance">
          <div className="dashboard-utility__card-icon"><Settings2 size={19} /></div>
          <div className="dashboard-utility__card-copy">
            <h2 id="workspace-appearance">Workspace appearance</h2>
            <p>Your choice applies across the dashboard.</p>
          </div>
          <div className="dashboard-utility__choices" role="group" aria-label="Color theme">
            <button type="button" aria-pressed={theme === 'light'} onClick={() => onThemeChange('light')}>
              <Sun size={16} /> Light
            </button>
            <button type="button" aria-pressed={theme === 'dark'} onClick={() => onThemeChange('dark')}>
              <Moon size={16} /> Dark
            </button>
          </div>
        </section>
      </main>
    )
  }

  if (view === 'Account settings') {
    return (
      <main className="dashboard-utility">
        <header className="dashboard-utility__heading">
          <span>YOUR ACCOUNT</span>
          <h1>Account settings</h1>
          <p>Review the profile attached to your signed-in account.</p>
        </header>
        <section className="dashboard-utility__card dashboard-utility__profile" aria-label="Account profile">
          <div className="dashboard-utility__card-icon"><UserRound size={19} /></div>
          <div className="dashboard-utility__card-copy">
            <h2>{user.displayName}</h2>
            <p>{user.roles.join(' · ') || 'Authenticated user'}</p>
          </div>
          <dl>
            <div><dt>Email</dt><dd>{user.email || 'No email on file'}</dd></div>
            <div><dt>Account ID</dt><dd>{user.id}</dd></div>
          </dl>
          <a href={`mailto:${supportEmail}?subject=Account%20settings%20request`}>
            <Mail size={15} /> Contact support to update account details
          </a>
        </section>
      </main>
    )
  }

  return (
    <main className="dashboard-utility">
      <header className="dashboard-utility__heading">
        <span>SUPPORT</span>
        <h1>Help &amp; Support</h1>
        <p>Watch the loan walkthrough or contact support for help with your account.</p>
      </header>
      <LoanGuide />
      <section className="dashboard-utility__card">
        <div className="dashboard-utility__card-icon"><Mail size={19} /></div>
        <div className="dashboard-utility__card-copy">
          <h2>Contact support</h2>
          <p>Include your account email and a short description so the team can help.</p>
        </div>
        <a href={`mailto:${supportEmail}?subject=Microfinance%20workspace%20support`}>
          Email {supportEmail}
        </a>
      </section>
    </main>
  )
}
