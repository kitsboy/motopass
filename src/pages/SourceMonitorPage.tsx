import { useEffect, useState, type CSSProperties } from 'react'
import { CountryTitle } from '../components/ui/CountryTitle'

/**
 * MotoPass · Source Monitor
 * Watches every official passport/citizenship/immigration source we rely on.
 * Data: /data/source-monitor.json (per-country status + change manifest) and
 * /data/source-events.json (rolling change/coverage history with diffs).
 * Self-contained styles so it renders independently of the app theme.
 */

type SourceTone = 'changed' | 'ok' | 'blocked' | 'unreachable'
const COLORS: Record<SourceTone, string> = { changed: '#ff2d7a', ok: '#2ee6a8', blocked: '#ffb648', unreachable: '#ff5c5c' }
const LABELS: Record<SourceTone, string> = { changed: 'changed', ok: 'healthy', blocked: 'blocked', unreachable: 'unreachable' }

function host(u: string) {
  try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u }
}
const HISTORY_DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** Calendar day for the history log, e.g. "2 Oct 2026". */
export function historyDateLabel(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return HISTORY_DAY.format(d).replace(/,/g, '')
}

/** Newest probe time on the card. The first URL is not the country's age. */
export function newestLastProbed(urls: { last_probed?: string | null }[] | undefined): string | null {
  const stamps = (urls ?? []).map(url => url.last_probed).filter((value): value is string => Boolean(value))
  if (!stamps.length) return null
  const sorted = stamps.slice().sort()
  return sorted[sorted.length - 1] ?? null
}

function ago(iso: string | null) {
  if (!iso) return '—'
  const s = (Date.now() - new Date(iso).getTime()) / 3600000
  if (s < 1) return `${Math.round(s * 60)}m ago`
  if (s < 24) return `${Math.round(s)}h ago`
  return `${Math.round(s / 24)}d ago`
}
function gapLabel(d: number | undefined) { return d ? `${d}d data gap` : 'live' }

type Url = { url: string; status: string; last_probed: string | null; coverage_gap_days?: number; last_error?: string | null }
type Country = { program_id: number; name: string; changed: boolean; coverage_gap_days?: number; urls: Url[] }
type Ev = { kind: string; country: string; url: string; status?: string; scopes?: string[]; ts: string; before?: string; after?: string }

/** Open rule change first. Otherwise the worst URL: unreachable, then blocked, then ok. */
export function countryTone(country: { changed?: boolean; urls?: { status?: string }[] }): SourceTone {
  const urls = country.urls ?? []
  if (country.changed === true || urls.some(u => u.status === 'changed')) return 'changed'
  if (urls.some(u => u.status === 'unreachable')) return 'unreachable'
  if (urls.some(u => u.status === 'blocked')) return 'blocked'
  if (urls.some(u => u.status === 'ok')) return 'ok'
  return 'unreachable'
}

/** Changed URLs waiting on review. A latched country with no changed URL still lists its first source. */
export function openReviewRows(countries: { name: string; changed?: boolean; urls?: { url?: string; status?: string }[] }[]) {
  const rows: { name: string; url: string }[] = []
  for (const country of countries) {
    const urls = country.urls ?? []
    const changed = urls.filter((u): u is { url: string; status?: string } => u.status === 'changed' && typeof u.url === 'string' && u.url.length > 0)
    if (changed.length) {
      for (const url of changed) rows.push({ name: country.name, url: url.url })
      continue
    }
    if (country.changed === true) {
      const fallback = urls.find(u => typeof u.url === 'string' && u.url.length > 0)
      if (fallback?.url) rows.push({ name: country.name, url: fallback.url })
    }
  }
  return rows
}

/** /data/source-monitor.json (written by scripts/write-intel.mjs). */
type MonitorManifest = { generated_at: string; total_urls: number; by_country?: Country[] }

/** Responsive collapse for the two-column layout, injected as raw CSS. */
const MOBILE_CSS = '@media(max-width:980px){#smLayout{grid-template-columns:1fr}}'

