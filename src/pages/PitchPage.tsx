import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, CheckCircle2, Activity } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'
import { formatT } from '../i18n/format'
import { BtcPriceTicker } from '../components/BtcPriceTicker'
import { HeroCtaLink } from '../components/pitch/HeroCtaLink'
import { StampPlate } from '../components/pitch/StampPlate'
import { PitchRevealSection } from '../components/pitch/PitchRevealSection'
import { PitchTrustedStrip } from '../components/pitch/PitchTrustedStrip'
import { Card } from '../components/ui/Card'
import { IntelWatchStrip } from '../components/intel/IntelWatchStrip'
import { usePrograms } from '../hooks/usePrograms'
import { useLaunchGates } from '../hooks/useLaunchGates'
import { useIntel } from '../hooks/useIntel'
import { computePitchStats } from '../lib/pitchStats'
import type { TranslationKey } from '../i18n/translations'

/** Quick-pick countries — only real catalogue members (ids resolved from data). */
const QUICK_PICK_NAMES = [
  'El Salvador',
  'Portugal',
  'Uruguay',
  'St. Kitts and Nevis',
  'Malta',
  'Bahamas',
] as const

type StepDef = {
  id: string
  titleKey: TranslationKey
  bodyKey: TranslationKey
  ctaKey: TranslationKey
  to: string
}

const STEPS: readonly StepDef[] = [
  {
    id: 'compare',
    titleKey: 'pitch.steps.compare.title',
    bodyKey: 'pitch.steps.compare.body',
    ctaKey: 'pitch.steps.compare.cta',
    to: '/programs',
  },
  {
    id: 'plan',
    titleKey: 'pitch.steps.model.title',
    bodyKey: 'pitch.steps.model.body',
    ctaKey: 'pitch.steps.plan.cta',
    to: '/plan',
  },
  {
    id: 'verify',
    titleKey: 'pitch.steps.verify.title',
    bodyKey: 'pitch.steps.verify.body',
    ctaKey: 'pitch.steps.verify.cta',
    to: '/proof',
  },
]

/**
 * Home — one job, one CTA, honest receipts. Five sections:
 * hero (headline + Compare + one live status strip) → why-trust-it (one live
 * "what changed this week" panel) → how-it-works (Explore → Plan → Verify) →
 * what's inside (quick-pick chips + the real catalogue) → start (one primary
 * CTA + a quiet "get notified" line, no amber closed banner). Apply is demoted,
 * the rotating taglines and the duplicate stat grid are gone.
 */
