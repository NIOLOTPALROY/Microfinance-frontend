import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  BadgeCheck,
  Bell,
  Building2,
  Check,
  CircleDollarSign,
  ChevronDown,
  Inbox,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  UserRound,
  Users,
} from 'lucide-react'
import type { AuthUser } from '../../auth/types'
import type { DashboardAction, DashboardTheme } from '../types'
import type { DashboardActivity } from '../services/dashboardService'

type HeaderProps = {
  user: AuthUser
  onAction: DashboardAction
  branchOptions: string[]
  onMenuClick: () => void
  onSelectBranch: (branch: string) => void
  onSignOut: () => void
  onToggleTheme: () => void
  selectedBranch: string
  theme: DashboardTheme
  activities?: DashboardActivity[]
  activitiesLoading?: boolean
  onViewAllNotifications: () => void
}

type OpenMenu = 'branch' | 'notifications' | 'profile' | null

function formatNotificationTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Time unavailable'

  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (elapsedSeconds < 60) return 'Just now'
  if (elapsedSeconds < 3600) return `${Math.floor(elapsedSeconds / 60)}m ago`
  if (elapsedSeconds < 86400) return `${Math.floor(elapsedSeconds / 3600)}h ago`
  if (elapsedSeconds < 604800) return `${Math.floor(elapsedSeconds / 86400)}d ago`

  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date)
}

function getNotificationIcon(tag: string, title: string) {
  const label = `${tag} ${title}`.toLowerCase()
  if (label.includes('member')) return Users
  if (label.includes('collect') || label.includes('payment') || label.includes('emi')) {
    return CircleDollarSign
  }
  if (label.includes('approv') || label.includes('disburs')) return BadgeCheck
  return Activity
}

