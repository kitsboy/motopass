import type { LucideIcon } from 'lucide-react'
import { LayoutGrid, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import type { TranslationKey } from '../i18n/translations'

/**
 * Canonical 4-destination topology — Programs · Plan · Proof · More.
 *
 * Home is the door (no tab lit). Programs, Plan and Proof are the three real
 * surfaces; More is a sheet, not a route. Legacy deep links (/simulator,
 * /compare, /portfolio, /compare…, /trust, /sources, /vault, /verify, /tools…)
 * stay registered and light the same Plan/Proof tab so old bookmarks keep the
 * right destination lit. Apply is no longer chrome — it lives only in the
 * More sheet as "Application status".
 */
export type NavSection = 'programs' | 'plan' | 'proof' | 'more'

/** Program / plan / explore — the three top-level PRIMARY destinations. */
export type PrimaryNavRoute = {
  to: string
  key: TranslationKey
  /** Optional flag (kept for callers that switch on it; no current route sets it). */
  apply?: boolean
  end?: boolean
}

export const MAIN_NAV_ROUTES: readonly PrimaryNavRoute[] = [
  { to: '/programs', key: 'nav.programs' },
  { to: '/plan', key: 'nav.plan' },
  { to: '/proof', key: 'nav.proof' },
] as const

export const MAIN_NAV_PATHS = MAIN_NAV_ROUTES.map((r) => r.to)

/** Secondary footer overflow links (not primary chrome). */
export const OVERFLOW_NAV_ROUTES: readonly { to: string; key: TranslationKey }[] = [
  { to: '/btcmap', key: 'nav.btcmap' },
  { to: '/verify', key: 'nav.verify' },
] as const

/** Program / plan / explore — bottom-tab destinations (More is the 4th tab). */
export const MOBILE_TAB_ROUTES: readonly { to: string; key: TranslationKey; icon: LucideIcon }[] = [
  { to: '/programs', key: 'nav.programs', icon: LayoutGrid },
  { to: '/plan', key: 'nav.plan', icon: SlidersHorizontal },
  { to: '/proof', key: 'nav.proof', icon: ShieldCheck },
] as const

/** Paths whose route is a Plan surface — the Plan tab lights for all of them. */
export const PLAN_PATHS = ['/plan', '/simulator', '/compare', '/portfolio'] as const

/** Paths that are Proof surfaces — the Proof tab lights for all of them. */
export const PROOF_PATHS = ['/proof', '/trust', '/sources', '/vault', '/verify', '/tools'] as const

/** Paths that are More-sheet destinations — the More tab lights for all of them. */
export const MORE_PATHS = ['/distressed', '/agents', '/blog', '/apply'] as const

function matchesAny(pathname: string, paths: readonly string[]): boolean {
  return paths.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

/** Which top-level destination a pathname belongs to, or null (home/account). */
export function navSection(pathname: string): NavSection | null {
  if (pathname === '/programs') return 'programs'
  if (pathname.startsWith('/btcmap')) return 'programs'
  if (matchesAny(pathname, PLAN_PATHS)) return 'plan'
  if (matchesAny(pathname, PROOF_PATHS)) return 'proof'
  if (matchesAny(pathname, MORE_PATHS)) return 'more'
  return null
}

/** Whether a given primary destination is the active one for this pathname. */
export function isSectionActive(pathname: string, section: NavSection): boolean {
  return navSection(pathname) === section
}

/** Legacy helper kept for callers that match a single exact route. */
export function isNavActive(pathname: string, to: string, end?: boolean): boolean {
  if (end) return pathname === to
  return pathname === to || pathname.startsWith(`${to}/`)
}

/** Proof hub tabs — one address, four real surfaces. */
export type ProofTab = 'trust' | 'sources' | 'vault' | 'tools'

export const PROOF_TABS: readonly { id: ProofTab; key: TranslationKey; icon: LucideIcon }[] = [
  { id: 'trust', key: 'proof.tab.trust', icon: ShieldCheck },
  { id: 'sources', key: 'proof.tab.sources', icon: LayoutGrid },
  { id: 'vault', key: 'proof.tab.vault', icon: SlidersHorizontal },
  { id: 'tools', key: 'proof.tab.tools', icon: LayoutGrid },
] as const

export function navPillClass(isActive: boolean): string {
  return isActive ? 'nav-pill nav-pill-active' : 'nav-pill'
}

export function navTileClass(isActive: boolean): string {
  return `nav-mobile-tile ${isActive ? 'nav-mobile-tile-active' : ''}`
}

export function navTabClass(isActive: boolean): string {
  return `nav-tab ${isActive ? 'nav-tab-active' : ''}`
}

export function eliteNavLinkClass(isActive: boolean): string {
  return `elite-nav-link${isActive ? 'elite-nav-link--active' : ''}`
}