export function PitchPage() {
  const { t } = useI18n()
  const { programs, loading } = usePrograms()
  const { intel } = useIntel()
  const { applicationsOpen } = useLaunchGates()

  const stats = useMemo(() => (programs.length ? computePitchStats(programs) : null), [programs])
  const count = stats?.programCount ?? 0

  /** The real last-sweep date from the daily intel pipeline (never a stale research re-read). */
  const sweepDate = useMemo(
    () => (intel?.sweep?.swept_at ? intel.sweep.swept_at.slice(0, 10) : undefined),
    [intel],
  )

  /** Distinct official URLs cited across the catalogue — a real, honest count. */
  const officialSources = useMemo(() => {
    const urls = new Set<string>()
    for (const p of programs) {
      p.sources?.forEach((u) => urls.add(u))
      p.legal_compliance?.official_urls?.forEach((u) => urls.add(u))
      if (p.claim_sources) {
        for (const c of Object.values(p.claim_sources)) {
          if (c?.url) urls.add(c.url)
        }
      }
    }
    return urls.size
  }, [programs])

  const quickPicks = useMemo(
    () =>
      QUICK_PICK_NAMES.map((name) => programs.find((p) => p.name === name)).filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [programs],
  )

  return (
    <div className="page-container bg-mp-canvas">
      {/* ── 1. Hero — one headline, one CTA, one honest status strip ── */}
      <section
        id="pitch-hero"
        className="relative isolate w-full overflow-hidden scroll-mt-header"
      >
        {/* Full-bleed header image at 15% opacity with a slow drift. */}
        <div className="hero-backdrop" aria-hidden="true">
          <img
            src="/images/header-elite.webp"
            alt=""
            width={1168}
            height={784}
            decoding="async"
            className="hero-backdrop__img"
          />
        </div>
        <div className="mx-auto flex max-w-7xl flex-col justify-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:py-24">
          <div className="hero-copy max-w-2xl">
            {sweepDate && (
              <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-mp-border-subtle bg-mp-card px-3 py-1.5 font-mono text-[11px] tracking-wide text-mp-ink-secondary">
                <span className="inline-flex h-1.5 w-1.5 rounded-full bg-mp-proof" aria-hidden />
                {formatT(t, 'pitch.hero.eyebrowLatest', { date: sweepDate })}
              </span>
            )}

            <h1 className="font-display text-hero font-semibold tracking-tight text-ink text-balance">
              {t('pitch.h1')}
            </h1>

            <p className="mt-5 max-w-lg font-body text-body-lg text-ink-secondary leading-relaxed">
              {stats ? formatT(t, 'pitch.sub', { count }) : t('pitch.subPending')}
            </p>

            <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3">
              <HeroCtaLink to="/programs" variant="primary">
                {stats ? formatT(t, 'pitch.cta', { count }) : t('pitch.ctaPending')} <ArrowRight size={18} />
              </HeroCtaLink>
              <Link
                to="/proof"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-1 text-sm font-medium text-mp-ink-secondary hover:text-mp-ink underline underline-offset-4 decoration-mp-border-strong"
              >
                {t('pitch.verifyCta')}
              </Link>
            </div>

            {stats && (
              <p className="mt-8 inline-flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-mp-md border border-mp-border-subtle bg-mp-card px-4 py-3 font-mono text-[11px] text-mp-ink-secondary">
                <span key="co" className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-mp-proof" aria-hidden />
                  {formatT(t, 'pitch.status.countries', { count })}
                </span>
                <span className="text-mp-ink-tertiary/70" aria-hidden>·</span>
                <span key="so">{formatT(t, 'pitch.status.officialSources', { official: officialSources })}</span>
                <span className="text-mp-ink-tertiary/70" aria-hidden>·</span>
                {sweepDate && (
                  <span key="ls">
                    {formatT(t, 'pitch.status.lastSweep', { date: sweepDate })}
                  </span>
                )}
                <span className="text-mp-ink-tertiary/70" aria-hidden>·</span>
                <span key="st">{t('pitch.status.stampedOnBitcoin')}</span>
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-mp-ink-tertiary">
              <BtcPriceTicker variant="hero" />
            </div>
          </div>

          <div className="mx-auto w-full max-w-[480px] lg:w-[38%] lg:self-center">
            <StampPlate />
          </div>
        </div>
      </section>

      {/* ── 2. Why trust it — one live "what changed this week" panel ── */}
      <PitchRevealSection
        id="pitch-trust"
        stagger={0.04}
        className="surface-band px-4 sm:px-6 py-14 sm:py-16 scroll-mt-header"
      >
        <div className="max-w-7xl mx-auto">
          <div className="mb-8 max-w-2xl">
            <span className="block font-mono text-[11px] tracking-wide text-mp-ink-tertiary mb-3">
              {t('pitch.trust.eyebrow')}
            </span>
            <h2 className="font-display text-h2 font-semibold text-ink tracking-tight">
              {t('pitch.trust.title')}
            </h2>
            <p className="mt-3 font-body text-body text-ink-secondary leading-relaxed">
              {t('pitch.trust.sub')}
            </p>
          </div>

          <div className="rounded-mp-lg border border-mp-border-subtle bg-mp-card p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="block font-mono text-[11px] tracking-wide text-mp-ink-tertiary">
                  {t('pitch.changedThisWeek.eyebrow')}
                </span>
                <h3 className="mt-0.5 font-display text-h3 font-semibold text-ink">
                  {t('pitch.changedThisWeek.title')}
                </h3>
              </div>
              <Link
                to="/proof"
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-mp-btc-text hover:text-mp-accent"
              >
                {t('pitch.changedThisWeek.cta')} <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
            <IntelWatchStrip variant="full" />
          </div>
        </div>
      </PitchRevealSection>

      {/* ── 3. How it works — Explore → Plan → Verify, no dead ends ── */}
      <PitchRevealSection
        id="pitch-how"
        stagger={0.06}
        className="px-4 sm:px-6 py-14 sm:py-16 max-w-7xl mx-auto scroll-mt-header"
      >
        <span className="block font-mono text-[11px] tracking-wide text-mp-ink-tertiary mb-3">
          {t('pitch.steps.eyebrow')}
        </span>
        <h2 className="font-display text-h2 font-semibold text-ink mb-10">{t('pitch.steps.title')}</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <Card key={step.id} className="!p-6 relative overflow-hidden">
              <span
                className="absolute top-4 right-5 font-display text-5xl font-bold text-mp-ink-tertiary/10 select-none"
                aria-hidden
              >
                {i + 1}
              </span>
              <h3 className="font-display font-semibold text-h4 text-ink mb-3 relative">
                {formatT(t, step.titleKey, { count })}
              </h3>
              <p className="text-sm text-ink-secondary leading-relaxed relative">
                {formatT(t, step.bodyKey, { count })}
              </p>
              <Link
                to={step.to}
                className="mt-4 inline-flex min-h-[44px] items-center gap-1 px-0.5 text-sm font-chrome text-mp-btc-text"
              >
                {formatT(t, step.ctaKey, { count })} <ArrowRight size={13} aria-hidden />
              </Link>
            </Card>
          ))}
        </div>
      </PitchRevealSection>

      {/* ── 4. What's inside — quick picks + the real catalogue ── */}
      <PitchRevealSection
        id="pitch-browse"
        stagger={0.08}
        className="surface-band px-4 sm:px-6 py-12 sm:py-14 scroll-mt-header"
      >
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <span className="block font-mono text-[11px] tracking-wide text-mp-ink-tertiary mb-3">
                {t('pitch.browse.eyebrow')}
              </span>
              <h2 className="font-display text-h2 font-semibold text-ink">
                {stats ? formatT(t, 'pitch.browse.title', { count }) : t('pitch.browse.titlePending')}
              </h2>
            </div>
            <Link
              to="/programs"
              className="btn-secondary text-sm inline-flex items-center gap-2 w-full sm:w-auto justify-center"
            >
              {stats ? formatT(t, 'pitch.browse.cta', { count }) : t('pitch.browse.ctaPending')}{' '}
              <ArrowRight size={14} aria-hidden />
            </Link>
          </div>

          {quickPicks.length > 0 && (
            <div className="mb-8 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-wide text-mp-ink-tertiary">
                <Activity size={13} aria-hidden />
                {t('pitch.quickPick.eyebrow')}
              </span>
              {quickPicks.map((p) => (
                <Link
                  key={p.id}
                  to={`/programs?program=${p.id}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-mp-border-subtle bg-mp-card px-4 py-2 text-sm font-medium text-mp-ink hover:border-mp-btc-text/50 hover:text-mp-btc-text transition-colors duration-fast focus-visible:outline-2 outline-offset-2 outline-btc-orange"
                >
                  <span aria-hidden>{p.flag}</span>
                  {p.name}
                </Link>
              ))}
            </div>
          )}

          <PitchTrustedStrip programs={programs} loading={loading} />
        </div>
      </PitchRevealSection>

      {/* ── 5. Start — one primary CTA, one quiet get-notified line ── */}
      <PitchRevealSection
        id="pitch-start"
        stagger={0.1}
        className="px-4 sm:px-6 pb-16 sm:pb-20 pt-14 max-w-7xl mx-auto scroll-mt-header"
      >
        <Card variant="banner" className="!p-8 sm:!p-10">
          <div className="max-w-2xl">
            <span className="block font-mono text-[11px] tracking-wide text-mp-ink-tertiary mb-3">
              {t('pitch.browse.eyebrow')}
            </span>
            <h2 className="font-display text-h2 font-semibold text-ink mb-3">{t('pitch.start.title')}</h2>
            <p className="font-body text-body text-ink-secondary leading-relaxed mb-6">{t('pitch.start.body')}</p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <Link to="/programs" className="btn-primary text-sm inline-flex items-center justify-center gap-2">
                {stats ? formatT(t, 'pitch.cta', { count }) : t('pitch.ctaPending')} <ArrowRight size={16} aria-hidden />
              </Link>
              <p className="text-sm text-ink-secondary">
                {t('pitch.start.notify')}{' '}
                {applicationsOpen ? null : (
                  <Link
                    to="/register"
                    className="inline-flex min-h-[44px] items-center gap-1.5 px-0.5 text-sm font-semibold text-mp-btc-text hover:text-mp-accent underline underline-offset-4 decoration-mp-btc-text/40"
                  >
                    <BadgeCheck size={15} aria-hidden /> {t('nav.getNotified')}
                  </Link>
                )}
              </p>
            </div>
          </div>
        </Card>
      </PitchRevealSection>
    </div>
  )
}
