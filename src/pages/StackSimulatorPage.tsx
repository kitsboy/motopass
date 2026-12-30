import { useCallback, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Trash2, Copy } from 'lucide-react'
import { usePrograms } from '../hooks/usePrograms'
import { loadStacks, saveStack, deleteStack, type SavedStack } from '../lib/portfolioStorage'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { CardSkeleton } from '../components/LoadingSkeleton'
import { ProgramsLoadError } from '../components/ui/ProgramsLoadError'
import { parseMonthsToDays } from '../lib/programAdapter'
import { PageHeader } from '../components/ui/PageHeader'
import { AnimatedBadge } from '../components/beui/AnimatedBadge'
import { useI18n } from '../i18n/I18nContext'
import { formatT } from '../i18n/format'
import { BtcDualPrice } from '../components/BtcDualPrice'
import { parseIdList, serializeIdList } from '../lib/urlState'
import { PageAnchorNav } from '../components/nav/PageAnchorNav'
import { SimulatorPresets } from '../components/simulator/SimulatorPresets'
import { Card } from '../components/ui/Card'
import { CountryTitle } from '../components/ui/CountryTitle'
import { formatStackSummary } from '../lib/simulatorSummary'
import { useToast } from '../components/ui/Toast'
import { InfoTip } from '../components/ui/InfoTip'
import { trackUmami } from '../lib/umami'

