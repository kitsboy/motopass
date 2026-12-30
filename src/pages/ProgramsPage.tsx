import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Upload, Plus, Table, LayoutGrid, Link2, Rows3, Zap, ChevronDown, SlidersHorizontal } from 'lucide-react'
import { usePrograms } from '../hooks/usePrograms'
import { usePortfolio } from '../hooks/usePortfolio'
import { useWatchlist } from '../hooks/useWatchlist'
import { filterPrograms, DEFAULT_FILTERS, type ProgramFilters } from '../lib/programFilter'
import {
  loadSavedFilters,
  saveSavedFilters,
  exportProgramsJson,
  importProgramsJson,
  loadProgramsView,
  saveProgramsView,
  loadProgramsTableDensity,
  saveProgramsTableDensity,
  type ProgramsTableDensity,
  type ImportErrorCode,
} from '../lib/portfolioStorage'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { toCinematicPrograms, cinematicIdToNumber } from '../lib/programAdapter'
import { PageHeader } from '../components/ui/PageHeader'
import { GoalFinder } from '../components/programs/GoalFinder'
import { Chip } from '../components/ui/Chip'
import { ClassyModal } from '../components/ui/ClassyModal'
import { ProgramCard } from '../components/programs/ProgramCard'
import { ProgramsTable } from '../components/programs/ProgramsTable'
import { ProgramMobileRow } from '../components/programs/ProgramMobileRow'
import { ProgramModal } from '../components/programs/ProgramModal'
import { IntelWatchStrip } from '../components/intel/IntelWatchStrip'
import { RowSkeleton } from '../components/LoadingSkeleton'
import { ProgramsLoadError } from '../components/ui/ProgramsLoadError'
import { RollingCountSentence } from '../components/ui/RollingCount'
import type { Program as CinematicProgram, ProgramModalTab } from '../components/programs/types'
import type { Program } from '../types/program'
import { useI18n } from '../i18n/I18nContext'
import { formatT } from '../i18n/format'
import { useDisplayCurrency } from '../context/DisplayCurrencyContext'
import { SeoHead } from '../components/SeoHead'
import { absoluteUrl } from '../lib/seo'
import { trackUmami } from '../lib/umami'
import { countActiveFilters, filtersFromSearchParams, filtersToSearchParams, isDefaultFilters } from '../lib/urlState'
import {
  type FilterPresetId,
  isFilterPresetActive,
  toggleFilterPreset,
  activeFilterPresetsFromFilters,
  saveSessionFilterPresets,
  loadSessionFilterPresets,
  applyFilterPresets,
  applyLightningPreset,
} from '../lib/programFilterPresets'

const FILTER_PRESETS: { id: FilterPresetId; labelKey: 'programs.presetUnder100k' | 'programs.presetLightning' | 'programs.presetBitcoinFriendly' | 'programs.presetBitcoinPolicy' }[] = [
  { id: 'under100k', labelKey: 'programs.presetUnder100k' },
  { id: 'lightning', labelKey: 'programs.presetLightning' },
  { id: 'bitcoinFriendly', labelKey: 'programs.presetBitcoinFriendly' },
  { id: 'bitcoinPolicy', labelKey: 'programs.presetBitcoinPolicy' },
]

