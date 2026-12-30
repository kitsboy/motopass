import { memo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Bell, Check, Zap } from 'lucide-react';
import { ProofBadge } from '../ui/ProofBadge'
import { figuresTracedFor, quoteConfirmedOn } from '../../lib/claims';
import { evidenceFor } from '../../lib/factEvidence';
import { CountryFlag } from '../ui/CountryTitle';
import { IntelStatusBadge } from '../intel/IntelStatusBadge';
import { useI18n } from '../../i18n/I18nContext';
import { MerchantDensityBadge } from '../btcmap/MerchantDensityBadge';
import { ProgramTrustChip } from './ProgramTrustChip';
import { cinematicIdToNumber } from '../../lib/programAdapter';
import { spring } from '../../lib/motion';
import { SovereigntyScoreTooltip } from './SovereigntyScoreTooltip';
import { DecisionClocks } from './DecisionClocks';
import { gazetteHits, gazetteLine } from '../../lib/gazetteWatch';
import { tierTooltipKey } from '../../lib/programTier';
import { RouteStatusBanner } from './RouteStatusBanner';
import { Program, scoreWeight } from './types';

function GazetteCardLine({ program }: { program: Program }) {
  const { t } = useI18n();
  const line = gazetteLine(gazetteHits({
    sources: program.sources,
    officialUrls: program.legalCompliance?.official_urls,
    watchUrls: program.watchUrls,
  }));
  if (line === 'none') return null;
  const key = line === 'changed' ? 'gazette.changed' : line === 'watched' ? 'gazette.watched' : 'gazette.cited';
  return (
    <p className={`mt-2 font-mono text-[11px] uppercase tracking-wide ${line === 'cited' ? 'text-mp-ink-tertiary' : 'text-mp-ink'}`}>
      {t(key)}
    </p>
  );
}

interface ProgramCardProps {
  program: Program;
  onSelect: (program: Program) => void;
  index?: number;
  inPortfolio?: boolean;
  onTogglePortfolio?: (program: Program) => void;
  watched?: boolean;
  onToggleWatch?: (program: Program) => void;
  /** Opens the modal on its Evidence tab; the card itself clips a popover. */
  onShowEvidence?: (program: Program) => void;
}

/**
 * ProgramCard
 * Mobile-primary presentation of a jurisdiction program (desktop defaults to
 * the dense ProgramsTable instead — see ProgramsPage). Visual weight scales
 * with sovereigntyScore: flagship programs (≥85) get a heavier amber border
 * and a wax-seal corner mark; standard programs stay quiet.
 * Mobile: full-width stacked card, tap anywhere opens ProgramModal.
 */
export const ProgramCard = memo(function ProgramCard({
  program,
  onSelect,
  index = 0,
  inPortfolio = false,
  onTogglePortfolio,
  watched = false,
  onToggleWatch,
  onShowEvidence: _onShowEvidence,
}: ProgramCardProps) {
  const weight = scoreWeight(program.sovereigntyScore);
  const isFlagship = weight === 'flagship';
  const reduceMotion = useReducedMotion();

  // The root is a div, not a button: the card already contains its own
  // watch/portfolio controls, and the facts badge is a third one.
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(program);
    }
  };

  const cardClassName = `group relative w-full min-w-0 cursor-pointer overflow-hidden rounded-card border bg-mp-card p-5 text-left shadow-mp-1 transition-[box-shadow,border-color] duration-base ease-spring-gentle hover:shadow-mp-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mp-btc ${
    isFlagship ? 'border-mp-btc/35 hover:border-mp-btc/55' : 'border-mp-border hover:border-mp-copper/40'
  }`;

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    onTogglePortfolio?.(program);
  };

  const handleWatchToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleWatch?.(program);
  };

  if (reduceMotion) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(program)}
        onKeyDown={handleKeyDown}
        className={cardClassName}
      >
        <ProgramCardContent
          program={program}
          isFlagship={isFlagship}
          inPortfolio={inPortfolio}
          onTogglePortfolio={onTogglePortfolio ? handleToggle : undefined}
          watched={watched}
          onToggleWatch={onToggleWatch ? handleWatchToggle : undefined}
          onShowEvidence={_onShowEvidence}
          reduceMotion={reduceMotion}
        />
      </div>
    );
  }

  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(program)}
      onKeyDown={handleKeyDown}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-8%' }}
      transition={{ duration: 0.45, delay: Math.min(index, 6) * 0.05, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      className={cardClassName}
    >
      <ProgramCardContent
        program={program}
        isFlagship={isFlagship}
        inPortfolio={inPortfolio}
        onTogglePortfolio={onTogglePortfolio ? handleToggle : undefined}
        watched={watched}
        onToggleWatch={onToggleWatch ? handleWatchToggle : undefined}
        onShowEvidence={_onShowEvidence}
        reduceMotion={reduceMotion}
      />
    </motion.div>
  );
});

