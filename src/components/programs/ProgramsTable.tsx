import { useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { motion } from 'motion/react';
import { Check, ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { ProofBadge } from '../ui/ProofBadge';
import { FreshnessBadge } from '../ui/FreshnessBadge';
import { SourcesProbedNote } from './SourcesProbedNote';
import { ProgramTrustChip } from './ProgramTrustChip';
import { IntelStatusBadge } from '../intel/IntelStatusBadge';
import { CountryFlag } from '../ui/CountryTitle';
import { BtcDualPrice } from '../BtcDualPrice';
import type { ProgramsTableDensity } from '../../lib/portfolioStorage';
import { useI18n } from '../../i18n/I18nContext';
import { programFacts } from '../../lib/factCoverage';
import { FactsBadge } from './FactsBadge';
import { tierTooltipKey } from '../../lib/programTier';
import { Program, scoreWeight } from './types';
import { cinematicIdToNumber } from '../../lib/programAdapter';
import { SovereigntyScoreTooltip } from './SovereigntyScoreTooltip';
import { DecisionClocks } from './DecisionClocks';
import { gazetteHits, gazetteLine } from '../../lib/gazetteWatch';

interface ProgramsTableProps {
  programs: Program[];
  onSelect: (program: Program) => void;
  portfolioIds?: number[];
  onTogglePortfolio?: (program: Program) => void;
  density?: ProgramsTableDensity;
}

/**
 * ProgramsTable
 * Desktop-only dense table — a family office scanning 50 jurisdictions wants
 * rows, not tiles. Flagship rows (score ≥85) get a left amber rule instead
 * of a full card treatment, keeping density high without losing hierarchy.
 * Not used on mobile — ProgramsPage swaps to ProgramCard stack below `lg`.
 */
function GazetteTableLine({ program }: { program: Program }) {
  const { t } = useI18n();
  const line = gazetteLine(gazetteHits({
    sources: program.sources,
    officialUrls: program.legalCompliance?.official_urls,
    watchUrls: program.watchUrls,
  }));
  if (line === 'none') return null;
  const key = line === 'changed' ? 'gazette.changed' : line === 'watched' ? 'gazette.watched' : 'gazette.cited';
  return <span className="block font-mono text-[9px] uppercase tracking-wide text-mp-ink-tertiary">{t(key)}</span>;
}

type SortDir = 'asc' | 'desc' | null

export function ProgramsTable({
  programs,
  onSelect,
  portfolioIds = [],
  onTogglePortfolio,
  density = 'comfortable',
}: ProgramsTableProps) {
  const { t } = useI18n();
  const [scoreSort, setScoreSort] = useState<SortDir>(null);
  const [factsSort, setFactsSort] = useState<SortDir>(null);
  const facts = useMemo(
    () => new Map(programs.map(program => [program.id, programFacts(program)])),
    [programs],
  );
  const portfolioSet = new Set(portfolioIds);
  const compact = density === 'compact';
  const cellPad = compact ? 'py-2' : 'py-3';
  const toggleSize = 'h-11 w-11';
  const freshnessLabels = {
    fresh: t('programs.freshnessFresh'),
    recent: t('programs.freshnessRecent'),
    stale: t('programs.freshnessStale'),
    proof: t('programs.freshnessProof'),
    checked: t('programs.freshnessChecked'),
  };

  const sortedPrograms = useMemo(() => {
    const have = (id: string) => (facts.get(id) ?? []).filter(fact => fact.have).length;
    if (factsSort) {
      return [...programs].sort((a, b) => {
        const diff = have(a.id) - have(b.id);
        return factsSort === 'asc' ? diff : -diff;
      });
    }
    if (!scoreSort) return programs;
    return [...programs].sort((a, b) => {
      const diff = a.sovereigntyScore - b.sovereigntyScore;
      return scoreSort === 'asc' ? diff : -diff;
    });
  }, [programs, scoreSort, factsSort, facts]);

  const toggleScoreSort = () => {
    setFactsSort(null);
    setScoreSort(prev => (prev === null ? 'desc' : prev === 'desc' ? 'asc' : null));
  };

  const toggleFactsSort = () => {
    setScoreSort(null);
    setFactsSort(prev => (prev === null ? 'desc' : prev === 'desc' ? 'asc' : null));
  };

  return (
    <table
      className={`w-full border-separate border-spacing-0 text-start programs-table-sticky mp-table-zebra ${compact ? 'programs-table-compact' : 'programs-table-comfortable'}`}
      aria-label={t('programs.tableAria')}
    >
      <caption className="sr-only">{t('programs.tableSubtitle')}</caption>
      <thead>
        <tr className="font-chrome text-[11px] uppercase tracking-wide text-mp-ink-tertiary">
          {onTogglePortfolio && (
            <th scope="col" className={`border-b border-mp-border-subtle ${cellPad} pe-2 font-medium w-10`}>
              <span className="sr-only">{t('programs.inPortfolio')}</span>
            </th>
          )}
          <th scope="col" className={`border-b border-mp-border-subtle ${cellPad} pe-4 font-medium`}>{t('programs.jurisdiction')}</th>
          <th scope="col" className={`border-b border-mp-border-subtle ${cellPad} pe-4 font-medium`}>{t('programs.tier')}</th>
          <th scope="col" className={`border-b border-mp-border-subtle ${cellPad} pe-4 text-end font-medium`}>
            <span className="text-mp-btc-text">₿</span> {t('programs.minInvest')}
          </th>
          <th scope="col" className={`border-b border-mp-border-subtle ${cellPad} pe-4 text-end font-medium`}>{t('programs.timeline')}</th>
          <th
            scope="col"
            aria-sort={scoreSort === 'asc' ? 'ascending' : scoreSort === 'desc' ? 'descending' : 'none'}
            className={`border-b border-mp-border-subtle ${cellPad} pe-4 text-end font-medium`}
          >
            <button
              type="button"
              onClick={toggleScoreSort}
              className={`inline-flex items-center gap-1 font-chrome text-[11px] uppercase tracking-wide transition-colors hover:text-mp-btc-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mp-btc ${scoreSort ? 'text-mp-btc-text' : 'text-inherit'}`}
              aria-label={t('programs.sortSovereignty')}
            >
              {t('programs.score')}
              {scoreSort === 'desc' && <ChevronDown size={12} aria-hidden="true" />}
              {scoreSort === 'asc' && <ChevronUp size={12} aria-hidden="true" />}
              {scoreSort === null && <ChevronsUpDown size={12} className="opacity-45" aria-hidden="true" />}
            </button>
          </th>
          <th
            scope="col"
            aria-sort={factsSort === 'asc' ? 'ascending' : factsSort === 'desc' ? 'descending' : 'none'}
            className={`border-b border-mp-border-subtle ${cellPad} pe-4 text-end font-medium`}
          >
            <button
              type="button"
              onClick={toggleFactsSort}
              className={`inline-flex items-center gap-1 font-chrome text-[11px] uppercase tracking-wide transition-colors hover:text-mp-btc-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mp-btc ${factsSort ? 'text-mp-btc-text' : 'text-inherit'}`}
              title={t('programs.factsHint')}
            >
              {t('programs.facts')}
              {factsSort === 'desc' && <ChevronDown size={12} aria-hidden="true" />}
              {factsSort === 'asc' && <ChevronUp size={12} aria-hidden="true" />}
              {factsSort === null && <ChevronsUpDown size={12} className="opacity-45" aria-hidden="true" />}
            </button>
          </th>
          <th scope="col" className={`border-b border-mp-border-subtle ${cellPad} pe-4 font-medium`}>{t('programs.proof')}</th>
          <th scope="col" className={`border-b border-mp-border-subtle ${cellPad} pe-2 font-medium`}>{t('programs.intel')}</th>
        </tr>
      </thead>
      <tbody>
        {sortedPrograms.map((p, i) => {
          const isFlagship = scoreWeight(p.sovereigntyScore) === 'flagship';
          const inPortfolio = portfolioSet.has(cinematicIdToNumber(p.id));
          const activate = () => onSelect(p);
          const onKeyDown = (e: KeyboardEvent<HTMLTableRowElement>) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              activate();
            }
          };
          const handleToggle = (e: MouseEvent<HTMLButtonElement>) => {
            e.stopPropagation();
            onTogglePortfolio?.(p);
          };
          return (
            <motion.tr
              key={p.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: Math.min(i, 10) * 0.03 }}
              tabIndex={0}
              role="button"
              onClick={activate}
              onKeyDown={onKeyDown}
              className={`cursor-pointer transition-colors duration-fast hover:bg-mp-section focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-mp-btc ${
                isFlagship ? 'border-s-2 border-s-mp-btc' : 'border-s-2 border-s-transparent'
              }`}
            >
              {onTogglePortfolio && (
                <td className={`border-b border-mp-border-subtle ${cellPad} pe-2 ${isFlagship ? 'shadow-[inset_3px_0_0_0_var(--mp-accent-btc)]' : ''}`}>
                  <motion.button
                    type="button"
                    onClick={handleToggle}
                    aria-label={inPortfolio ? 'Remove from portfolio' : 'Add to portfolio'}
                    aria-pressed={inPortfolio}
                    whileTap={{
                      scale: 0.8,
                      transition: { type: 'spring', stiffness: 420, damping: 30, mass: 0.8 },
                    }}
                    transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.8 }}
                    className={`flex ${toggleSize} items-center justify-center rounded-full border transition-colors duration-fast ${
                      inPortfolio
                        ? 'border-mp-btc/40 bg-mp-btc-soft text-mp-btc-text'
                        : 'border-mp-border bg-mp-section text-mp-ink-tertiary hover:border-mp-btc/30 hover:text-mp-btc-text'
                    }`}
                  >
                    <Check size={13} strokeWidth={inPortfolio ? 2.5 : 2} />
                  </motion.button>
                </td>
              )}
              <td className={`border-b border-mp-border-subtle ${cellPad} pe-4`}>
                <div className="flex items-center gap-2.5">
                  <CountryFlag
                    name={p.country}
                    emoji={p.flag ?? p.countryCode}
                    size={compact ? 'sm' : 'md'}
                  />
                  <span className="min-w-0">
                    <span className={`block font-display text-mp-ink ${compact ? 'text-xs' : 'text-sm'}`}>{p.country}</span>
                    {p.watchChanged && (
                      <span className="block font-mono text-[9px] uppercase tracking-wide text-mp-wax">{t('bell.cardLine')}</span>
                    )}
                    <GazetteTableLine program={p} />
                    {p.routeStatus && p.routeStatus !== 'open' && (
                      <span
                        className={`block font-mono text-[9px] uppercase tracking-wide ${
                          p.routeStatus === 'closed' ? 'text-mp-wax' : p.routeStatus === 'changed' ? 'text-mp-copper' : 'text-mp-ink-muted'
                        }`}
                      >
                        {p.routeStatus === 'closed'
                          ? 'closed'
                          : p.routeStatus === 'changed'
                            ? 'changed'
                            : 'status unconfirmed'}
                      </span>
                    )}
                  </span>
                  <ProgramTrustChip country={p.country} />
                  {p.highlightBtcFriendly && (
                    <span className="inline-flex items-center rounded-chip border border-mp-btc/50 bg-mp-btc-soft px-1 py-px font-mono text-[8px] uppercase tracking-wide text-mp-btc-text" title={t('programs.presetBitcoinFriendly')}>₿</span>
                  )}
                  {p.policyMentionsBtc && (
                    <span className="inline-flex items-center rounded-chip border border-mp-copper/30 px-1 py-px font-mono text-[8px] uppercase tracking-wide text-mp-copper" title={t('programs.presetBitcoinPolicy')}>₿</span>
                  )}
                </div>
              </td>
              <td
                className={`border-b border-mp-border-subtle ${cellPad} pe-4 font-chrome text-xs text-mp-ink-secondary`}
                title={t(tierTooltipKey(p.tier))}
              >
                {p.tier}
              </td>
              <td className={`whitespace-nowrap border-b border-mp-border-subtle ${cellPad} pe-4 text-end`}>
                <BtcDualPrice usd={p.minInvestment} size="xs" layout="stack" className="items-end" />
              </td>
              <td className={`border-b border-mp-border-subtle ${cellPad} pe-4 text-end`}>
                <DecisionClocks program={p} variant="cell" />
              </td>
              <td className={`border-b border-mp-border-subtle ${cellPad} pe-4 text-end`}>
                <SovereigntyScoreTooltip program={p} score={p.sovereigntyScore} isFlagship={isFlagship} />
              </td>
              <td className={`border-b border-mp-border-subtle ${cellPad} pe-4 text-end`}>
                <FactsBadge program={p} expandable />
              </td>
              <td className={`border-b border-mp-border-subtle ${cellPad} pe-4`}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <ProofBadge status={p.proofStatus} compact programName={p.country} />
                  <FreshnessBadge
                    lastChecked={p.lastChecked}
                    proofStampedAt={p.proofStampedAt}
                    compact
                    labels={freshnessLabels}
                  />
                  <SourcesProbedNote iso={p.lastProbed} />
                </div>
              </td>
              <td className={`border-b border-mp-border-subtle ${cellPad} pe-2`}>
                <IntelStatusBadge programName={p.country} compact />
              </td>
            </motion.tr>
          );
        })}
      </tbody>
    </table>
  );
}