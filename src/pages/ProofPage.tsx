import { Suspense, lazy, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'
import { formatT } from '../i18n/format'
import { PROOF_TABS, type ProofTab } from '../lib/navRoutes'
import { claimCoverage, quotedInLastDays } from '../lib/claims'
import { useIntel } from '../hooks/useIntel'
import { useSourceMonitor } from '../hooks/useSourceMonitor'
import { usePrograms } from '../hooks/usePrograms'
import { AdvisoryBoard } from '../components/programs/AdvisoryBoard'
import { ChangeBellPanel } from '../components/programs/ChangeBellPanel'
import { RuleSentenceStrip } from '../components/programs/RuleSentenceStrip'
import { GazetteStrip } from '../components/programs/GazetteStrip'
import { PresenceDays } from '../components/programs/PresenceDays'
import { FeeInvoicePanel } from '../components/programs/FeeInvoicePanel'
import { RouteMixer } from '../components/programs/RouteMixer'
import { GoldStandardSpotlight } from '../components/programs/GoldStandardSpotlight'
import { ProgramsComplianceStrip } from '../components/programs/ProgramsComplianceStrip'
import { IntelWatchStrip } from '../components/intel/IntelWatchStrip'
import { trackUmami } from '../lib/umami'
import linkCheck from '../data/linkCheck.json'

/** A source host that the site linked to no longer resolves. Shown on /proof so a
 *  rotted figure's source is visible, not suppressed. Empty when the weekly
 *  link-check snapshot (1e) reports none. */
function deadHosts(): Array<{ program: string; what: string; url: string; status: string }> {
  const d = linkCheck as {
    schema?: string
    checkedAt?: string
    deadHosts?: Array<{ program: string; what: string; url: string; status: string; code?: number }>
  }
  if (!d || d.schema !== 'linkCheck/1' || !Array.isArray(d.deadHosts)) return []
  return d.deadHosts
}

/** Scope-limited snapshot summary: only the claim, official and proof URLs the site
 *  actually links to are counted (not the wider watched-source set). Absent until
 *  the weekly link-check (1e) has written a valid snapshot. */
function linkSummary(): { checkedAt: string; live: number; total: number; dead: number } | null {
  const d = linkCheck as {
    schema?: string
    checkedAt?: string
    live?: number
    dead?: number
    total?: number
  }
  if (!d || d.schema !== 'linkCheck/1' || !d.checkedAt) return null
  return { checkedAt: d.checkedAt.slice(0, 10), live: d.live ?? 0, dead: d.dead ?? 0, total: d.total ?? 0 }
}

const TrustPage = lazy(() => import('./TrustPage').then(m => ({ default: m.TrustPage })))
const SourceMonitorPage = lazy(() => import('./SourceMonitorPage').then(m => ({ default: m.SourceMonitorPage })))
const VaultPage = lazy(() => import('./VaultPage').then(m => ({ default: m.VaultPage })))
const ToolsPage = lazy(() => import('./ToolsPage').then(m => ({ default: m.ToolsPage })))

/**
 * Proof — one destination, four surfaces.
 *
 * Trust cards, source monitoring, the timestamp vault and the local Bitcoin
 * tools were four separate top-level items answering the same visitor question
 * ("can I check this myself?"). They are now tabs behind one address. Every
 * tab keeps its original route as a deep link, so old bookmarks still work.
 */
function isProofTab(value: string | null): value is ProofTab {
  return value === 'trust' || value === 'sources' || value === 'vault' || value === 'tools'
}

export function ProofPage() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const raw = params.get('tab')
  const tab: ProofTab = isProofTab(raw) ? raw : 'trust'
  const coverage = claimCoverage()
  const { intel } = useIntel()
  const { manifest } = useSourceMonitor()
  const { programs } = usePrograms()
  // Read the clock once at mount, not during every render, so the recency window
  // is stable and the compiler never sees Date.now() inside JSX.
  const [now] = useState(() => Date.now())
  const rereadRecent = quotedInLastDays(7, now)
  const [intelOpen, setIntelOpen] = useState(false)

  return (
    <div className="page-container px-4 sm:px-6 py-6 max-w-7xl mx-auto">
      <header className="mb-5">
        <span className="club-eyebrow block mb-2">{t('proof.eyebrow')}</span>
        <h1 className="font-display text-h2 font-semibold text-ink">{t('proof.title')}</h1>
        <p className="mt-2 max-w-2xl font-body text-body text-ink-secondary leading-relaxed">
          {t('proof.sub')}
        </p>
      </header>

      {(() => {
        const summary = linkSummary()
        const sweptRaw = intel?.sweep?.swept_at ?? summary?.checkedAt ?? null
        const sweepDate = sweptRaw
          ? new Date(sweptRaw).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              timeZone: 'UTC',
            })
          : null
        const parts: string[] = []
        if (sweepDate) parts.push(formatT(t, 'proof.lastSweep', { date: sweepDate }))
        if (summary) {
          parts.push(formatT(t, 'proof.urlsLive', { ok: summary.live, total: summary.total }))
          parts.push(formatT(t, 'proof.dead', { dead: summary.dead }))
        }
        if (manifest && typeof manifest.changed === 'number') {
          parts.push(formatT(t, 'proof.changedThisWeek', { changed: manifest.changed }))
        }
        return (
          <section
            aria-label="Live proof status"
            className="mb-6 rounded-xl border border-mp/60 bg-mp-section/40 px-4 py-4 sm:px-5"
          >
            {parts.length > 0 ? (
              <p className="font-body text-sm font-medium leading-relaxed">
                {parts.map((part, i) => (
                  <span key={i}>
                    {i > 0 && (
                      <span aria-hidden="true" className="mx-2 text-ink-muted">
                        ·
                      </span>
                    )}
                    <span className="text-ink">{part}</span>
                  </span>
                ))}
              </p>
            ) : (
              <p className="font-body text-sm text-ink-tertiary">Trust data pending</p>
            )}
          </section>
        )
      })()}

      {(() => {
        const summary = linkSummary()
        const dead = deadHosts()
        if (!summary && dead.length === 0) return null
        const shown = dead.slice(0, 6)
        return (
          <section
            id="source-health"
            aria-label="Source link health"
            className="mb-6 scroll-mt-header rounded-xl border border-mp/60 bg-mp-section/40 px-4 py-4 sm:px-5"
          >
            <h2 className="font-display text-lg font-semibold text-ink">Source link health</h2>
            {summary && (
              <p className="mt-1 max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
                Last checked {summary.checkedAt}: {summary.live} of {summary.total} claim, official
                and proof URLs live · {summary.dead} not reachable.
              </p>
            )}
            {dead.length > 0 && (
              <>
                <p className="mt-2 max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
                  {dead.length === 1
                    ? 'One source link did not load when we last checked it.'
                    : `${dead.length} source links did not load when we last checked them.`}{' '}
                  A source that cannot be reached is a figure whose page may have moved — treat it as
                  unverified until its host resolves again.
                </p>
                <ul className="mt-3 space-y-2">
                  {shown.map((x, i) => (
                    <li key={i} className="max-w-3xl font-mono text-xs text-ink-secondary leading-relaxed">
                      {x.program} ({x.what}): <span className="text-ink-muted">{x.status}</span>{' '}
                      <a href={x.url} target="_blank" rel="noopener noreferrer" className="underline">
                        {x.url}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )
      })()}

      {/*
        The page every "Unverified" label points at. It states the count, not a
        promise: how many figures have an official page behind them, and what we
        do with the rest.
      */}
      <section
        id="unverified"
        className="mb-7 scroll-mt-header rounded-xl border border-mp/60 bg-mp-section/40 px-4 py-4 sm:px-5"
      >
        <h2 className="font-display text-lg font-semibold text-ink">
          What &ldquo;unverified&rdquo; means here
        </h2>
        <p className="mt-2 max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
          A figure <strong className="text-ink">cites a source</strong> when we can point at the
          page that states it and quote its words. Today{' '}
          <strong className="text-ink">
            {coverage.figures_traced} of {coverage.figures_shown} figures
          </strong>{' '}
          on this site cite a source, and{' '}
          <strong className="text-ink">
            {rereadRecent} of those {coverage.figures_traced}
          </strong>{' '}
          have had their quote read back from the live page in the last seven days. The rest are
          labelled <strong className="text-ink">unverified</strong>: they show what the record has
          on file, and only figures that cite a source count toward the coverage numbers on this
          page.
        </p>
        <p className="mt-2 max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
          Quoting a page is not the same as the figure being right, and a page can change after we
          read it. A quote confirmation means those words were on the page when the checker opened
          it — nothing more.
        </p>
        <p className="mt-2 max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
          We show unverified figures because a labelled estimate is more use to you than a blank
          page — and we would rather you know exactly which numbers are ours and which are the
          government&rsquo;s.
        </p>
      </section>

      <nav aria-label={t('proof.tabsAria')} className="mb-6 border-b border-mp/60">
        <ul className="flex gap-1 overflow-x-auto">
          {PROOF_TABS.map(({ id, key, icon: Icon }) => {
            const active = id === tab
            return (
              <li key={id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setParams(id === 'trust' ? {} : { tab: id }, { replace: true })
                    trackUmami('proof_verify_used', { surface: id })
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-chrome transition-colors ${
                    active
                      ? 'border-btc-orange text-ink font-semibold'
                      : 'border-transparent text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon size={15} aria-hidden />
                  {t(key)}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <Suspense
        fallback={
          <div role="status" aria-busy="true" className="py-16 text-center text-sm text-ink-muted">
            {t('proof.loading')}
          </div>
        }
      >
        {tab === 'trust' && <TrustPage embedded />}
        {tab === 'sources' && <SourceMonitorPage embedded />}
        {tab === 'vault' && <VaultPage embedded />}
        {tab === 'tools' && <ToolsPage embedded />}
      </Suspense>

      {/*
        Corrections: what we changed and when. Plain text, newest first. Each
        line is a commit that can be read in the repository — nothing here is a
        promise about future accuracy.
      */}
      {/* Country intel — the cross-country research panels that used to stack on the
          /programs page now live here as ONE collapsible section (explorer stays focused).
          They are on-demand: nothing renders mid-page between the user and the catalogue. */}
      {programs.length > 0 && (
        <section
          id="country-intel"
          aria-label="Country intel"
          className="mt-10 scroll-mt-header rounded-xl border border-mp-border/70"
        >
          <button
            type="button"
            onClick={() => setIntelOpen((o) => !o)}
            aria-expanded={intelOpen}
            aria-controls="country-intel-panels"
            className="flex w-full min-h-[48px] items-center justify-between gap-3 rounded-xl px-4 py-3 text-left font-chrome text-sm font-semibold text-mp-ink"
          >
            <span>{t('programs.intelTitle')}</span>
            {intelOpen ? (
              <ChevronUp size={15} className="text-mp-ink-tertiary" aria-hidden="true" />
            ) : (
              <ChevronDown size={15} className="text-mp-ink-tertiary" aria-hidden="true" />
            )}
          </button>
          {intelOpen && (
            <div id="country-intel-panels" className="border-t border-mp-border-subtle px-4 py-6 sm:px-5">
              <AdvisoryBoard programs={programs} />
              <ChangeBellPanel programs={programs} />
              <RuleSentenceStrip programs={programs} />
              <GazetteStrip programs={programs} />
              <PresenceDays programs={programs} />
              <FeeInvoicePanel programs={programs} />
              <RouteMixer programs={programs} />
              <GoldStandardSpotlight programs={programs} />
              <ProgramsComplianceStrip />
              <IntelWatchStrip />
            </div>
          )}
        </section>
      )}

      <section id="corrections" className="mt-10 scroll-mt-header border-t border-mp/60 pt-6">
        <h2 className="font-display text-lg font-semibold text-ink">Corrections</h2>
        <p className="mt-1 max-w-3xl font-body text-sm text-ink-muted">
          Changes we made to the record, newest first. Each one is a commit in the repository.
        </p>
        <ol className="mt-4 space-y-3">
          <li className="max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
            <time dateTime="2026-11-14" className="font-mono text-xs text-ink-muted">
              14 Nov 2026
            </time>
            <br />
            Corrected the record against official pages. Argentina&rsquo;s citizenship-by-investment
            is announced by the Ministry of Economy (US$350,000 contribution or US$800,000 government
            security; applications targeted Q4 2026), not by a competitor firm. El Salvador&rsquo;s 2025
            reform narrowed compulsory legal-tender acceptance to voluntary, so the record now says
            &ldquo;narrowed&rdquo;, not &ldquo;revoked&rdquo;. Removed two unsourced floors that matched no live route
            (Portugal&rsquo;s $250,000 and Barbados&rsquo;s $200,000) so they render &ldquo;not on file&rdquo; until a source
            backs them. Fixed Mexico&rsquo;s $40k/$74k mismatch and stripped marketing language from
            thirteen records.
          </li>
          <li className="max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
            <time dateTime="2026-11-12" className="font-mono text-xs text-ink-muted">
              12 Nov 2026
            </time>
            <br />
            Corrected the Bitcoin block height on every timestamp. Each record keeps the
            height its stamp actually sits in: it is stored in the record and checked against
            the chain by the proof verifier. (A planned change will consolidate this to a
            single proof snapshot read at build; until that lands, the record is the source.)
          </li>
          <li className="max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
            <time dateTime="2026-11-12" className="font-mono text-xs text-ink-muted">
              12 Nov 2026
            </time>
            <br />
            Found two records whose timestamp covered older content than the page showed:
            Dominica and Argentina carried a stamp for an earlier version while their entries had
            already been edited. The edited records reached production at 03:25 UTC on 12 Nov and
            the re-stamp at 14:28 UTC, so for about eleven hours visitors saw
            &ldquo;Bitcoin timestamped&rdquo; on content the stamp did not cover. Both records are
            now stamped for what the page shows. A record whose content has moved since its stamp
            now says &ldquo;changed since last timestamp&rdquo; instead.
          </li>
          <li className="max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
            <time dateTime="2026-11-12" className="font-mono text-xs text-ink-muted">
              12 Nov 2026
            </time>
            <br />
            Removed 20 pathway proofs that do not appear in Satohash&rsquo;s public stamp list.
            They no longer carry a height, a link or a badge.
          </li>
          <li className="max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
            <time dateTime="2026-11-12" className="font-mono text-xs text-ink-muted">
              12 Nov 2026
            </time>
            <br />
            Removed Argentina&rsquo;s minimum of $50,000, typical of $100,000 and 3&ndash;8 month
            timeline. No official page states them. The statute figure the decree does state
            (ARS 1,500,000) stays, with its quote.
          </li>
          <li className="max-w-3xl font-body text-sm text-ink-secondary leading-relaxed">
            <time dateTime="2026-11-12" className="font-mono text-xs text-ink-muted">
              12 Nov 2026
            </time>
            <br />
            Replaced five hosts that no longer resolve. For Cayman Islands, Vanuatu and
            Brazil&rsquo;s foreign ministry the replacement is the government&rsquo;s own page.
            For St Lucia and Grenada the replacement host is a programme site we have not
            confirmed is government-run, so both are labelled a replacement host, not an
            official one. Grenada&rsquo;s figures carry that label until a government page links
            to the site.
          </li>
        </ol>
      </section>
    </div>
  )
}
