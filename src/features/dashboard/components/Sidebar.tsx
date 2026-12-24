import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, HandCoins, X } from 'lucide-react'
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
}

function Sidebar({
  activeItem,
  collapsed,
  mobileOpen,
  permissions,
  isAdmin,
  onNavigate,
  onToggleCollapsed,
  onCloseMobile,
}: SidebarProps) {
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
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)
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
  }, [activeItem, collapsed, expandedItem, hoveredItem, scrollToCompanyDashboard])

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
      if (collapsed) onToggleCollapsed()
      toggleExpanded(label)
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
      <aside className={`micro-sidebar${collapsed ? ' micro-sidebar--collapsed' : ''}${mobileOpen ? ' micro-sidebar--open' : ''}`}>
        <button
          className="sidebar-collapse"
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
        </button>
        <button className="sidebar-mobile-close" type="button" onClick={onCloseMobile} aria-label="Close navigation">
          <X size={19} />
        </button>

        <a className="micro-brand" href="#dashboard" onClick={() => selectItem('Dashboard')}>
          <img className="microfinance-logo" src={brandLogo} alt="" />
          <strong>AM Door To Door</strong>
          <span>Micro Foundation</span>
          <small>Together for a Better Life</small>
        </a>

        <nav ref={navRef} className="micro-nav" aria-label="Dashboard navigation">
          {visibleNavigation.map(({ label, icon: Icon, badge, children }) => {
            const expanded = (hoveredItem ?? expandedItem) === label
            const selected = activeItem === label || Boolean(children?.includes(activeItem))
            const iconClass = label.toLowerCase().replaceAll(' ', '-')
            const submenuId = `sidebar-submenu-${iconClass}`

            return (
              <div
                className="micro-nav__group"
                key={label}
                ref={expanded ? expandedGroupRef : null}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse' && !collapsed && children) {
                    setHoveredItem(label)
                  }
                }}
                onPointerLeave={() => {
                  setHoveredItem((current) => current === label ? null : current)
                }}
              >
                <div className={`micro-nav__item-wrap${selected ? ' micro-nav__item-wrap--active' : ''}`}>
                  <button
                    className={`micro-nav__item${selected ? ' micro-nav__item--active' : ''}`}
                    type="button"
                    onClick={() => handleItemClick(label, children)}
                    aria-current={selected ? 'page' : undefined}
                    aria-expanded={children ? expanded : undefined}
                    aria-controls={children ? submenuId : undefined}
                    title={collapsed ? label : undefined}
                  >
                    <span className={`micro-nav__icon micro-nav__icon--${iconClass}`}><Icon size={17} /></span>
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

        <div className="sidebar-promo">
          <div className="sidebar-promo__art"><HandCoins size={48} strokeWidth={1.3} /></div>
          <p>Empowering<br />People, Building<br /><strong>Prosperity</strong></p>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