export function StackSimulatorPage() {
  const { t } = useI18n()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const { programs, loading, error } = usePrograms()
  const selected = useMemo(() => parseIdList(searchParams.get('programs'), 50), [searchParams])
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 150)
  const [stackName, setStackName] = useState('')
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saved, setSaved] = useState<SavedStack[]>(loadStacks())

  const setSelectedSynced = useCallback((next: number[]) => {
    setSearchParams((p) => {
      if (next.length) p.set('programs', serializeIdList(next))
      else p.delete('programs')
      return p
    }, { replace: true })
  }, [setSearchParams])

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    if (!q) return programs
    return programs.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.region.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    )
  }, [programs, debouncedSearch])

  const stack = programs.filter(p => selected.includes(p.id))
  // Only figures that are actually on file enter the total; the count says how
  // much of the stack that covers.
  const costKnown = stack.filter(p => p.finance.typical_investment_usd != null)
  const totalCost = costKnown.reduce((s, p) => s + (p.finance.typical_investment_usd ?? 0), 0)
  // A missing processing time is not "fast" — it is excluded from the timeline.
  const timed = stack.filter(p => p.finance.processing_time_months)
  const months = timed.length
    ? Math.max(...timed.map(p => Math.ceil(parseMonthsToDays(p.finance.processing_time_months) / 30)))
    : null

  const synergyCounts = (() => {
    const c = { high: 0, medium: 0, low: 0 }
    for (const p of stack) {
      const s = (p.stacking_synergy ?? 'low').toLowerCase()
      if (s.includes('high')) c.high++
      else if (s.includes('medium')) c.medium++
      else c.low++
    }
    return c
  })()

  const toggle = (id: number) =>
    setSelectedSynced(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id])

  const restoreStack = (s: SavedStack) => {
    setSelectedSynced(s.programIds)
    setStackName(s.name)
  }

  const removeStack = (id: string) => {
    if (!window.confirm(t('simulator.deleteStack') + '?')) return
    deleteStack(id)
    setSaved(loadStacks())
  }

  const simulatorAnchors = useMemo(
    () => [
      { id: 'plan-step-pick', label: t('plan.tabPicker') },
      { id: 'plan-step-metrics', label: t('plan.tabMetrics') },
      { id: 'plan-step-saved', label: t('plan.tabSaved') },
    ],
    [t],
  )

  const handleCopySummary = async () => {
    if (!stack.length) return
    try {
      await navigator.clipboard.writeText(formatStackSummary(stack))
      toast(t('plan.shareToast'), 'success')
    } catch {
      toast(t('simulator.summaryCopied'), 'error')
    }
    trackUmami('plan_shared', { programs: stack.length })
  }

  const save = () => {
    const name = stackName.trim()
    if (!name || selected.length === 0) return
    if (saved.some(s => s.name.toLowerCase() === name.toLowerCase())) {
      setSaveError(t('plan.duplicateName'))
      return
    }
    setSaveError(null)
    saveStack({ id: `stack-${Date.now()}`, name, programIds: selected, createdAt: new Date().toISOString() })
    setSaved(loadStacks())
    setStackName('')
    toast(t('plan.saved'), 'success')
    trackUmami('plan_saved', { programs: selected.length })
  }

  return (
    <div className="page-container mx-auto w-full max-w-7xl min-w-0 px-4 sm:px-6 py-8 sm:py-12">
      <PageHeader eyebrow={t('plan.eyebrow')} title={t('plan.title')} subtitle={t('plan.subtitle')} />

      <details className="mb-6 max-w-3xl">
        <summary className="cursor-pointer select-none text-xs font-medium text-ink-secondary">
          Information only
        </summary>
        <p className="mt-2 text-xs leading-relaxed text-mp-ink-tertiary">
          Not financial, legal or immigration advice. Programs change: every figure is dated and sourced where
          shown, and honestly listed as &apos;not on file&apos; when we have no official source. Confirm current rules
          with the government or a licensed professional before acting.
        </p>
      </details>

      <PageAnchorNav items={simulatorAnchors} />

      <p className="mb-5 font-mono text-xs text-mp-ink-tertiary">{t('plan.steps')}</p>

      {error && <ProgramsLoadError message={error} />}
      {loading && !error && <CardSkeleton />}
      {!loading && !error && (
        <div className="grid lg:grid-cols-2 gap-6">
          {selected.length === 0 && (
            <Card variant="default" className="lg:col-span-2 border-dashed border-mp !p-6 mb-2">
              <h3 className="font-display font-semibold text-ink mb-1">{t('plan.emptyTitle')}</h3>
              <p className="text-sm text-ink-secondary">{t('plan.emptyBody')}</p>
              <Link
                to="/programs"
                className="mt-4 inline-flex min-h-[44px] items-center text-sm font-medium text-accent hover:underline"
              >
                {t('plan.openPrograms')} →
              </Link>
            </Card>
          )}
          <Card id="plan-step-pick" variant="elevated" className="max-h-[60vh] flex flex-col scroll-mt-header !p-6">
            <h3 className="font-display font-semibold text-ink mb-3">{t('simulator.selectPrograms')}</h3>
            <SimulatorPresets onSelect={setSelectedSynced} activeIds={selected} />
            <div className="relative mb-3">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t('simulator.filterPrograms')}
                aria-label={t('simulator.filterPrograms')}
                className="input-field pl-9"
              />
            </div>
            <div className="space-y-1 overflow-y-auto flex-1 -mx-1 px-1">
              {filtered.length === 0 && (
                <p className="text-sm text-ink-muted text-center py-8">{t('simulator.noSearchMatch')}</p>
              )}
              {filtered.map(p => (
                <label key={p.id} htmlFor={`sim-p-${p.id}`} className="flex items-center gap-3 p-3 rounded-mp-md hover:bg-section cursor-pointer border border-transparent hover:border-mp transition-colors">
                  <input id={`sim-p-${p.id}`} type="checkbox" checked={selected.includes(p.id)} onChange={() => toggle(p.id)} className="accent-btc-orange w-4 h-4" />
                  <span className="text-ink font-medium">
                    <CountryTitle name={p.name} emoji={p.flag} size="sm" />
                  </span>
                  <span className="text-xs text-ink-muted ml-auto capitalize">{p.stacking_synergy}</span>
                </label>
              ))}
            </div>
          </Card>

          <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <Card id="plan-step-metrics" variant="elevated" className="border-l-4 border-l-btc-orange scroll-mt-header !p-6">
              <h3 className="font-display font-semibold text-ink mb-4">{t('simulator.metrics')}</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <InfoTip tip={t('simulator.tip.programs')}>
                  <div>
                    <span className="text-ink-muted text-xs">{t('simulator.stat.programs')}</span>
                    <div className="text-2xl font-display font-semibold text-gradient-orange">{stack.length}</div>
                  </div>
                </InfoTip>
                <InfoTip tip={t('simulator.tip.cost')}>
                  <div>
                    <span className="text-ink-muted text-xs">{t('simulator.stat.cost')}</span>
                    <div className="mt-1 tabular-nums">
                      {costKnown.length ? (
                        <BtcDualPrice usd={totalCost} size="md" layout="stack" />
                      ) : (
                        <span className="text-2xl font-display font-semibold text-ink-muted">—</span>
                      )}
                      {costKnown.length > 0 && costKnown.length < stack.length && (
                        <div className="text-[11px] text-mp-ink-tertiary mt-1">
                          No costs on file for these yet.
                        </div>
                      )}
                    </div>
                  </div>
                </InfoTip>
                <InfoTip tip={t('simulator.tip.timeline')}>
                  <div>
                    <span className="text-ink-muted text-xs">{t('simulator.stat.timeline')}</span>
                  <div className="text-2xl font-display font-semibold text-ink">
                    {months === null ? '—' : `${months}mo`}
                    {months !== null && timed.length < stack.length ? <span className="text-xs text-ink-muted"> ({timed.length}/{stack.length} on file)</span> : null}
                  </div>
                  </div>
                </InfoTip>
              </div>
              {stack.length > 0 && (
                <p className="mt-4 text-xs text-ink-muted">
                  {formatT(t, 'simulator.synergySummary', synergyCounts)}
                </p>
              )}
              {stack.length > 0 && (
                <InfoTip tip={t('simulator.modeled')} className="block mt-2">
                  <p className="text-xs text-ink-muted underline decoration-dotted underline-offset-2">
                    {t('simulator.modeledShort')} ↗
                  </p>
                </InfoTip>
              )}
              <div className="flex flex-wrap gap-2 mt-5">
                {stack.map(p => <AnimatedBadge key={p.id} status="info">{p.name}</AnimatedBadge>)}
              </div>
              {stack.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                >
                  <Copy size={14} aria-hidden="true" />
                  {t('plan.share')}
                </button>
              )}
              {selected.length >= 2 && selected.length <= 4 && (
                <Link
                  to={`/compare?ids=${serializeIdList(selected)}`}
                  onClick={() => trackUmami('plan_compare_started', { programs: selected.length })}
                  className="mt-4 inline-flex min-h-[44px] items-center text-sm font-medium text-accent hover:underline"
                >
                  {t('simulator.openCompare')} →
                </Link>
              )}
            </Card>
            <Card variant="default" className="flex flex-col sm:flex-row gap-2 !p-6">
              <input
                value={stackName}
                onChange={e => { setStackName(e.target.value); setSaveError(null) }}
                placeholder={t('simulator.stackName')}
                aria-invalid={saveError ? true : undefined}
                className={`input-field flex-1 ${saveError ? 'input-field-error' : ''}`}
              />
              <button type="button" onClick={save} disabled={!stackName || selected.length === 0} className="btn-primary shrink-0">{t('plan.save')}</button>
            </Card>
            {saveError && <p className="text-sm text-status-red field-error-shake" role="alert">{saveError}</p>}
            {saved.length > 0 && (
              <Card id="plan-step-saved" variant="default" className="scroll-mt-header !p-4 bg-card-muted/40">
                <h4 className="text-sm font-semibold text-ink mb-3">{t('plan.tabSaved')}</h4>
                {saved.map(s => (
                  <div key={s.id} className="flex items-center justify-between gap-2 text-xs text-ink-secondary py-2 border-b border-mp/60 last:border-0">
                    <button type="button" onClick={() => restoreStack(s)} className="text-left hover:text-accent flex-1">
                      {s.name} — {s.programIds.length} {t('simulator.savedCount')}
                    </button>
                    <button type="button" onClick={() => removeStack(s.id)} className="inline-flex min-h-[44px] items-center p-1 text-ink-muted hover:text-status-red" aria-label={t('simulator.deleteStack')}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}