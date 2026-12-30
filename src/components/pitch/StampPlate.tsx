import { useId } from 'react'

/** One circular entry-stamp: concentric rings + ring text + center glyph. */
function Stamp({
  text,
  year,
  rotate,
  accent = 'ink',
  ringId
}: {
  text: string
  year: string
  rotate: number
  accent?: 'ink' | 'green'
  ringId: string
}) {
  const ringColor = accent === 'green' ? 'var(--mp-proof-green)' : 'currentColor'
  return (
    <g transform={`rotate(${rotate})`} className="text-mp-ink-secondary dark:text-mp-ink-tertiary">
      <circle r="56" fill="none" stroke={ringColor} strokeWidth="1.4" opacity="0.85" />
      <circle r="50" fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.45" />
      <circle r="44" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.28" />
      <text
        fontSize="8.5"
        fontWeight={600}
        letterSpacing="2.4"
        className="fill-current"
        style={{ fontFamily: 'var(--mp-font-mono)' }}
      >
        <textPath href={`#${ringId}`} startOffset="4">
          {text}
        </textPath>
      </text>
      <text
        x="0"
        y="7"
        textAnchor="middle"
        fontSize="11"
        fontWeight={600}
        letterSpacing="1.6"
        className="fill-current"
        style={{ fontFamily: 'var(--mp-font-mono)' }}
      >
        {year}
      </text>
      {accent === 'green' && (
        <circle r="2.6" fill="var(--mp-proof-green)" className="stamp-live-dot" cx="0" cy="-42" />
      )}
    </g>
  )
}

/**
 * StampPlate — the "sovereign travel journal" hero signature.
 *
 * A passport-cover-like plate (the brand word + a fine ring engraving) spent on
 * the diagonal, with three overlapping circular entry-stamps (concentric rings,
 * country abbreviations, one live green dot). It is a decorative product
 * signature, not data: the country names are catalogue members used as stamp
 * art, and carry no figures. A slow Ken Burns drift (60s) + a 3s live-dot blink
 * give it life without a cliché animated globe; both are gated on
 * prefers-reduced-motion.
 */
export function StampPlate({ className = '' }: { className?: string }) {
  const prefix = useId().replace(/[:]/g, '')
  const ringId = `${prefix}-ring`

  return (
    <div
      className={`stamp-plate ${className}`}
      role="img"
      aria-label="Passport entry stamps for residence and citizenship programs"
    >
      <svg viewBox="0 0 420 300" className="block h-auto w-full" aria-hidden>
        <defs>
          <radialGradient id={`${prefix}-shade`} cx="0.5" cy="0.38" r="0.85">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.06" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.02" />
          </radialGradient>
          {/* shared circular path used by every stamp's ring text */}
          <path id={ringId} d="M 0,-52 A 52,52 0 1 1 -0.01,-52" fill="none" />
        </defs>

        {/* passport plate — tilted card */}
        <g transform="rotate(-5 210 150)">
          <rect
            x="14"
            y="22"
            width="392"
            height="238"
            rx="22"
            className="fill-mp-card stroke-mp-border-strong"
            strokeWidth="1.2"
            opacity="0.96"
          />
          <use href={`#${prefix}-shade`} x="14" y="22" width="392" height="238" rx="22" />
          <circle cx="210" cy="141" r="76" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.12" className="text-mp-ink-tertiary" />
          <circle cx="210" cy="141" r="52" fill="none" stroke="currentColor" strokeWidth="0.35" opacity="0.1" className="text-mp-ink-tertiary" />
          <text
            x="210"
            y="52"
            textAnchor="middle"
            fontSize="13"
            letterSpacing="4.5"
            fontWeight={600}
            className="fill-mp-btc-text"
            style={{ fontFamily: 'var(--mp-font-display)' }}
          >
            MOTOPASS
          </text>
          <text
            x="210"
            y="68"
            textAnchor="middle"
            fontSize="7.5"
            letterSpacing="2.2"
            className="fill-mp-ink-tertiary"
            style={{ fontFamily: 'var(--mp-font-mono)' }}
          >
            SOVEREIGN MOBILITY · SOURCES ON FILE
          </text>
          <circle cx="210" cy="141" r="3.4" fill="var(--mp-proof-green)" className="stamp-live-dot" />
        </g>

        <g transform="translate(150 196)">
          <Stamp text="EL SALVADOR · 2026 ·" year="SV" rotate={-14} ringId={ringId} />
        </g>
        <g transform="translate(252 178)" className="mix-blend-multiply dark:mix-blend-normal">
          <Stamp text="MONTENEGRO · 2026 ·" year="ME" rotate={8} ringId={ringId} />
        </g>
        <g transform="translate(96 118)" className="mix-blend-multiply dark:mix-blend-normal">
          <Stamp text="PARAGUAY · 2026 ·" year="PY" rotate={5} accent="green" ringId={ringId} />
        </g>
      </svg>
    </div>
  )
}
