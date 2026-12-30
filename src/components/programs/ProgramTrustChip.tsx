import { CheckCircle2, Circle } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext'
import { figuresTracedFor } from '../../lib/claims'

/**
 * One small trust chip per program row — the honest "sourced / not traced"
 * signal that replaces the wall of badges. Green + ✓ when at least one figure
 * on the record is traced to a cited page; neutral ○ when none are. Never an
 * orange scare: "not traced" is a neutral second state, not a warning.
 */
export function ProgramTrustChip({ country }: { country?: string }) {
  const { t } = useI18n()
  const row = figuresTracedFor(country)
  const sourced = !!row && row.traced > 0
  if (sourced) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full border border-mp-proof/35 bg-mp-proof-soft px-2 py-0.5 font-mono text-[10px] font-medium text-mp-proof"
        title={`${row!.traced} of ${row!.shown} figures cite a source`}
      >
        <CheckCircle2 size={11} aria-hidden="true" />
        {t('programs.trustChipSourced')}
      </span>
    )
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-mp-border bg-mp-section px-2 py-0.5 font-mono text-[10px] text-mp-ink-secondary"
      title={t('programs.legendBody')}
    >
      <Circle size={11} aria-hidden="true" />
      {t('programs.trustChipNotTraced')}
    </span>
  )
}