const s: Record<string, CSSProperties> = {
  page: { background: '#14070c', color: '#fbeef4', minHeight: '100vh', padding: '22px', fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif' },
  hero: { margin: '38px 0 10px' },
  h1: { fontSize: 'clamp(30px,4.5vw,56px)', fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1.05, margin: 0 },
  h1accent: { background: 'linear-gradient(90deg,#ff2d7a,#ff7ac0)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' },
  p: { color: '#c99aab', fontSize: 15, maxWidth: 720, lineHeight: 1.6, margin: '12px 0 0' },
  honesty: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', margin: '20px 0', background: 'rgba(255,45,122,.08)', border: '1px solid rgba(255,45,122,.35)', padding: '12px 16px', borderRadius: 16, fontSize: 13, color: '#ffc4de', fontWeight: 600 },
  live: { width: 10, height: 10, borderRadius: 10, background: COLORS.ok, boxShadow: '0 0 0 5px rgba(46,230,168,.15)' },
  chips: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 12, margin: '24px 0' },
  chip: { background: '#1e0d15', border: '1px solid #2a1220', borderRadius: 18, padding: '16px 18px' },
  chipN: { fontSize: 34, fontWeight: 800, lineHeight: 1 },
  chipL: { fontSize: 11, color: '#c99aab', textTransform: 'uppercase', letterSpacing: '.06em', marginTop: 4 },
  layout: { display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 20 },
  filters: { display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0 0 14px' },
  fb: { padding: '7px 14px', borderRadius: 999, fontSize: 12.5, fontWeight: 600, color: '#c99aab', border: '1px solid #2a1220', background: '#1e0d15', cursor: 'pointer' },
  fbOn: { background: '#a41855', color: '#fff', borderColor: '#a41855' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(215px,1fr))', gap: 12, maxHeight: '74vh', overflow: 'auto', paddingRight: 6 },
  card: { background: '#1e0d15', border: '1px solid #2a1220', borderRadius: 16, padding: 14, cursor: 'pointer', transition: '.15s' },
  rail: { display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 },
  panel: { background: '#1e0d15', border: '1px solid #2a1220', borderRadius: 18, padding: 18 },
  panelH: { fontSize: 13, textTransform: 'uppercase', letterSpacing: '.1em', color: '#c99aab', margin: '0 0 12px' },
  row: { display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid #2a1220', fontSize: 13 },
  dot: { width: 10, height: 10, borderRadius: 10, flexShrink: 0, marginTop: 4 },
  muted: { color: '#c99aab', fontSize: 11 },
  err: { color: COLORS.unreachable, padding: 40, textAlign: 'center' as const },
}

export function SourceCountryCard({ country }: { country: Country }) {
  const b = countryTone(country)
  const gap = country.coverage_gap_days || 0
  return (
    <div style={{ ...s.card, borderColor: b === 'ok' ? '#2a1220' : COLORS[b] }}>
      <div style={{ float: 'right', width: 11, height: 11, borderRadius: 11, background: COLORS[b] }}></div>
      <div style={{ fontWeight: 700, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <CountryTitle name={country.name} size="sm" />
        <span style={{ ...s.muted, fontSize: 10 }}>{country.program_id}</span>
        {country.changed ? <span style={{ background: COLORS.unreachable, color: '#fff', fontSize: 9.5, fontWeight: 800, padding: '2px 7px', borderRadius: 999 }}>CHANGED</span> : null}
      </div>
      <div style={{ ...s.muted, marginTop: 5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{country.urls.map(u => host(u.url)).join(' · ')}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 11.5, color: '#8a5f70' }}>
        <span style={{ color: COLORS[b], fontWeight: 700, textTransform: 'uppercase', fontSize: 10, letterSpacing: '.04em' }}>{LABELS[b]}</span>
        <span style={{ marginLeft: 'auto' }}>{gap ? `⚠ ${gapLabel(gap)}` : b === 'ok' ? `${ago(newestLastProbed(country.urls))} · healthy` : ago(newestLastProbed(country.urls))}</span>
      </div>
    </div>
  )
}

export function SourceMonitorPage({ embedded = false }: { embedded?: boolean }) {
  const [manifest, setManifest] = useState<MonitorManifest | null>(null)
  const [events, setEvents] = useState<Ev[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    const c = new AbortController()
    let live = true
    Promise.all([
      fetch('/data/source-monitor.json', { signal: c.signal }).then(r => r.json()),
      fetch('/data/source-events.json', { signal: c.signal }).then(r => r.json()).catch(() => []),
    ]).then(([m, e]) => {
      if (live) { setManifest(m); setEvents(e) }
    }).catch(e => {
      // Strict Mode aborts the first fetch. That is not a failed source file.
      if (!live || e?.name === 'AbortError') return
      setErr(String(e))
    })
    return () => { live = false; c.abort() }
  }, [])

  const countries: Country[] = manifest?.by_country || []
  const filtered = countries.filter(c => filter === 'all' || countryTone(c) === filter)
  const counts: Record<SourceTone, number> = {
    changed: countries.filter(c => countryTone(c) === 'changed').length,
    ok: countries.filter(c => countryTone(c) === 'ok').length,
    blocked: countries.filter(c => countryTone(c) === 'blocked').length,
    unreachable: countries.filter(c => countryTone(c) === 'unreachable').length,
  }
  const feed = events.slice(0, 10)
  const reviews = openReviewRows(countries)

  useEffect(() => {
    document.title = 'Source Monitor · MotoPass'
  }, [])

  if (err) return <div style={s.err}>Source monitor unavailable — {err}</div>
  if (!manifest) return <div style={{ padding: 40, color: '#c99aab' }}>Loading live sources…</div>

  return (
    <div style={s.page}>
      <style>{MOBILE_CSS}</style>
      <div style={s.hero}>
        {embedded ? (
          <h2 style={s.h1}>Know the moment a country <span style={s.h1accent}>changes its rules.</span></h2>
        ) : (
          <h1 style={s.h1}>Know the moment a country <span style={s.h1accent}>changes its rules.</span></h1>
        )}
        <p style={s.p}>Every official passport, citizenship and immigration source we rely on is watched on a schedule. When a rule moves, you see it here — with proof it's real, before it touches the live program data.</p>
      </div>
      <div style={s.honesty}><span style={s.live}></span> Official source pages are fetched and compared with the previous snapshot every 24 hours · last fetch {ago(manifest.generated_at)} · this checks whether a page changed, not whether our figures are sourced · a flagged change goes through human review — we never auto-publish.
        {(manifest as { dead_hosts?: number }).dead_hosts ? (
          <><br /><strong>{(manifest as { dead_hosts?: number }).dead_hosts} official domains no longer resolve</strong> — a domain that has gone is a failure, not an old pass.</>
        ) : null}</div>

      <div style={s.chips}>
        {([
          ['changed', 'Rules changed', counts.changed],
          ['ok', 'Sources healthy', counts.ok],
          ['blocked', 'Blocked (bot-wall)', counts.blocked],
          ['unreachable', 'Unreachable', counts.unreachable],
        ] as const).map(([k, l, n]) => (
          <div key={k} style={s.chip}><div style={{ ...s.chipN, color: COLORS[k] }}>{n}</div><div style={s.chipL}>{l}</div></div>
        ))}
        <div style={s.chip}><div style={s.chipN}>{manifest.total_urls}</div><div style={s.chipL}>Official URLs watched</div></div>
      </div>

      <div id="smLayout" style={s.layout}>
        <div>
          <div style={s.filters}>
            {(['all', 'changed', 'ok', 'blocked', 'unreachable'] as const).map(f => (
              <button key={f} style={{ ...s.fb, ...(filter === f ? s.fbOn : {}) }} onClick={() => setFilter(f)}>{f === 'all' ? 'All' : LABELS[f]}</button>
            ))}
          </div>
          <div style={s.grid}>
            {filtered.map(c => <SourceCountryCard key={c.program_id} country={c} />)}
          </div>
        </div>

        <div style={s.rail}>
          <div style={s.panel}>
            <div style={s.panelH}>Open reviews</div>
            {reviews.length === 0 ? <div style={s.muted}>No open rule review.</div> : reviews.map(review => (
              <div key={review.url} style={s.row}>
                <span style={{ ...s.dot, background: COLORS.changed }}></span>
                <div style={{ minWidth: 0 }}>
                  <b>{review.name}</b>
                  <div style={{ ...s.muted, marginTop: 4, wordBreak: 'break-all' }}>
                    <a href={review.url} style={{ color: '#ffc4de' }}>{review.url}</a>
                  </div>
                </div>
              </div>
            ))}
            <div style={{ ...s.panelH, marginTop: 16 }}>History</div>
            <div style={{ ...s.muted, marginTop: -6, marginBottom: 8 }}>Older log. These rows are not the open review and they are not today's probe.</div>
            {feed.length === 0 ? <div style={s.muted}>No earlier log rows yet.</div> : feed.map((e, i) => (
              <div key={i} style={{ ...s.row, opacity: 0.72 }}>
                <span style={{ ...s.dot, background: e.kind === 'rule' ? COLORS.unreachable : COLORS.blocked }}></span>
                <div><b>{e.country}</b> · <span style={s.muted}>{e.kind === 'rule' ? `rule change in ${(e.scopes || []).join(' · ') || 'rules'}` : e.status}</span>
                  {e.kind === 'rule' && (e.before || e.after) ? <div style={{ ...s.muted, marginTop: 4, background: '#14070c', padding: 6, borderRadius: 8, fontSize: 11 }}><span style={{ color: COLORS.unreachable }}>−{(e.before || '').slice(0, 90)}</span><br /><span style={{ color: COLORS.ok }}>+{(e.after || '').slice(0, 90)}</span></div> : null}</div>
                <div style={{ ...s.muted, marginLeft: 'auto', flexShrink: 0 }}>{historyDateLabel(e.ts)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}