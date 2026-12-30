import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'

import { Logo } from './Logo'
import { Footer } from './Footer'
import { Header } from './Header'
import { RouteSeo } from './RouteSeo'
import { HeaderToolbar } from './nav/HeaderToolbar'
import { DesktopNav } from './nav/DesktopNav'
import { MobileBottomNav } from './nav/MobileBottomNav'
import { MoreNavSheet } from './nav/MoreNavSheet'
import { Breadcrumbs } from './nav/Breadcrumbs'
import { PageTransition } from './nav/PageTransition'
import { NavShortcutsModal } from './nav/NavShortcutsModal'
import { useI18n } from '../i18n/I18nContext'
import { useScrollToTop } from '../hooks/useScrollToTop'
import { useHeaderCollapse } from '../hooks/useHeaderCollapse'
import { useLanguageShortcut } from '../hooks/useLanguageShortcut'
import { useNavShortcuts } from '../hooks/useNavShortcuts'
import { useGoToNavShortcuts } from '../hooks/useGoToNavShortcuts'
import { useRouteLangMemory } from '../hooks/useRouteLangMemory'
import { BackToTop } from './nav/BackToTop'

export function Layout() {
  useScrollToTop()
  useLanguageShortcut()
  useGoToNavShortcuts()
  useRouteLangMemory()
  const { shortcutsOpen, setShortcutsOpen } = useNavShortcuts()
  const { t } = useI18n()
  const headerCollapsed = useHeaderCollapse()
  const [moreOpen, setMoreOpen] = useState(false)

  useEffect(() => {
    document.body.style.overflow = moreOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [moreOpen])

  useEffect(() => {
    document.documentElement.classList.toggle('mp-header-collapsed', headerCollapsed)
    return () => {
      document.documentElement.classList.remove('mp-header-collapsed')
    }
  }, [headerCollapsed])

  return (
    <div className="sovereign-canvas flex flex-col bg-canvas text-ink w-full max-w-[100vw] overflow-x-clip overflow-y-clip">
      <div className="sovereign-ambient" aria-hidden />
      <div className="sovereign-glow" aria-hidden />
      <RouteSeo />
      <a href="#main-content" className="skip-link">
        {t('nav.skip')}
      </a>

      <Header collapsed={headerCollapsed}>
        <div className="mx-auto flex h-[52px] sm:h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to="/"
            aria-label="MotoPass home"
            className="flex items-center gap-2.5 min-w-0 min-h-[44px] shrink-0"
          >
            <Logo size="sm" />
            <span className="hidden sm:block font-display text-xl font-semibold tracking-tight text-ink">
              MotoPass
            </span>
          </Link>

          <DesktopNav onMoreClick={() => setMoreOpen(true)} />

          <HeaderToolbar collapsed={headerCollapsed} />
        </div>
      </Header>

      <main
        id="main-content"
        className="layout-main relative z-[1] w-full min-w-0 max-w-full overflow-x-clip"
      >
        <div className="px-4 sm:px-6 max-w-7xl mx-auto pt-3 w-full min-w-0">
          <Breadcrumbs />
        </div>
        <PageTransition />
      </main>

      <NavShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <MoreNavSheet open={moreOpen} onClose={() => setMoreOpen(false)} />

      <BackToTop />
      <Footer />
      <MobileBottomNav moreOpen={moreOpen} onMoreToggle={() => setMoreOpen(v => !v)} />
    </div>
  )
}