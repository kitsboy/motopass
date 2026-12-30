import { useLocation, Link } from 'react-router-dom'
import { MoreHorizontal } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext'
import { MOBILE_TAB_ROUTES, isSectionActive, MORE_PATHS, navTabClass, type NavSection } from '../../lib/navRoutes'

/** Maps each bottom-tab route to the section it lights up. */
const SECTION_BY_TO: Record<string, NavSection> = {
  '/programs': 'programs',
  '/plan': 'plan',
  '/proof': 'proof',
}

export function MobileBottomNav({ moreOpen, onMoreToggle }: { moreOpen: boolean; onMoreToggle: () => void }) {
  const { t } = useI18n()
  const location = useLocation()
  const moreActive = MORE_PATHS.some(p => location.pathname === p || location.pathname.startsWith(`${p}/`))

  return (
    <nav className="mobile-nav-glass lg:hidden sticky bottom-0 inset-x-0 z-50 safe-bottom shrink-0" aria-label={t('nav.mobileTabBar')}>
      <div className="grid grid-cols-4 gap-0 px-1 pt-1 pb-1">
        {MOBILE_TAB_ROUTES.map(tab => {
          const Icon = tab.icon
          const section = SECTION_BY_TO[tab.to]
          const active = !moreOpen && (section ? isSectionActive(location.pathname, section) : false)
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={navTabClass(active)}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={17} strokeWidth={active ? 2.5 : 2} className="shrink-0" aria-hidden="true" />
              <span className="leading-none truncate max-w-full px-0.5 text-[10px] font-chrome">
                {t(tab.key)}
              </span>
            </Link>
          )
        })}
        <button
          type="button"
          onClick={onMoreToggle}
          className={navTabClass(moreActive || moreOpen)}
          aria-expanded={moreOpen}
          aria-current={moreActive || moreOpen ? 'page' : undefined}
          aria-label={t('nav.more')}
        >
          <MoreHorizontal size={17} strokeWidth={moreActive || moreOpen ? 2.5 : 2} aria-hidden="true" />
          <span className="leading-none text-[10px] font-chrome">{t('nav.more')}</span>
        </button>
      </div>
    </nav>
  )
}
