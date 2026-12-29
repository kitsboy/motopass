import { Link } from 'react-router-dom'
import { BellRing } from 'lucide-react'
import { BtcPriceTicker } from '../BtcPriceTicker'
import { SettingsMenu } from './SettingsMenu'
import { useI18n } from '../../i18n/I18nContext'
import { useUser } from '../../context/UserContext'

/**
 * HeaderToolbar — the single-row header's right cluster: one Bitcoin spot
 * price, the global "Get notified" CTA (→ /register), account (register or
 * dashboard), and the one settings menu. Compact enough to sit in one 56–64px
 * row next to the primary nav.
 */
export function HeaderToolbar({ collapsed: _collapsed = false }: { collapsed?: boolean }) {
  const { t } = useI18n()
  const { isLoggedIn } = useUser()

  return (
    <div className="flex items-center gap-1.5 shrink-0" aria-label={t('nav.siteTools')}>
      <BtcPriceTicker variant="compact" />
      <Link
        to={isLoggedIn ? '/dashboard' : '/register'}
        className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-mp-accent-btc px-3.5 font-chrome text-[13px] font-semibold text-mp-ink-on-accent transition-transform duration-fast hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-2 outline-offset-2 outline-btc-orange"
      >
        <BellRing size={15} aria-hidden />
        {isLoggedIn ? t('nav.dashboard') : t('nav.getNotified')}
      </Link>
      <SettingsMenu />
    </div>
  )
}
