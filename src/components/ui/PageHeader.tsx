import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  description,
  actions,
  level = 'h1',
}: {
  eyebrow?: ReactNode
  title: string
  subtitle?: string
  description?: string
  actions?: ReactNode
  /** Heading level: 'h1' on standalone routes, 'h2' when embedded in another page. */
  level?: 'h1' | 'h2'
}) {
  const body = description ?? subtitle
  const reduceMotion = useReducedMotion()

  const headerProps = reduceMotion
    ? {
        className:
          'page-header-accent flex w-full min-w-0 flex-col gap-6 border-b border-mp-border-subtle/60 pb-8 mb-8 sm:flex-row sm:items-end sm:justify-between',
      }
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
        className:
          'page-header-accent flex w-full min-w-0 flex-col gap-6 border-b border-mp-border-subtle/60 pb-8 mb-8 sm:flex-row sm:items-end sm:justify-between',
      }

  const Header = reduceMotion ? 'header' : motion.header
  const HeadingTag = level === 'h1' ? 'h1' : 'h2'

  return (
    <Header {...headerProps}>
      <div className="min-w-0 flex-1">
        {eyebrow && <span className="club-eyebrow block mb-3">{eyebrow}</span>}
        <HeadingTag className="display-heading text-h2 sm:text-h1">{title}</HeadingTag>
        {body && (
          <p className="mt-3.5 max-w-xl font-body text-body text-mp-ink-secondary leading-[1.65]">{body}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-3">{actions}</div>}
    </Header>
  )
}