export function ProgramsPage() {
  const { t, lang } = useI18n()
  const { priceFor } = useDisplayCurrency()
  const [searchParams, setSearchParams] = useSearchParams()
  const { programs: basePrograms, loading, error } = usePrograms()
  const { portfolio, toggle: togglePortfolio } = usePortfolio()
  const { watchlist, toggle: toggleWatchlist } = useWatchlist()
  const [addedPrograms, setAddedPrograms] = useState<Program[]>([])
  const programs = useMemo(() => [...basePrograms, ...addedPrograms], [basePrograms, addedPrograms])
  const filters = useMemo(() => filtersFromSearchParams(searchParams), [searchParams])
  const view = (searchParams.get('view') === 'card' ? 'card' : 'table') as 'table' | 'card'
  const [active, setActive] = useState<CinematicProgram | null>(null)
  const [modalTab, setModalTab] = useState<ProgramModalTab>('Overview')
  const [toolsOpen, setToolsOpen] = useState(false)
  const toolsRef = useRef<HTMLDivElement | null>(null)
  const openProgram = useCallback((program: CinematicProgram) => {
    setModalTab('Overview')
    setActive(program)
    trackUmami('program_open', { program: program.country ?? program.id, tier: program.tier })
  }, [])
  const openEvidence = useCallback((program: CinematicProgram) => {
    setModalTab('Evidence')
    setActive(program)
  }, [])
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [importErrorCode, setImportErrorCode] = useState<ImportErrorCode | null>(null)
  const [shareCopied, setShareCopied] = useState(false)
  const [importDragOver, setImportDragOver] = useState(false)
  const [tableDensity, setTableDensity] = useState<ProgramsTableDensity>(() => loadProgramsTableDensity())
  const advancedId = 'programs-advanced-filters'
  const activeFilterCount = countActiveFilters(filters)

  useEffect(() => { saveSavedFilters(filters) }, [filters])
  useEffect(() => { saveProgramsView(view) }, [view])
  useEffect(() => { saveProgramsTableDensity(tableDensity) }, [tableDensity])
  useEffect(() => {
    saveSessionFilterPresets(activeFilterPresetsFromFilters(filters))
  }, [filters])

  // Close the Tools overflow menu on outside click or Escape.
  useEffect(() => {
    if (!toolsOpen) return
    const onPointer = (e: PointerEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) setToolsOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToolsOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [toolsOpen])

  useEffect(() => {
    const programId = searchParams.get('program')
    if (!programId || loading || !programs.length) return
    const id = Number(programId)
    if (!Number.isFinite(id)) return
    const raw = programs.find(p => p.id === id)
    if (!raw) return
    const cinematicProgram = toCinematicPrograms([raw])[0]
    if (cinematicProgram)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- deep-link: the URL ?program= IS the render input for the modal, not a cascading side effect
      setActive(cinematicProgram)
  }, [searchParams, programs, loading])

  useEffect(() => {
    if (searchParams.toString()) return
    const saved = loadSavedFilters<ProgramFilters>()
    const savedView = loadProgramsView()
    const sessionPresets = loadSessionFilterPresets()
    const baseFilters = { ...DEFAULT_FILTERS, ...saved }
    const hydratedFilters = sessionPresets.length ? applyFilterPresets(baseFilters, sessionPresets) : baseFilters
    if (saved || savedView || sessionPresets.length) {
      setSearchParams(filtersToSearchParams(hydratedFilters, savedView ?? 'table'), { replace: true })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- hydrate once

  const patchFilters = useCallback((patch: Partial<ProgramFilters>) => {
    const next = { ...filters, ...patch }
    setSearchParams(filtersToSearchParams(next, view), { replace: true })
  }, [filters, view, setSearchParams])

  const setViewMode = useCallback((v: 'table' | 'card') => {
    setSearchParams(filtersToSearchParams(filters, v), { replace: true })
    setToolsOpen(false)
  }, [filters, setSearchParams])

  const clearFilters = useCallback(() => {
    setSearchParams({}, { replace: true })
  }, [setSearchParams])

  const debouncedSearch = useDebouncedValue(filters.search, 150)
  // Nova §9: fire program_search_started once per session when the user actually
  // begins typing a search — the funnel top for the explorer.
  const searchTrackedRef = useRef(false)
  useEffect(() => {
    if (filters.search.trim() && !searchTrackedRef.current) {
      searchTrackedRef.current = true
      trackUmami('program_search_started')
    }
  }, [filters.search])
  const filtered = useMemo(
    () => filterPrograms(programs, { ...filters, search: debouncedSearch }),
    [programs, filters, debouncedSearch],
  )
  const cinematic = useMemo(() => toCinematicPrograms(filtered), [filtered])
  const regions = ['All', ...Array.from(new Set(programs.map((p) => p.region)))]
  const categories = ['All', ...Array.from(new Set(programs.map((p) => p.category)))]

  const btcTierCounts = useMemo(() => {
    const base = filterPrograms(programs, { ...filters, bitcoinTier: 'all' })
    return {
      friendly: base.filter((program) => program.highlight_btc_friendly === true).length,
      policy: base.filter((program) => program.policy_mentions_btc === true).length,
    }
  }, [programs, filters])

  const regionFilter = filters.region === 'All' ? 'All' : filters.region
  const regionCounts = useMemo(() => {
    const base = filterPrograms(programs, { ...filters, region: 'All' })
    const counts: Record<string, number> = { All: base.length }
    for (const p of base) counts[p.region] = (counts[p.region] ?? 0) + 1
    return counts
  }, [programs, filters])

  const handleExportFiltered = () => {
    const blob = new Blob([
      exportProgramsJson(filtered, {
        filter_snapshot: filters,
        program_ids: filtered.map((p) => p.id),
        count: filtered.length,
      }),
    ], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'motopass-programs-filtered.json'
    a.click()
    URL.revokeObjectURL(url)
    setToolsOpen(false)
  }

  const handleCopyShareUrl = async () => {
    const params = filtersToSearchParams(filters, view)
    const url = `${window.location.origin}/programs?${params.toString()}`
    try {
      await navigator.clipboard.writeText(url)
      setShareCopied(true)
      window.setTimeout(() => setShareCopied(false), 2000)
    } catch {
      setShareCopied(false)
    }
    setToolsOpen(false)
  }

  const processImportText = async (raw: string) => {
    if (!window.confirm(t('programs.importConfirm'))) return
    const result = importProgramsJson(raw)
    if (result.errorCode) {
      setImportErrorCode(result.errorCode)
      return
    }
    setImportErrorCode(null)
    setAddedPrograms(result.programs)
  }

  const handleImport = () => {
    setToolsOpen(false)
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,application/json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      await processImportText(await file.text())
    }
    input.click()
  }

  const handleImportDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setImportDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (!file || !file.name.endsWith('.json')) {
      setImportErrorCode('INVALID_JSON')
      return
    }
    await processImportText(await file.text())
  }

  const submitNewProgram = () => {
    const name = newName.trim()
    if (!name) return
    setAddedPrograms((p) => [
      ...p,
      {
        id: Date.now(),
        name,
        category: 'rbi_cbi',
        region: 'TBD',
        status: 'Researching',
        bitcoin_integration: 'User added',
        details: 'Added via explorer',
        last_checked: new Date().toISOString().slice(0, 10),
        finance: {
          min_investment_usd: null,
          typical_investment_usd: null,
          gov_fees_usd: null,
          processing_time_months: null,
          tax_benefits: '',
          crypto_friendly_score: null,
          bitcoin_specific: '',
        },
        sovereignty_score: 5,
        stacking_synergy: 'low',
        risk_level: 'medium',
        lightning_ready: false,
      },
    ])
    setNewName('')
    setAddOpen(false)
  }

  const handleTogglePortfolio = (program: CinematicProgram) => {
    togglePortfolio(cinematicIdToNumber(program.id))
  }

  const handleAddToStack = (program: CinematicProgram) => {
    handleTogglePortfolio(program)
    setActive(null)
    trackUmami('program_add_to_plan', { program: program.country ?? program.id })
  }

  const isInPortfolio = (program: CinematicProgram) =>
    portfolio.includes(cinematicIdToNumber(program.id))

  const handleToggleWatch = (program: CinematicProgram) => {
    toggleWatchlist(cinematicIdToNumber(program.id))
  }

  const isWatchedProgram = (program: CinematicProgram) =>
    watchlist.includes(cinematicIdToNumber(program.id))

  const programsJsonLd = useMemo(() => {
    const items = programs.slice(0, 50)
    return {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Sovereign Passport & Residency Programs',
      numberOfItems: items.length,
      itemListElement: items.map((program, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: program.name,
        url: `${absoluteUrl('/programs')}#program-${program.id}`,
      })),
    }
  }, [programs])

  return (
    <div
      className="page-container"
      onDragOver={(e) => {
        e.preventDefault()
        setImportDragOver(true)
      }}
      onDragLeave={() => setImportDragOver(false)}
      onDrop={handleImportDrop}
    >
      <SeoHead jsonLd={programsJsonLd} jsonLdOnly />
      <div className="mx-auto w-full max-w-7xl min-w-0 px-4 sm:px-6 py-8 sm:py-12">
        <PageHeader
          eyebrow={
            <RollingCountSentence
              template={t('programs.eyebrow')}
              value={programs.length}
              locales={lang}
              countClassName="tabular-nums font-mono"
            />
          }
          title={t('programs.title')}
          description={t('programs.description')}
          actions={
            <div className="relative" ref={toolsRef}>
              <button
                type="button"
                onClick={() => setToolsOpen((o) => !o)}
                aria-expanded={toolsOpen}
                aria-haspopup="menu"
                className="inline-flex h-11 min-h-[44px] items-center gap-2 rounded-xl border border-mp-border bg-mp-card px-4 font-chrome text-sm text-mp-ink-secondary transition-colors hover:border-btc-orange/40 hover:text-mp-ink"
              >
                <SlidersHorizontal size={15} aria-hidden="true" />
                {t('programs.toolsMenu')}
                <ChevronDown size={13} aria-hidden="true" className={toolsOpen ? 'rotate-180' : ''} />
              </button>
              {toolsOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-30 mt-2 w-56 rounded-xl border border-mp-border bg-mp-card p-1.5 shadow-mp-3"
                >
                  <MenuRow icon={<Table size={14} aria-hidden="true" />} label={t('programs.toolsViewTable')} onClick={() => setViewMode('table')} active={view === 'table'} />
                  <MenuRow icon={<LayoutGrid size={14} aria-hidden="true" />} label={t('programs.toolsViewCards')} onClick={() => setViewMode('card')} active={view === 'card'} />
                  {view === 'table' && (
                    <MenuRow
                      icon={<Rows3 size={14} aria-hidden="true" />}
                      label={tableDensity === 'compact' ? t('programs.toolsDensity') : t('programs.toolsDensity')}
                      onClick={() => { setTableDensity((d) => (d === 'compact' ? 'comfortable' : 'compact')); setToolsOpen(false) }}
                      checked={tableDensity === 'compact'}
                    />
                  )}
                  <div className="my-1 h-px bg-mp-border-subtle" aria-hidden="true" />
                  <MenuRow icon={<Link2 size={14} aria-hidden="true" />} label={shareCopied ? t('programs.shareCopied') : t('programs.toolsShare')} onClick={handleCopyShareUrl} />
                  <MenuRow icon={<Download size={14} aria-hidden="true" />} label={t('programs.toolsExport')} onClick={handleExportFiltered} />
                  <MenuRow icon={<Upload size={14} aria-hidden="true" />} label={t('programs.toolsImport')} onClick={handleImport} />
                  <div className="my-1 h-px bg-mp-border-subtle" aria-hidden="true" />
                  <MenuRow icon={<Plus size={14} aria-hidden="true" />} label={t('programs.toolsAdd')} onClick={() => { setAddOpen(true); setToolsOpen(false) }} />
                </div>
              )}
            </div>
          }
        />

        {/* One compact trust note — replaces the "READING THE BADGES" wall and the old
            UnverifiedNote banner. Receipts, never deficiencies: sourced vs not traced. */}
        <details className="group mb-6 max-w-3xl rounded-xl border border-mp-border/70 bg-mp-section/40 px-4 py-2.5">
          <summary className="cursor-pointer list-none font-chrome text-sm text-mp-ink-secondary">
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full bg-mp-proof"
              />
              {t('programs.legendTitle')}
              <ChevronDown size={13} aria-hidden="true" className="transition-transform group-open:rotate-180" />
            </span>
          </summary>
          <p className="mt-2 text-xs leading-relaxed text-mp-ink-secondary">{t('programs.legendBody')}</p>
        </details>

        {!loading && !error && programs.length > 0 && (
          <GoalFinder
            programs={programs}
            onOpenProgram={(p) => {
              const cinematicProgram = toCinematicPrograms([p])[0]
              if (cinematicProgram) setActive(cinematicProgram)
            }}
          />
        )}

        {/* Explorer: the grid IS the page. Region rail is sticky on desktop (a slim left
            column); filter presets + result grid on the right. IntelWatchStrip (change feed)
            stays only as one collapsible strip at the bottom, never mid-page. */}
        <div className={`grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[200px_1fr] ${loading ? 'opacity-60 pointer-events-none' : ''}`}>
          <aside
            className="programs-filter-rail lg:sticky lg:top-24 lg:self-start"
            aria-label={t('programs.filterRegion')}
          >
            <span className="font-chrome text-[11px] uppercase tracking-wide text-mp-ink-tertiary lg:block lg:mb-3">
              {t('programs.filterRegion')}
            </span>
            <div className="programs-region-scroll mt-2 flex gap-2 overflow-x-auto pb-2 lg:mt-0 lg:flex-col lg:overflow-visible lg:pb-0">
              {regions.map((r) => (
                <Chip
                  key={r}
                  label={r === 'All' ? t('programs.all') : r}
                  active={regionFilter === r}
                  onClick={() => patchFilters({ region: r })}
                  count={regionCounts[r] ?? 0}
                />
              ))}
            </div>
          </aside>

          <div className="min-w-0">
            {/* Search + quick presets (Budget / Lightning / BTC-friendly / BTC policy). */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={filters.search}
                onChange={(e) => patchFilters({ search: e.target.value })}
                placeholder={t('programs.search')}
                aria-label={t('programs.search')}
                className="input-field flex-1 min-w-[12rem]"
              />
              <button
                type="button"
                onClick={() => patchFilters(applyLightningPreset(filters))}
                className={filters.lightningOnly ? 'chip-active text-xs inline-flex items-center gap-1 min-h-[44px]' : 'chip text-xs inline-flex items-center gap-1 hover:border-mp-btc/40 min-h-[44px]'}
                aria-pressed={filters.lightningOnly}
                title={t('programs.presetLightning')}
              >
                <Zap size={12} aria-hidden="true" />
                {t('programs.presetLightning')}
              </button>
            </div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {FILTER_PRESETS.map(({ id, labelKey }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isFilterPresetActive(id, filters)}
                  onClick={() => patchFilters(toggleFilterPreset(id, filters))}
                  className={(isFilterPresetActive(id, filters) ? 'chip-active text-xs' : 'chip text-xs') + ' min-h-[44px] inline-flex items-center'}
                >
                  {t(labelKey)}
                  {!loading && !error && id === 'bitcoinFriendly' && <span className="ms-1 font-mono text-[10px] opacity-70">{btcTierCounts.friendly}</span>}
                  {!loading && !error && id === 'bitcoinPolicy' && <span className="ms-1 font-mono text-[10px] opacity-70">{btcTierCounts.policy}</span>}
                </button>
              ))}
            </div>
            <p className="mb-3 text-[11px] text-mp-ink-tertiary">{t('programs.btcTierNote')}</p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAdvanced((s) => !s)}
                aria-expanded={showAdvanced}
                aria-controls={advancedId}
                className="inline-flex min-h-[44px] items-center gap-1.5 font-chrome text-xs text-mp-ink-tertiary hover:text-mp-ink"
              >
                {showAdvanced ? t('programs.hideAdvanced') : t('programs.showAdvanced')}
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-btc-orange-soft px-1.5 py-0.5 text-[10px] font-semibold text-mp-btc-text">
                    {formatT(t, 'programs.filtersActive', { count: activeFilterCount })}
                  </span>
                )}
              </button>
              {!isDefaultFilters(filters) && (
                <button type="button" onClick={clearFilters} className="inline-flex min-h-[44px] items-center font-chrome text-xs text-accent hover:underline">
                  {t('programs.clearFilters')}
                </button>
              )}
            </div>
            {showAdvanced && (
              <div id={advancedId} className="card-muted mt-3 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-ink-muted">{t('programs.filterGoal')}</span>
                    <select
                      value={filters.category}
                      onChange={(e) => patchFilters({ category: e.target.value })}
                      aria-label={t('programs.filterGoal')}
                      className="select-field w-full"
                    >
                      {categories.map((c) => (
                        <option key={c}>{c === 'All' ? t('programs.all') : c}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-ink-secondary sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={filters.lightningOnly}
                      onChange={(e) => patchFilters({ lightningOnly: e.target.checked })}
                      className="accent-btc-orange h-5 w-5"
                    />
                    {t('programs.lightningOnly')}
                  </label>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    {t('programs.filterSovereignty')}: {filters.minSovereignty}–{filters.maxSovereignty}/10
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={1}
                      value={filters.minSovereignty}
                      onChange={(e) => patchFilters({ minSovereignty: Math.min(Number(e.target.value), filters.maxSovereignty) })}
                      className="w-full accent-btc-orange h-2"
                      aria-label={t('programs.minSovereignty')}
                    />
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={1}
                      value={filters.maxSovereignty}
                      onChange={(e) => patchFilters({ maxSovereignty: Math.max(Number(e.target.value), filters.minSovereignty) })}
                      className="w-full accent-btc-orange h-2"
                      aria-label={t('programs.maxSovereignty')}
                    />
                  </div>
                </div>
                {[
                  { labelKey: 'programs.minInvestment' as const, key: 'minInvestment' as const, max: 15000000, step: 25000 },
                  { labelKey: 'programs.maxInvestment' as const, key: 'maxInvestment' as const, max: 15000000, step: 50000 },
                  { labelKey: 'programs.minCryptoScore' as const, key: 'minCryptoScore' as const, max: 10, step: 1 },
                ].map(({ labelKey, key, max, step }) => {
                  const isMoney = key !== 'minCryptoScore'
                  const priced = isMoney ? priceFor(filters[key]) : null
                  const valueLabel = isMoney && priced ? `${priced.primary} (~${priced.secondary})` : String(filters[key])
                  return (
                    <div key={key}>
                      <label className="mb-1 block text-xs font-medium text-ink-muted">
                        {t(labelKey)}: {valueLabel}
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={max}
                        step={step}
                        value={filters[key]}
                        onChange={(e) => patchFilters({ [key]: Number(e.target.value) } as Partial<ProgramFilters>)}
                        className="w-full accent-btc-orange h-2"
                        aria-label={t(labelKey)}
                      />
                    </div>
                  )
                })}
              </div>
            )}

            {loading && <RowSkeleton count={6} />}

            {!loading && error && <ProgramsLoadError message={error} />}
            {importErrorCode && (
              <p className="mb-4 text-sm text-status-red field-error-shake" role="alert">
                {t('programs.importError')}: {t(`programs.importError.${importErrorCode}` as 'programs.importError.INVALID_JSON')}
                <span className="ml-2 font-mono text-[11px] text-mp-ink-muted">[{importErrorCode}]</span>
              </p>
            )}
            {importDragOver && (
              <div
                className="mb-4 rounded-2xl border-2 border-dashed border-btc-orange/50 bg-btc-orange-soft/30 px-4 py-6 text-center text-sm text-mp-btc-text"
                role="status"
              >
                {t('programs.importDrop')}
              </div>
            )}

            {!loading && (
              <>
                <div className="mb-3 flex items-center justify-between gap-3" aria-live="polite">
                  <p className="font-mono text-xs text-mp-ink-secondary">
                    <RollingCountSentence
                      template={t('programs.resultCount')}
                      value={cinematic.length}
                      locales={lang}
                      countClassName="tabular-nums font-mono"
                    />
                  </p>
                  {portfolio.length > 0 && (
                    <p className="font-mono text-[11px] text-mp-ink-tertiary text-right">
                      {portfolio.length} {t('programs.inStack')}
                    </p>
                  )}
                </div>

                {cinematic.length === 0 && (
                  <div className="py-16 text-center rounded-2xl border border-mp-border glass-card">
                    <p className="font-display text-xl text-mp-ink mb-2">{t('programs.emptyTitle')}</p>
                    <p className="text-sm text-mp-ink-muted mb-6">{t('programs.emptyBody')}</p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {FILTER_PRESETS.map(({ id, labelKey }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => patchFilters(toggleFilterPreset(id, DEFAULT_FILTERS))}
                          className="chip text-xs hover:border-mp-btc/40 min-h-[44px]"
                        >
                          {t(labelKey)}
                        </button>
                      ))}
                      {!isDefaultFilters(filters) && (
                        <button type="button" onClick={clearFilters} className="chip text-xs text-accent hover:underline min-h-[44px]">
                          {t('programs.clearFilters')}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {cinematic.length > 0 && (
                  <>
                    {view === 'table' && (
                      <>
                        {/* Desktop: the dense table. Mobile: compact rows (not the 700px card)
                            so 21 programs don't become a 17,000px scroll. */}
                        <div className="hidden sm:block min-w-0 overflow-x-auto overflow-y-clip">
                          <ProgramsTable
                            programs={cinematic}
                            onSelect={openProgram}
                            portfolioIds={portfolio}
                            onTogglePortfolio={handleTogglePortfolio}
                            density={tableDensity}
                          />
                        </div>
                        <div className="space-y-2 sm:hidden">
                          {cinematic.map((p) => (
                            <ProgramMobileRow key={p.id} program={p} onSelect={openProgram} />
                          ))}
                        </div>
                      </>
                    )}
                    <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 ${view === 'table' ? 'hidden' : ''}`}>
                      {cinematic.map((p, i) => (
                        <ProgramCard
                          key={p.id}
                          program={p}
                          onSelect={openProgram}
                          onShowEvidence={openEvidence}
                          index={i}
                          inPortfolio={isInPortfolio(p)}
                          onTogglePortfolio={handleTogglePortfolio}
                          watched={isWatchedProgram(p)}
                          onToggleWatch={handleToggleWatch}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Change feed — one collapsible strip at the very bottom, never mid-page. */}
        {!loading && (
          <details className="group mt-12 rounded-xl border border-mp-border/70">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-chrome text-sm text-mp-ink-secondary">
              <span>{t('programs.intelWatch')}</span>
              <ChevronDown size={14} aria-hidden="true" className="transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-mp-border-subtle px-4 py-4">
              <IntelWatchStrip />
            </div>
          </details>
        )}
      </div>

      <ProgramModal
        program={active}
        initialTab={modalTab}
        onClose={() => setActive(null)}
        onAddToStack={handleAddToStack}
        inPortfolio={active ? isInPortfolio(active) : false}
        watched={active ? isWatchedProgram(active) : false}
        onToggleWatch={handleToggleWatch}
      />

      <ClassyModal
        open={addOpen}
        onClose={() => { setAddOpen(false); setNewName('') }}
        title={t('programs.addProgramTitle')}
        subtitle={t('programs.addProgramSubtitle')}
        maxWidth="md"
      >
        <div className="space-y-4">
          <label htmlFor="add-program-name" className="block text-sm font-medium text-ink-secondary">{t('programs.addProgramName')}</label>
          <input
            id="add-program-name"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t('programs.addProgramPlaceholder')}
            className="input-field"
            autoFocus
            onKeyDown={(e) => { if (e.key === 'Enter') submitNewProgram() }}
          />
          <div className="flex gap-2 justify-end pt-2">
            <button type="button" onClick={() => { setAddOpen(false); setNewName('') }} className="btn-secondary text-sm min-h-[44px]">
              {t('common.cancel')}
            </button>
            <button type="button" onClick={submitNewProgram} disabled={!newName.trim()} className="btn-primary text-sm min-h-[44px]">
              {t('programs.addProgramSubmit')}
            </button>
          </div>
        </div>
      </ClassyModal>
    </div>
  )
}

function MenuRow({ icon, label, onClick, active = false, checked = false }: {
  icon: React.ReactNode
  label: string
  onClick: () => void
  active?: boolean
  checked?: boolean
}) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={active || checked || undefined}
      onClick={onClick}
      className={`flex w-full min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
        active || checked ? 'bg-btc-orange-soft/60 font-medium text-mp-ink' : 'text-mp-ink-secondary hover:bg-mp-section hover:text-mp-ink'
      }`}
    >
      {icon}
      <span className="flex-1">{label}</span>
      {(active || checked) && <span className="text-mp-btc-text" aria-hidden="true">✓</span>}
    </button>
  )
}
