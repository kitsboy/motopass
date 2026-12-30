import type { ReactNode } from 'react'
import { useScrollProgress } from '../hooks/useScrollProgress'
import { useHeaderScrollDepth } from '../hooks/useHeaderScrollDepth'

type HeaderProps = {
  children: ReactNode
  className?: string
  collapsed?: boolean
}

/**
 * Header — one compact row (56–64px desktop, 52px mobile), no two-tier chrome.
 * The brand, the four-destination nav and the right-side tools live in a single
 * strip; a two-pixel neutral scroll-progress hairline is the only moving part.
 * The old layered hash/glow background is gone per the visual overhaul.
 */
export function Header({ children, className = '', collapsed = false }: HeaderProps) {
  const scrollProgress = useScrollProgress()
  const scrollDeep = useHeaderScrollDepth(200)

  return (
    <header
      className={`club-header nav-header ${collapsed ? 'club-header--collapsed' : ''} ${collapsed && scrollDeep ? 'club-header--scroll-deep' : ''} ${className}`.trim()}
    >
      <div
        className="header-scroll-progress"
        role="progressbar"
        aria-hidden
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(scrollProgress * 100)}
        style={{ transform: `scaleX(${scrollProgress})` }}
      />
      <div className="club-header-surface">{children}</div>
    </header>
  )
}
