// SECTION: RollingCount — NumberFlow count that rolls in place.
// TAG: motion, numberflow, count, trust
// DESCRIPTION: Wraps NumberFlow from the motion token set so any count (program
//   results, verification results) rolls digits with the shared ease-out-expo
//   curve instead of swapping text. Respects prefers-reduced-motion (lands
//   instantly at the end state — NumberFlow.enable). Renders a plain <span>
//   with tabular-nums so digits don't jitter the layout mid-roll.
import NumberFlow from '@number-flow/react'
import { numberFlowTiming } from '../../lib/motion'

interface RollingCountProps {
  value: number
  /** Optional locale-controlled integer formatting (no separators by default). */
  locales?: string
  className?: string
}

export function RollingCount({ value, locales, className }: RollingCountProps) {
  return (
    <NumberFlow
      value={value}
      locales={locales}
      format={{ useGrouping: false, maximumFractionDigits: 0 }}
      transformTiming={numberFlowTiming.transform}
      opacityTiming={numberFlowTiming.opacity}
      className={className ?? 'tabular-nums'}
    />
  )
}

/**
 * Render a localized template with a rolling numeric part. Keeps copy verbatim:
 * splits the translated template (e.g. "{count} programs match your filters")
 * on the literal {count} placeholder and puts RollingCount in its place, so the
 * number rolls in place regardless of where each language puts the count.
 */
export function RollingCountSentence({
  template,
  value,
  locales,
  countClassName = 'tabular-nums font-mono',
}: {
  template: string
  value: number
  locales?: string
  countClassName?: string
}) {
  const before = template.split('{count}')[0]
  const after = template.slice(before.length + '{count}'.length)
  return (
    <>
      {before}
      <RollingCount value={value} locales={locales} className={countClassName} />
      {after}
    </>
  )
}