function Header({
  user,
  onAction,
  branchOptions,
  onMenuClick,
  onSelectBranch,
  onSignOut,
  onToggleTheme,
  selectedBranch,
  theme,
  activities = [],
  activitiesLoading = false,
  onViewAllNotifications,
}: HeaderProps) {
  const initials = user.displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'U'
  const profileSubtitle = user.roles.length ? user.roles.join(' · ') : 'Authenticated user'
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const notifications = useMemo(
    () => activities.slice(0, 8).map((activity) => ({
      ...activity,
      id: `${activity.date}|${activity.title}|${activity.detail}`,
    })),
    [activities],
  )
  const [readNotificationIds, setReadNotificationIds] = useState<Set<string>>(() => new Set())
  const unreadCount = notifications.filter(({ id }) => !readNotificationIds.has(id)).length
  const headerRef = useRef<HTMLElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const searchResults = useMemo(() => {
    const normalizedTerm = searchTerm.trim().toLowerCase()
    if (!normalizedTerm) return []
    const navigationEntries = [
      { label: 'View Member', description: 'Member directory', detail: 'Open the member directory.' },
      { label: 'Register Member', description: 'Member management', detail: 'Open the member registration screen.' },
      { label: 'Personal Loan Applications', description: 'Loan applications', detail: 'Open personal loan applications.' },
      { label: 'All Loan Accounts', description: 'Personal loans', detail: 'Open active personal loan accounts.' },
      { label: 'EMI Collection', description: 'Collections', detail: 'Open the EMI collection workspace.' },
      { label: 'RD Dashboard', description: 'Term deposits', detail: 'Open the recurring deposit portfolio.' },
      { label: 'Open RD Account', description: 'Term deposits', detail: 'Create a recurring deposit account.' },
      { label: 'Loan Reports', description: 'Reports', detail: 'Open loan reports.' },
    ]
    return navigationEntries.filter(({ label, description }) =>
      `${label} ${description}`.toLowerCase().includes(normalizedTerm),
    )
  }, [searchTerm])

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }

      if (event.key === 'Escape') {
        setOpenMenu(null)
        setSearchTerm('')
        searchInputRef.current?.blur()
      }
    }

    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [])

  useEffect(() => {
    function handleOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setOpenMenu(null)
        setSearchTerm('')
      }
    }

    document.addEventListener('pointerdown', handleOutsideClick)
    return () => document.removeEventListener('pointerdown', handleOutsideClick)
  }, [])

  function toggleMenu(menu: Exclude<OpenMenu, null>) {
    setOpenMenu((current) => current === menu ? null : menu)
    setSearchTerm('')
  }

  function chooseSearchResult(label: string, detail: string) {
    onAction({ title: label, description: detail })
    setSearchTerm('')
  }

  function openNotification(notification: typeof notifications[number]) {
    setReadNotificationIds((current) => new Set(current).add(notification.id))
    onAction({ title: notification.title, description: notification.detail })
    setOpenMenu(null)
  }

  function markAllRead() {
    setReadNotificationIds(new Set(notifications.map(({ id }) => id)))
  }

  return (
    <header className="micro-topbar" ref={headerRef}>
      <button className="micro-mobile-menu" type="button" onClick={onMenuClick} aria-label="Open navigation">
        <Menu size={21} />
      </button>

      <div className="global-search-wrap">
        <label className="global-search">
          <Search size={18} aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value)
              setOpenMenu(null)
            }}
            placeholder="Search members, loans, or transactions..."
            aria-label="Search members, loans, or transactions"
            aria-expanded={searchTerm.trim().length > 0}
            aria-controls="global-search-results"
          />
          <kbd>Ctrl + K</kbd>
        </label>
        {searchTerm.trim() && (
          <div className="search-results" id="global-search-results" role="listbox" aria-label="Search results">
            {searchResults.length ? searchResults.map((result) => (
              <button
                type="button"
                role="option"
                aria-selected="false"
                key={result.label}
                onClick={() => chooseSearchResult(result.label, result.detail)}
              >
                <span className="search-results__icon"><Search size={15} /></span>
                <span><strong>{result.label}</strong><small>{result.description}</small></span>
              </button>
            )) : <p className="search-results__empty">No matching dashboard screens.</p>}
          </div>
        )}
      </div>

      <div className="topbar-actions">
        {branchOptions.length > 0 && (
          <div className="topbar-menu">
            <button
              className="branch-select"
              type="button"
              onClick={() => toggleMenu('branch')}
              aria-expanded={openMenu === 'branch'}
              aria-haspopup="menu"
              disabled={branchOptions.length < 2}
            >
              <Building2 size={17} /><span>{selectedBranch}</span>
              {branchOptions.length > 1 && <ChevronDown size={14} />}
            </button>
            {openMenu === 'branch' && branchOptions.length > 1 && (
              <div className="topbar-dropdown branch-dropdown" role="menu" aria-label="Select branch">
                <strong className="topbar-dropdown__heading">Your branches</strong>
                {branchOptions.map((branch) => (
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={selectedBranch === branch}
                    key={branch}
                    onClick={() => {
                      onSelectBranch(branch)
                      setOpenMenu(null)
                    }}
                  >
                    <Building2 size={15} />
                    <span>{branch}</span>
                    {selectedBranch === branch && <Check size={15} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="topbar-menu">
          <button
            className="topbar-icon topbar-notifications"
            type="button"
            onClick={() => toggleMenu('notifications')}
            aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
            aria-expanded={openMenu === 'notifications'}
            aria-haspopup="menu"
            aria-controls="notifications-menu"
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="topbar-notifications__badge" aria-hidden="true">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          {openMenu === 'notifications' && (
            <div
              className="topbar-dropdown notifications-dropdown"
              id="notifications-menu"
              role="menu"
              aria-label="Notifications"
              aria-busy={activitiesLoading}
            >
              <div className="notifications-heading">
                <div className="notifications-heading__copy">
                  <span className="notifications-heading__eyebrow">ACTIVITY CENTER</span>
                  <strong>Notifications</strong>
                  <small>Your latest workspace updates</small>
                </div>
                <div className="notifications-heading__actions">
                  <span className="notifications-unread-count">
                    {unreadCount} unread
                  </span>
                  <button
                    type="button"
                    onClick={markAllRead}
                    disabled={unreadCount === 0}
                  >
                    <Check size={13} /> Mark all read
                  </button>
                </div>
              </div>
              <div className="notifications-list">
                {activitiesLoading ? (
                  <div className="notifications-empty" role="status">
                    <span className="notifications-empty__icon"><Activity size={19} /></span>
                    <strong>Loading updates</strong>
                    <small>Your latest activity will appear here.</small>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="notifications-empty">
                    <span className="notifications-empty__icon"><Inbox size={19} /></span>
                    <strong>No notifications yet</strong>
                    <small>New workspace activity will show up here.</small>
                  </div>
                ) : notifications.map((notification) => {
                  const isUnread = !readNotificationIds.has(notification.id)
                  const NotificationIcon = getNotificationIcon(notification.tag, notification.title)
                  return (
                    <button
                      className={`notification-item${isUnread ? ' notification-item--unread' : ''}`}
                      type="button"
                      role="menuitem"
                      key={notification.id}
                      onClick={() => openNotification(notification)}
                    >
                      <span className={`notification-item__icon notification-item__icon--${notification.tone}`}>
                        <NotificationIcon size={17} aria-hidden="true" />
                      </span>
                      <span className="notification-item__copy">
                        <span className="notification-item__title">
                          <strong>{notification.title}</strong>
                          {isUnread && <span className="notification-item__new">New</span>}
                        </span>
                        <small>{notification.detail}</small>
                        <span className="notification-item__meta">
                          <span className={`notification-item__tag notification-item__tag--${notification.tone}`}>
                            {notification.tag}
                          </span>
                          <time dateTime={notification.date}>
                            {formatNotificationTime(notification.date)}
                          </time>
                        </span>
                      </span>
                      {isUnread && <span className="notification-item__dot" aria-label="Unread" />}
                    </button>
                  )
                })}
              </div>
              <button
                className="notifications-footer"
                type="button"
                role="menuitem"
                onClick={() => {
                  onViewAllNotifications()
                  setOpenMenu(null)
                }}
              >
                View all activity <span aria-hidden="true">→</span>
              </button>
            </div>
          )}
        </div>

        <button
          className="topbar-icon theme-toggle"
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          aria-pressed={theme === 'dark'}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        <div className="topbar-menu">
          <button
            className="admin-profile"
            type="button"
            onClick={() => toggleMenu('profile')}
            aria-expanded={openMenu === 'profile'}
            aria-haspopup="menu"
          >
            <span className="admin-avatar">{initials}</span>
            <span className="admin-profile__copy"><strong>{user.displayName}</strong><small>{profileSubtitle}</small></span>
            <ChevronDown size={14} />
          </button>
          {openMenu === 'profile' && (
            <div className="topbar-dropdown profile-dropdown" role="menu" aria-label="User profile">
              <div className="profile-dropdown__identity"><UserRound size={17} /><span><strong>{user.displayName}</strong><small>{profileSubtitle}</small></span></div>
              <button type="button" role="menuitem" onClick={() => {
                onAction({ title: 'Authenticated profile', description: 'Account profile details are managed by the authenticated session and administrator settings.' })
                setOpenMenu(null)
              }}>
                <UserRound size={15} /> My profile
              </button>
              <button className="profile-dropdown__signout" type="button" role="menuitem" onClick={onSignOut}>
                <LogOut size={15} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default Header
