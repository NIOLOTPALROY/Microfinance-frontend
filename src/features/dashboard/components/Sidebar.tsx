import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'
import MissionCard from './MissionCard'
import brandLogo from '../../../assets/Logo.webp'
import { canAccessDashboardItem } from '../../auth/dashboardPermissions'
import { dashboardNavigation } from '../data/demoDashboardData'

type SidebarProps = {
  activeItem: string
  collapsed: boolean
  mobileOpen: boolean
  permissions: string[]
  isAdmin: boolean
  onNavigate: (label: string) => void
  onToggleCollapsed: () => void
  onCloseMobile: () => void
  onOpenMission: () => void
}

function Sidebar({
  activeItem,
  collapsed: compact,
  mobileOpen,
  permissions,
  isAdmin,
  onNavigate,
  onToggleCollapsed,
  onCloseMobile,
  onOpenMission,
}: SidebarProps) {
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 680px)').matches)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const screen = window.matchMedia('(max-width: 680px)')
    const update = () => setMobile(screen.matches)
    screen.addEventListener('change', update)
    return () => screen.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (mobileOpen && mobile) closeRef.current?.focus()
  }, [mobileOpen, mobile])

  const collapsed = compact && !mobile
  const navRef = useRef<HTMLElement | null>(null)
  const activeSubitemRef = useRef<HTMLButtonElement | null>(null)
  const companyDashboardRef = useRef<HTMLButtonElement | null>(null)
  const expandedGroupRef = useRef<HTMLDivElement | null>(null)
  const [scrollToCompanyDashboard, setScrollToCompanyDashboard] = useState(false)
  const visibleNavigation = dashboardNavigation
    .map(item => ({
      ...item,
      children: item.children?.filter(child => canAccessDashboardItem(child, permissions, isAdmin)),
    }))
    .filter(item => item.children
      ? item.children.length > 0
      : canAccessDashboardItem(item.label, permissions, isAdmin))
  const [expandedItem, setExpandedItem] = useState<string | null>(() => {
    const activeGroup = visibleNavigation.find(({ children }) => children?.includes(activeItem))
    return activeGroup?.label ?? null
  })

  useEffect(() => {
    if (collapsed) return
    const nav = navRef.current
    const target = scrollToCompanyDashboard
      ? companyDashboardRef.current
      : activeSubitemRef.current ??
        expandedGroupRef.current ??
        (activeItem === 'Company Dashboard' ? companyDashboardRef.current : null)
    if (!nav || !target) return

    const navRect = nav.getBoundingClientRect()
    const targetRect = target.getBoundingClientRect()
    const targetTop = nav.scrollTop + targetRect.top - navRect.top
    const targetBottom = targetTop + target.offsetHeight
    const visibleTop = nav.scrollTop
    const visibleBottom = visibleTop + nav.clientHeight

    if (targetTop < visibleTop) {
      nav.scrollTo({ top: Math.max(0, targetTop - 8), behavior: 'smooth' })
    } else if (targetBottom > visibleBottom) {
      nav.scrollTo({ top: targetBottom - nav.clientHeight + 8, behavior: 'smooth' })
    }
  }, [activeItem, collapsed, expandedItem, scrollToCompanyDashboard])

  function toggleExpanded(label: string) {
    const currentlyExpanded = expandedItem === label
    if (label === 'Company Management') setScrollToCompanyDashboard(!currentlyExpanded)
    else setScrollToCompanyDashboard(false)
    setExpandedItem(currentlyExpanded ? null : label)
  }

  function selectItem(label: string) {
    setScrollToCompanyDashboard(false)
    onNavigate(label)
    onCloseMobile()
  }

  function handleItemClick(label: string, children?: string[]) {
    if (children?.length) {
      if (collapsed) {
        onToggleCollapsed()
        setExpandedItem(label)
      } else {
        toggleExpanded(label)
      }
      if (['EMI Collection', 'Group Loans', 'Term Deposits (RD)'].includes(label)) {
        selectItem(children[0])
      }
      return
    }

    selectItem(label)
  }

  return (
    <>
      {mobileOpen && (
        <button className="sidebar-backdrop" type="button" onClick={onCloseMobile} aria-label="Close navigation" />
      )}
      <aside
        inert={mobile && !mobileOpen}
        onKeyDown={event => { if (event.key === 'Escape') onCloseMobile() }}
        className={`micro-sidebar${collapsed ? ' micro-sidebar--collapsed' : ''}${mobileOpen ? ' micro-sidebar--open' : ''}`}>
        <button
          className="sidebar-collapse"
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
        </button>
        <button ref={closeRef} className="sidebar-mobile-close" type="button" onClick={onCloseMobile} aria-label="Close navigation">
          <X size={19} />
        </button>

        <a aria-label="AM Door To Door Micro Foundation dashboard" className="micro-brand" href="#dashboard" onClick={() => selectItem('Dashboard')}>
          <img className="microfinance-logo" src={brandLogo} alt="" />
          <strong>AM Door To Door</strong>
          <span>Micro Foundation</span>
        </a>

        <nav ref={navRef} className="micro-nav" aria-label="Dashboard navigation">
          {visibleNavigation.map(({ label, icon: Icon, badge, children }) => {
            const expanded = expandedItem === label
            const selected = activeItem === label || Boolean(children?.includes(activeItem))
            const iconClass = label.toLowerCase().replaceAll(' ', '-')
            const submenuId = `sidebar-submenu-${iconClass}`

            return (
              <div
                className="micro-nav__group"
                key={label}
                ref={expanded ? expandedGroupRef : null}
              >
                <div className={`micro-nav__item-wrap${selected ? ' micro-nav__item-wrap--active' : ''}`}>
                  <button
                    className={`micro-nav__item${selected ? ' micro-nav__item--active' : ''}`}
                    type="button"
                    onClick={() => handleItemClick(label, children)}
                    aria-current={selected ? 'page' : undefined}
                    aria-expanded={children ? expanded && !collapsed : undefined}
                    aria-controls={children ? submenuId : undefined}
                    aria-label={label}
                    title={collapsed ? label : undefined}
                  >
                    <span className="micro-nav__icon"><Icon size={18} /></span>
                    <span className="micro-nav__label">{label}</span>
                    {badge && <span className="micro-nav__badge">{badge}</span>}
                  </button>
                  {children && (
                    <button
                      className="micro-nav__expand"
                      type="button"
                      onClick={() => toggleExpanded(label)}
                      aria-label={`${expanded ? 'Collapse' : 'Expand'} ${label} submenu`}
                      aria-expanded={expanded}
                      aria-controls={submenuId}
                    >
                      <ChevronDown size={14} />
                    </button>
                  )}
                </div>
                {children && expanded && !collapsed && (
                  <div className="micro-nav__submenu" id={submenuId}>
                    {children.map((child) => (
                      <button
                        key={child}
                        ref={child === 'Company Dashboard'
                          ? companyDashboardRef
                          : activeItem === child
                            ? activeSubitemRef
                            : undefined}
                        className={`micro-nav__subitem${activeItem === child ? ' micro-nav__subitem--active' : ''}`}
                        type="button"
                        onClick={() => selectItem(child)}
                      >
                        <span aria-hidden="true" />
                        {child}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        <MissionCard onOpenMission={onOpenMission} />
      </aside>
    </>
  )
}

export default Sidebar
