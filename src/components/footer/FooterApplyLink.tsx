import { NavLink } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'

const footerLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive
    ? 'text-mp-btc-text font-medium border-b border-btc-orange/35 pb-0.5'
    : 'text-ink-muted hover:text-mp-btc-text transition-colors duration-fast border-b border-transparent hover:border-btc-orange/30 pb-0.5'

/**
 * Apply, neutralized. /apply says plainly that nothing is being accepted yet,
 * so this renders no dead-end Apply CTA; the link surfaces the honest status
 * line and points to /register instead. MAIN_NAV_ROUTES no longer contains an
 * apply route, so this is effectively unused — kept only to end any stale Apply
 * CTA (a previously unreadable 50%-opacity dead span).
 */
export function FooterApplyLink() {
  const { t } = useI18n()

  return (
    <NavLink to="/register" className={`${footerLinkClass} inline-flex items-center min-h-[44px]`}>
      {t('footer.appsClosed')}
    </NavLink>
  )
}
