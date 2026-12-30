import { ChevronRight } from 'lucide-react'
import { ProgramTrustChip } from './ProgramTrustChip'
import { BtcDualPrice } from '../BtcDualPrice'
import { CountryFlag } from '../ui/CountryTitle'
import type { Program } from './types'

interface ProgramMobileRowProps {
  program: Program
  onSelect: (program: Program) => void
}

/**
 * Compact mobile row — the 21-program catalogue made scannable on a phone. One
 * row per jurisdiction, ≥56px tall (well above the 44px floor), a single trust
 * chip, and the minimum figure. The full-size ProgramCard is reserved for the
 * card view; on mobile the default explorer is these rows so 21 programs fit a
 * short page, not a 17,000px scroll (Nova: "cut the 30,000px mobile scroll").
 */
export function ProgramMobileRow({ program, onSelect }: ProgramMobileRowProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(program)}
      className="group flex min-h-[64px] w-full items-center gap-3 rounded-lg border border-mp-border-subtle bg-mp-card px-4 text-left transition-colors hover:border-mp-border-strong hover:bg-mp-section/50 focus-visible:outline-2 outline-offset-2 outline-mp-btc"
    >
      <CountryFlag name={program.country} emoji={program.flag ?? program.countryCode} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display font-medium text-mp-ink">{program.country}</span>
        <span className="block truncate text-xs text-mp-ink-tertiary">{program.region} · {program.tier}</span>
      </span>
      <span className="hidden sm:block font-mono text-xs text-mp-ink-secondary tabular-nums">
        <BtcDualPrice usd={program.minInvestment} size="xs" layout="inline" />
      </span>
      <ProgramTrustChip country={program.country} />
      <ChevronRight size={16} className="shrink-0 text-mp-ink-tertiary group-hover:text-mp-ink" aria-hidden="true" />
    </button>
  )
}