function ProgramCardContent({
  program,
  isFlagship,
  inPortfolio,
  onTogglePortfolio,
  watched,
  onToggleWatch,
  onShowEvidence: _onShowEvidence,
  reduceMotion,
}: {
  program: Program;
  isFlagship: boolean;
  inPortfolio: boolean;
  onTogglePortfolio?: (e: React.MouseEvent) => void;
  watched?: boolean;
  onToggleWatch?: (e: React.MouseEvent) => void;
  onShowEvidence?: (program: Program) => void;
  reduceMotion: boolean;
}) {
  const { t } = useI18n();

  return (
    <>
      {isFlagship && (
        <span
          className="absolute -right-8 -top-8 h-16 w-16 rotate-45 bg-gradient-seal opacity-90"
          aria-hidden="true"
        />
      )}

      {program.routeStatus && program.routeStatus !== 'open' && (
        <RouteStatusBanner program={program} />
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <CountryFlag
            name={program.country}
            emoji={program.flag ?? program.countryCode}
            size="md"
          />
          <h3 className="min-w-0 flex-1 font-display text-lg2 leading-tight text-mp-ink">{program.country}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {onToggleWatch && (
            <button
              type="button"
              onClick={onToggleWatch}
              aria-label={watched ? 'Remove from watch-list' : 'Watch for changes'}
              title={watched ? 'Remove from watch-list' : 'Watch for changes'}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors duration-fast ${
                watched
                  ? 'border-btc-orange/45 bg-btc-orange-soft/60 text-btc-orange shadow-[0_0_10px_rgba(255,149,0,0.15)]'
                  : 'border-mp-border bg-mp-section text-mp-ink-tertiary hover:border-btc-orange/30 hover:text-btc-orange'
              }`}
            >
              <Bell size={13} strokeWidth={watched ? 2.5 : 2} />
            </button>
          )}
          {onTogglePortfolio && (
            <motion.button
              type="button"
              onClick={onTogglePortfolio}
              aria-label={inPortfolio ? 'Remove from portfolio' : 'Add to portfolio'}
              aria-pressed={inPortfolio}
              whileTap={reduceMotion ? undefined : { scale: 0.85, transition: spring.snappy }}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors duration-fast ${
                inPortfolio
                  ? 'border-mp-btc/40 bg-mp-btc-soft text-mp-btc-text'
                  : 'border-mp-border bg-mp-section text-mp-ink-tertiary hover:border-mp-btc/30 hover:text-mp-btc-text'
              }`}
            >
              <motion.span
                key={inPortfolio ? 'on' : 'off'}
                initial={reduceMotion ? false : { scale: inPortfolio ? 0.4 : 1, rotate: inPortfolio ? -90 : 0 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={reduceMotion ? { duration: 0 } : spring.pop}
                className="inline-flex"
              >
                <Check size={14} strokeWidth={inPortfolio ? 2.5 : 2} />
              </motion.span>
            </motion.button>
          )}
        </div>
      </div>
      <span
        className="mt-1 block max-w-full truncate font-chrome text-[11px] uppercase tracking-wide text-mp-ink-tertiary"
        title={`${program.tier} · ${program.region}. ${t(tierTooltipKey(program.tier))}`}
      >
        {program.tier} &middot; {program.region}
      </span>

      <div className="mt-2 flex w-full flex-wrap items-center gap-1.5">
        <DecisionClocks program={program} variant="pill" />
        {program.lightningReady && (
          <span className="inline-flex items-center gap-0.5 rounded-chip border border-mp-btc/30 bg-mp-btc-soft px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-mp-btc-text">
            <Zap size={9} aria-hidden="true" />
            {t('modal.lightning')}
          </span>
        )}
        {program.highlightBtcFriendly && (
          <span className="inline-flex items-center gap-0.5 rounded-chip border border-mp-btc/50 bg-mp-btc-soft px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-mp-btc-text">
            ₿ {t('programs.presetBitcoinFriendly')}
          </span>
        )}
        {program.policyMentionsBtc && (
          <span className="inline-flex items-center gap-0.5 rounded-chip border border-mp-copper/30 bg-mp-section px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-mp-copper">
            ₿ {t('programs.presetBitcoinPolicy')}
          </span>
        )}
        <MerchantDensityBadge programName={program.country} programId={cinematicIdToNumber(program.id)} />
        <IntelStatusBadge programName={program.country} compact />
        <ProgramTrustChip country={program.country} />
        <ProofBadge
          status={program.proofStatus}
          compact
          programName={program.country}
          stampedAt={program.proofStampedAt}
        />
      </div>
      <SourceFetchedLine name={program.country} paths={Object.keys(program.claimSources ?? {})} />

      <p className="mt-3 font-body text-sm leading-relaxed text-mp-ink-secondary">{program.summary}</p>
      {program.watchChanged && (
        <p className="mt-2 font-mono text-[11px] uppercase tracking-wide text-mp-wax">{t('bell.cardLine')}</p>
      )}
      <GazetteCardLine program={program} />

      <div className="mt-4 border-t border-mp-border-subtle pt-4">
        <dl className="space-y-2">
          <div>
            <dt className="font-chrome text-[10px] uppercase tracking-wide text-mp-ink-tertiary">
              {t('programs.minInvestMainApplicant')}
            </dt>
            <dd className="mt-0.5">
              <MinimumLine program={program} />
            </dd>
          </div>
          <div>
            <dt className="font-chrome text-[10px] uppercase tracking-wide text-mp-ink-tertiary">
              {t('programs.figuresTracedLabel')}
            </dt>
            <dd className="mt-0.5">
              <TracedFigures name={program.country} />
            </dd>
          </div>
          <div>
            <dt className="font-chrome text-[10px] uppercase tracking-wide text-mp-ink-tertiary">{t('programs.ratingLabel')}</dt>
            <dd className="mt-0.5">
              <SovereigntyScoreTooltip program={program} score={program.sovereigntyScore} isFlagship={isFlagship} />
            </dd>
          </div>
        </dl>
        <DecisionClocks program={program} variant="strip" showEvidence />
      </div>
    </>
  );
}

/**
 * "2 of 14 figures traced" — the same audit that feeds the hero and /proof.
 * When a record has no coverage row the line says so rather than implying zero.
 */
function TracedFigures({ name }: { name: string }) {
  const { t } = useI18n()
  const row = figuresTracedFor(name)
  if (!row) return <span className="text-xs text-mp-ink-muted italic">{t('programs.notOnFile')}</span>
  return (
    <span className="font-mono text-xs text-mp-ink">
      {t('programs.figuresTraced')
        .replace('{traced}', String(row.traced))
        .replace('{total}', String(row.shown))}
    </span>
  )
}

/**
 * One date line per card: when the source page was last actually fetched by the
 * probe. Replaces the previous three competing dates and the green "fresh" pill.
 */
function SourceFetchedLine({ name, paths }: { name: string; paths: string[] }) {
  const { t } = useI18n()
  const [now] = useState(() => Date.now())
  // Only the quote checker's reads are dated. A probe timestamp says the page
  // was opened, not that the words on it were read back.
  const dates = paths.map((path) => quoteConfirmedOn(name, path)).filter(Boolean) as string[]
  if (dates.length === 0) return null
  const latest = dates.sort()[dates.length - 1]
  const at = Date.parse(`${latest}T00:00:00Z`)
  const days = Math.max(0, Math.floor((now - at) / 86_400_000))
  const date = new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const label =
    days === 0
      ? t('programs.sourceFetchedToday').replace('{date}', date)
      : days === 1
        ? t('programs.sourceFetchedOne').replace('{date}', date)
        : t('programs.sourceFetchedDays').replace('{days}', String(days)).replace('{date}', date)
  return (
    <p className="mt-2 font-mono text-[10px] uppercase tracking-wide text-mp-ink-tertiary">{label}</p>
  )
}


/**
 * The minimum in the currency the government states, plus the page it came from
 * when the record carries one. Sats are not shown: no live price is wired yet.
 */
function MinimumLine({ program }: { program: Program }) {
  const { t } = useI18n()
  if (program.minOnFile === false || !program.minInvestment) {
    return <span className="block text-xs italic text-mp-ink-muted">{t('programs.notOnFile')}</span>
  }
  const claim = (program as { minClaim?: { url?: string; quote?: string; fetched?: string } | null }).minClaim
  const evidence = claim?.url ? { source: claim.url, date: claim.fetched ?? null } : evidenceFor(program, 'min_investment')
  // A date appears only when the quote checker read the page back.
  const confirmedAt = claim?.url ? quoteConfirmedOn(program.country, 'finance.min_investment_usd') : null
  const confirmedOn = confirmedAt
    ? new Date(`${confirmedAt}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    : null
  return (
    <span className="block">
      <span className="font-mono text-xs font-semibold text-mp-ink">US${program.minInvestment.toLocaleString('en-US')}</span>
      {evidence?.source ? (
        <>
          <a
            href={evidence.source}
            target="_blank"
            rel="noreferrer noopener"
            className="ml-1.5 underline decoration-dotted text-[10px] text-mp-ink-secondary"
            onClick={(event) => event.stopPropagation()}
          >
            {t('programs.sourceLink')}
          </a>
          <span className="ml-1.5 text-[10px] text-mp-ink-muted">
            {confirmedOn
              ? t('programs.quoteConfirmedOn').replace('{date}', confirmedOn)
              : t('programs.sourceNotReread')}
          </span>
        </>
      ) : (
        <span className="ml-1.5 align-middle">
          <span className="text-[10px] italic text-mp-ink-muted">{t('programs.noSource')}</span>
        </span>
      )}
    </span>
  )
}
