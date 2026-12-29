import { Link, useLocation } from 'react-router-dom'
import { MoreHorizontal } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext'
import { MAIN_NAV_ROUTES, isSectionActive, type NavSection } from '../../lib/navRoutes'

/** Maps each primary nav route to the section it lights up. */
const SECTION_BY_TO: Record<string, NavSection> = {
  '/programs': 'programs',
  '/plan': 'plan',
  '/proof': 'proof',
}

/**
 * Desktop inline nav — Programs · Plan · Proof and a More button that opens
 * the More sheet. Apply is no longer chrome; the More button is the overflow.
 * Single row, 44px+ hit targets.
 */
export function DesktopNav({ onMoreClick }: { onMoreClick: () => void }) {
  const { t } = useI18n()
  const location = useLocation()

  return (
    <nav className="hidden lg:flex items-center gap-1" aria-label={t('nav.mainNavigation')}>
      {MAIN_NAV_ROUTES.map((n) => {
        const section = SECTION_BY_TO[n.to]
        const active = section ? isSectionActive(location.pathname, section) : false
        return (
          <Link
            key={n.to}
            to={n.to}
            className={`nav-link${active ? ' nav-link-active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            {t(n.key)}
          </Link>
        )
      })}
      <button
        type="button"
        onClick={onMoreClick}
        className="nav-link"
        aria-haspopup="dialog"
        aria-expanded="false"
      >
        <MoreHorizontal size={16} aria-hidden className="mr-1" />
        {t('nav.more')}
      </button>
    </nav>
  )
}
