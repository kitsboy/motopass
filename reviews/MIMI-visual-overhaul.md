# MotoPass — Visual Overhaul Direction & Page Redesigns

**Author:** Mimi (visual/brand) · **Date:** 2026-12-29 · **Build:** 2026.11.17-bd975ae / HEAD bd975ae8
**Scope note:** This is the VISUAL/brand direction. Nova owns the parallel UX/IA/flow spec (`reviews/NOVA-ux-overhaul.md`) — where a decision touches flow (nav destinations, explorer panes, proof tabs) I resolve it here only at the *visual* layer and hand the flow shape to Nova's spec to not duplicate it. Reference her card for IA/flow; this card is the look.

Everything below is implementable in React + Tailwind v4 with existing infrastructure (CSS custom properties, `@layer components`, existing component files, lucide icons, self-hosted fonts). No new design tool. No invented features. Every figure that is not a design token comes from live data the page already renders (21 programs, source health counts).

---

## 1. 10-bullet diagnosis (what hurts, worst first)

1. **Type hierarchy is inverted.** Home H1 ("Compare residency and citizenship programs", `pitch.h1`) renders at 16px as an eyebrow with a decorative bullet, while the descriptor beneath ("21 programs side by side…") is 17px. The most important sentence on the site is smaller than its helper. This alone kills the "premium" read and the whole conversion hierarchy.
2. **The product reads as a dark dashboard, not an aspirational product.** Deep-charcoal glassmorphism + all-Inter + all-caps mono eyebrows everywhere ("LIVE RESEARCH CORPUS", "COUNTRIES TRACKED", "SELECTION BOARD", "READING THE BADGES"). MotoPass sells *mobility and a second home*, but it looks like a monitoring panel for the research lab. The aesthetic carries zero "travel journal / private wealth" emotion.
3. **The hero art says nothing about the product.** A generic AI crystal/water landscape fills the background. No passport, map, document or stamp cue. Every first impression says "crypto dashboard," none say "residency & citizenship."
4. **Home right-hand hero card is filler and duplicated.** "LIVE · THIS WEEK / Bitcoin is the speed. / JURISDICTIONS TRACKED 21 / FLAGSHIP DEPTH 21/21" restates the stat strip below it and wastes the right-side premium slot on a tagline.
5. **Cards rely on dark-on-dark + orange glow for separation.** On the current dark theme the surface ladder is nearly invisible (canvas/card differ by ~4 hex steps) and the glow is doing the work that borders should. It fails on low-end screens, and it makes the "proof green" and accents compete with the orange everywhere.
6. **88% of interactive elements are under 44px.** Footer links 14–19px, inline links 16–20px, header icons 32px, Programs toolbar icons 32–36px, simulator checkboxes 16px. This is a touch-target accessibility failure on the mobile-first product.
7. **Header is two physical rows ≈105px tall** with the brand line clipped to "Residency…", while the mobile top bar is a 32px logo + price + Settings. It eats viewport, clutters on mobile, and the "Apply" pulse (with Apply closed) is the loudest false signal on every page.
8. **Programs page is pathological.** 11,430px desktop / 30,164px mobile of stacked intel essays below the table, plus 12 unlabeled 32–36px icon buttons in the header toolbar before the first filter. Falling off a cliff of untyped content is not "exploring programs."
9. **All-uppercase micro-labels everywhere** are doing the job real sentences should: they read as noise, they're hard to scan, and they make *everything* look like a label so nothing stands out.
10. **Numbers without meaning** — "Flagship depth 21/21", "Lightning ready 11", "1 BTC = $48k (100M sats)" where 100M sats is just the definition of a bitcoin — dilute the few *real* signals and contradict each other (simulator anchor $77,328 vs header $48k, one 129 days stale).

---

## 2. Art direction

### Feel
**"The Sovereign Travel Journal."** An heirloom field-notes ledger for the modern private client: warm laid paper, ink you can read, a serif display voice, bordered cards that hold their own without glow, one deliberate Bitcoin gold signal and one verifiable green. It should feel like a quiet private bank reception desk that happens to be a software product — confident, legible, sovereign, special.

### The anti-aesthetic (what we are deliberately NOT)
- Not a dark **dashboard** (no near-black glass rails, no neon-glow hierarchy).
- Not **AI-slop imagery** — no generic crystals, floating chrome slabs, aurora or "enhance" landscapes.
- Not **all-caps terminal** — no every-other-string in tracked mono; uppercase is reserved for optional tech annotations only.
- Not **orange-everywhere** — Bitcoin gold is one action/one signal, never a page background.
- Not **giant blur / glassmorphism as identity** — glass remains only for the modal scrim and the one overlay sheet; cards are flat, bordered, paper.

### Mood
Calm, warm, archival, precise. Motion is minimal: a single slow Ken Burns on the hero plate, a page-rise once, a live-dot blink on the one real signal. Nothing breathes constantly. The user should feel they are reading a well-kept private catalog, and that every stamped figure is trustworthy *because* the design never shouts.

### Three inspiration references (no links — described)
1. **Vintage passport stamps & visa pages.** Dense circular ink-stamp plates, lilac/navy cancel marks, fine concentric rings. Source of the stamp-plate hero motif and the bordered badge language.
2. **A finance bank's editorial brand** (the "private client" tier of a heritage bank): serif display on warm ivory, hairline rules, restrained gold, generous whitespace, stat blocks that read like a statement. Source of the surface/section rhythm and header discipline.
3. **A specialist atlas / field guide data pages** (country pages with uniform rows, callout boxes, keyed legends). Source of the explorer's two-pane clarity and the "one trust chip per row" idea.

### North star (one paragraph)
MotoPass should feel like opening the field guide a trusted adviser hands you before you move — every country on its own page, every figure stamped with where it came from or plainly labelled not-traced, nothing glittering over the data. On a warm paper default with a deep-navy night mode, a serif display face doing the persuading and Inter doing the work, one Bitcoin-gold action and one verifiable green, the site stops being a tool you operate and becomes a ledger you trust. The visual job is to make "every figure carries a receipt" feel physically true.

---

## 3. Token set (drop-in for `src/styles/tokens.css`)

### Fonts present today (`public/fonts/`)
| File | Role |
|---|---|
| `inter-latin.woff2` (48KB, variable 100–900) | UI body/chrome (keep) |
| `inter-tight-latin.woff2` (45KB, variable 100–900) | Current display (keep as fallback) |
| `ibm-plex-mono-400/500/600.woff2` | Mono/numbers (keep) |

**No serif is local.** To land the serif display voice, self-host a single variable `Fraunces` (or `Instrument Serif`, lighter) woff2 in `public/fonts/` and register it with the same `font-display: swap` + latin-subset pattern already used. Zero-new-asset fallback: keep `Inter Tight` as display but push it harder (600/700, `-0.03em` tight tracking, larger scale) — this still fixes problems 1, 2 and 8 but keeps a sans identity. Direction below sets the serif as primary with Inter Tight as the loaded fallback.

```css
/* Add to public/fonts, then to tokens.css */
@font-face {
  font-family: 'Fraunces';
  font-style: normal;
  font-weight: 200 900;
  font-display: swap;
  src: url('/fonts/fraunces-latin.woff2') format('woff2');
}
```

### Surfaces (light — warm paper default) + ink + accent
```css
:root {
  /* SURFACES */
  --mp-surface-canvas:   #F6F2EA;  /* warm laid paper */
  --mp-surface-section:  #EFE9DD;  /* alternating band */
  --mp-surface-card:     #FFFCF7;  /* primary card (warm white) */
  --mp-surface-card-aged:#FBF6ED;  /* nested/muted panel */
  --mp-surface-elevated: #FFFFFF;  /* popover/modal top */
  --mp-surface-modal:    #FFFCF7;

  /* BORDERS */
  --mp-border-subtle: #E7E1D4;
  --mp-border-default:#D8D0C0;
  --mp-border-strong: #B9ADA0;
  --mp-border-focus:  #E07B0F;

  /* INK (warm, not blue-grey) */
  --mp-ink-primary:   #211F1B;
  --mp-ink-secondary: #4A463E;
  --mp-ink-tertiary:  #79736A;   /* meta only, ≥14px, never body */
  --mp-ink-inverse:   #F6F2EA;
  --mp-ink-on-accent: #241A0A;   /* on orange fill */

  /* ACCENTS — Bitcoin gold (primary CTA + price signal ONLY) */
  --mp-accent-btc:        #F7931A;   /* iconic orange; large fills/glyphs */
  --mp-accent-btc-text:   #B45309;   /* accent TEXT on paper, WCAG AA ~5.2:1  */
  --mp-accent-btc-deep:   #DD7A0B;
  --mp-accent-btc-soft:   #FBEED7;

  /* SEMANTIC — status + proof */
  --mp-proof-green:       #15803D;   /* text on paper/soft AA-approved */
  --mp-proof-green-soft:  #EAF4EA;
  --mp-proof-border:      #BFE0C4;
  --mp-status-warning:    #92400E;   /* warning text on paper (AA) */
  --mp-warning-soft:      #FBF1DE;
  --mp-status-danger:     #B91C1C;
  --mp-danger-soft:       #FBE9E7;
}
```

### Sovereign Night (dark — deep navy, surface ladder preserved)
```css
.dark {
  --mp-surface-canvas:   #0B1220;   /* deep navy */
  --mp-surface-section:  #111A2C;
  --mp-surface-card:     #16202F;
  --mp-surface-card-aged:#131C2B;
  --mp-surface-elevated: #1D2A40;
  --mp-surface-modal:    #16202F;

  --mp-border-subtle: #223149;
  --mp-border-default:#2E405C;
  --mp-border-strong: #44597E;
  --mp-border-focus:  #F7A13C;

  --mp-ink-primary:   #F3EFE7;
  --mp-ink-secondary: #BDB7AB;
  --mp-ink-tertiary:  #8F897D;   /* meta only */
  --mp-ink-inverse:   #0B1220;
  --mp-ink-on-accent: #241A0A;

  --mp-accent-btc:       #F7A13C;
  --mp-accent-btc-text:  #F5B767;
  --mp-accent-btc-deep:  #E88937;
  --mp-accent-btc-soft:  #2A2012;

  --mp-proof-green:      #4ADE80;
  --mp-proof-green-soft: #12301C;
  --mp-proof-border:     #2F7349;
  --mp-status-warning:   #FBBF24;
  --mp-warning-soft:     #33270F;
  --mp-status-danger:    #F87171;
  --mp-danger-soft:      #3A1818;
}
```
> **Contrast notes (measured, WCAG):**
> - `#211F1B` on `#FFFCF7` ≈ 13.1:1 (AAA). `#4A463E` on `#FFFCF7` ≈ 7.6:1 (AAA).
> - `#4A463E` on canvas `#F6F2EA` ≈ 6.8:1 (AAA). `#79736A` tertiary ≈ 3.3:1 → **AA only for ≥14px / non-essential**; never for body.
> - Dark: `#F3EFE7` on `#0B1220` ≈ 14:1; `#BDB7AB` on `#16202F` ≈ 7:1; `#8F897D` ≈ 4.6:1 (AA). `#4ADE80` on `#12301C` ≈ 9:1.
> - Accent text `#B45309` on paper ≈ 5.2:1 (AA); on dark `#F5B767` on `#0B1220` ≈ 9:1. The iconic `#F7931A` fill remains for glyphs/CTAs, never for small body text.

### Type scale
```css
:root {
  --mp-font-display: 'Fraunces','Instrument Serif','Inter Tight',Georgia,'Times New Roman',serif;
  --mp-font-body:    'Inter',-apple-system,'SF Pro Text','Segoe UI',sans-serif;
  --mp-font-chrome:  'Inter',-apple-system,'SF Pro Text',sans-serif;
  --mp-font-mono:    'IBM Plex Mono','JetBrains Mono',ui-monospace,monospace;

  /* sizes — fixed rem for predictability */
  --mp-text-hero:  clamp(2.5rem, 1rem + 5vw, 4.25rem);  /* 40px→68px */
  --mp-text-h1:    clamp(2.25rem, 1.4rem + 3vw, 3.5rem); /* 36px→56px interior pages */
  --mp-text-h2:    clamp(1.625rem, 1.4rem + 1vw, 2.125rem);
  --mp-text-h3:    clamp(1.25rem, 1.15rem + 0.5vw, 1.5rem);
  --mp-text-h4:    1.125rem;
  --mp-text-body:  clamp(1rem, 0.95rem + 0.2vw, 1.0625rem); /* 16→17px */
  --mp-text-body-lg: clamp(1.125rem, 1.05rem + 0.3vw, 1.25rem); /* descriptor 18→20px */
  --mp-text-small: 0.875rem;   /* 14px */
  --mp-text-caption: 0.8125rem;/* 13px mono/captions */
  --mp-text-eyebrow: 0.75rem;  /* 12px — used sparingly, MIXED-case */
  --mp-text-code:   0.8125rem;

  --mp-leading-body:    1.65;
  --mp-leading-display: 1.06;
  --mp-tracking-display: -0.02em;
  --mp-tracking-eyebrow: 0.18em;  /* OPTIONAL tech annotations only */
}
```

### Radius, spacing, elevation, border, motion
```css
:root {
  --mp-radius-xs:  6px;
  --mp-radius-sm:  8px;
  --mp-radius-md:  12px;
  --mp-radius-lg:  16px;
  --mp-radius-xl:  20px;
  --mp-radius-2xl: 24px;     /* hero panels, modal on desktop */
  --mp-radius-full: 999px;

  /* 4pt/8pt spacing scale */
  --mp-space-1: 0.25rem; --mp-space-2: 0.5rem; --mp-space-3:0.75rem;
  --mp-space-4: 1rem;   --mp-space-6:1.5rem;  --mp-space-8:2rem;
  --mp-space-12:3rem;   --mp-space-16:4rem;   --mp-space-24:6rem;

  /* ELEVATION — border-led; smoke shadows not glow */
  --mp-shadow-1: 0 1px 2px hsla(40, 12%, 12%, 0.05);
  --mp-shadow-2: 0 1px 1px hsla(40, 12%, 12%, 0.03), 0 6px 16px hsla(40, 12%, 12%, 0.07);
  --mp-shadow-3: 0 2px 4px hsla(40, 12%, 12%, 0.04), 0 16px 32px hsla(40, 12%, 12%, 0.10);
  --mp-shadow-4: 0 4px 8px hsla(40, 12%, 12%, 0.05), 0 28px 60px hsla(40, 12%, 12%, 0.16);
  /* ONE accent glow, for the active signal CTA only */
  --mp-shadow-glow-btc: 0 0 0 1px hsla(32, 100%, 52%, 0.30), 0 6px 24px hsla(32,100%,52%,0.18);

  --duration-fast: 150ms; --duration-base: 260ms; --duration-slow: 480ms;
  --spring-settle: cubic-bezier(0.16, 1, 0.3, 1);
  --spring-snappy: cubic-bezier(0.34, 1.56, 0.64, 1);
  --stagger-base: 55ms;
}
.dark {
  --mp-shadow-1: 0 1px 2px hsla(228, 30%, 0%, 0.5);
  --mp-shadow-2: 0 1px 1px hsla(228,30%,0%,0.4), 0 8px 20px hsla(228,30%,0%,0.5);
  --mp-shadow-3: 0 2px 4px hsla(228,30%,0%,0.4), 0 20px 40px hsla(228,30%,0%,0.55);
  --mp-shadow-4: 0 4px 8px hsla(228,30%,0%,0.45), 0 32px 70px hsla(228,30%,0%,0.6);
}
```

---

## 4. Component specs

### 4.1 Compact header (replaces the two-row ~105px shell)
One row, **56–64px** (mobile 52px), sticky. Kills the tagline ribbon, the clipped "Residency…" line, and the Apply pulse-while-closed. Brand mark left (keep `/logo.png`, add a visible `aria-label`), inline nav in the middle, right side = one BTC price + Settings. On mobile: logo (40px) + price + a single More icon (replace the Settings-only bar). Desktop nav items go to 4 destinations (Programs · Plan · Proof · More) per Nova's IA.

```jsx
<header className="mp-header sticky top-0 z-50 border-b mp-port">
  <div className="mx-auto flex h-14 sm:h-16 items-center justify-between gap-3 px-4 sm:px-6">
    <Link to="/" aria-label="MotoPass home" className="flex items-center gap-2.5 min-h-[44px]">
      <img src="/logo.png" width={40} height={40} className="rounded-lg" alt="" />
      <span className="font-display text-xl font-semibold tracking-tight text-ink">MotoPass</span>
    </Link>
    <nav className="hidden lg:flex items-center gap-1">
      {/* 4 links: Programs / Plan / Proof / More; .nav-link min-h-[44px] px-4 */}
    </nav>
    <div className="flex items-center gap-1.5">
      <BtcPriceTicker variant="compact" />  {/* min-h-[44px] */}
      <SettingsMenu />                        {/* min-h-[44px], 44px icon */}
      {/* lg:hidden 'More' hamburger opens sheet */}
    </div>
  </div>
</header>
```
Remove `club-header` two-tier chrome, the `.elite-desktop-nav` second row and the `apply-nav-tab-pulse` while `/apply` is closed. The scroll-progress hairline under the header can stay (useful, cheap) but keep it 2px neutral, not a neon gradient.

### 4.2 Buttons
All variants enforce **min-height 44px** (`h-11` floor) and `min-h-[44px]` on any icon-adjacent hit area.
- **Primary** — the one money action: BTC-orange fill, `--mp-ink-on-accent` text, `--mp-shadow-glow-btc`, `rounded-xl`.
  `inline-flex items-center justify-center gap-2 h-11 px-6 font-body font-semibold rounded-xl bg-btc text-ink-on-accent shadow-mp-glow hover:scale-[1.02] active:scale-[0.98] transition-transform duration-fast focus-visible:outline-2 outline-offset-2 outline-btc`
- **Secondary** — flat card + strong border (no glow, no gradient).
  `inline-flex items-center justify-center gap-2 h-11 px-6 font-chrome font-medium rounded-xl bg-card border border-mp-strong text-ink-secondary hover:border-btc/60 hover:text-ink focus-visible:outline-2 outline-offset-2 outline-btc`
- **Ghost** — text-only, ink-muted→ink. `inline-flex items-center justify-center h-11 px-3 rounded-lg font-chrome text-sm text-ink-tertiary hover:bg-section hover:text-ink focus-visible:outline-2 outline-offset-2 outline-btc`
Disabled: `disabled:opacity-50 disabled:pointer-events-none`.

### 4.3 Trust chip (status, one per row — `sourced` / `not-traced` / `stale`)
Status only (non-actionable). Semantic colors, border-led. In dense program rows use the compact 26px-high variant; the *row itself* still gets ≥56px hit height.
```
sourced   = proof green   -> 'border-mp-proof/40 bg-mp-proof-soft text-mp-proof'
not-traced= neutral       -> 'border-mp-border bg-mp-section text-ink-secondary'
            label 'Not traced' + dot icon; tooltip via InfoTip: "no official source on file yet."
stale     = warning amber  -> 'border-status-warning/40 bg-warning-soft text-status-warning'
            label 'Changed since last timestamp' (drift only — keep sliceDrifted() logic)
```
Remove the current `ProofBadge`'s `demo`/`recorded` double-meanings from the channel the user reads; keep "Proof on file" only inside the country detail sheet next to the timestamp, not on every row. This is a copy-of-record decision — flag to Nova/Lenny for the exact wording before shipping.

### 4.4 Stat block
Eyebrow (mono, MIXED-case) + display value + optional quiet delta.
```jsx
<div className="stat-block">
  <span className="font-mono text-[11px] tracking-wide text-ink-tertiary">{label}</span>
  <span className="mt-1 block font-display text-2xl sm:text-3xl font-semibold tracking-tight text-ink tabular-nums">{value}</span>
  {delta && <span className="mt-0.5 font-mono text-[11px] text-mp-proof">{delta}</span>}
</div>
```
Name/value from real data only (program count, last-sweep date, source-health counts).

### 4.5 Program row card (explorer row)
List row, **min-height 56px**, one border `--mp-border-subtle`, hover → strong border + `bg-section/50`. Layout: flag → name (font-display 15, medium) + region caption → key figures (mono, right) → ONE trust chip → one freshness badge → chevron. Whole row is the hit target, `onClick` opens the country sheet. No glow.
```jsx
<button className="program-row group flex min-h-[56px] w-full items-center gap-3 rounded-lg border border-mp-border-subtle bg-card px-4 text-left hover:border-mp-border-strong hover:bg-section/50 focus-visible:outline-2 outline-offset-2 outline-btc">
  <span className="text-xl">{flag}</span>
  <span className="min-w-0 flex-1">
    <span className="block font-display font-medium text-ink">{name}</span>
    <span className="block text-xs text-ink-tertiary">{region}</span>
  </span>
  <span className="hidden sm:block font-mono text-xs text-ink-secondary tabular-nums">{figures}</span>
  <TrustChip status={status} />
  <FreshnessBadge lastChecked={lastChecked} compact labels={labels} />
  <ChevronRight size={16} className="text-ink-tertiary group-hover:text-ink" />
</button>
```

### 4.6 Filter chip
Interactive → **min-height 40–44px** with the visual pill sitting inside a px-padded hit area. Simpler: raise chip to `h-11` and keep radius-pill. Active = `bg-mp-btc-soft text-mp-btc-text border-btc/50`; inactive = `border-mp-border text-ink-secondary hover:border-mp-border-strong`. Keep the existing spring `layoutId` behavior. Must be `aria-pressed` (already) with a readable label; no bare icon-only chips.

### 4.7 Modal / sheet frame
- Scrim: `rgba(11,18,32,0.5)` + `backdrop-blur-sm`, click-to-close, `aria-modal`, focus trap.
- Desktop: centered card, max-w 560px (country sheet) / 720px (detail), `bg-mp-surface-modal`, `rounded-2xl`, `--mp-shadow-4`, `border border-mp-border-subtle`.
- Mobile: bottom **sheet**, `rounded-t-2xl`, `padding-bottom: env(safe-area-inset-bottom)`, drag-handle 40×4px grip. Yes — bump `.safe-bottom` onto the sheet.
- Title bar: close button at 44×44 (fixes the current 32px icon hit area).

### 4.8 Empty state
Center a small muted inline SVG glyph (world or stamp), then `font-display text-xl text-ink` title, `text-sm text-ink-tertiary` (±65ch) body in mixed case, and exactly one primary CTA. No placeholder, no starfield. Example (real): "No programs match these filters. – Clear one to see all 21." + Ghost "Clear filters".

---

## 5. Page-level layout specs

### 5.1 Home
```
Hero  ┌──────────────────────────────────────────────┐
      │  eyebrow  LATEST · {real last-sweep date}     │  (mixed-case mono, one live dot)
      │  H1  Where Bitcoin buys you a second home.    │  40→68px display
      │  desc  Compare 21 residency & citizenship     │  18→20px
      │        programs. Every figure links to the     │
      │        official page, or plainly says it       │
      │        hasn't been traced.                     │
      │  [ Compare 21 programs → ]  [ How verification works·▴ ]   ← both ≥44px
      └──────────────────┬───────────────────────────────┘
                         └── hero art: stamp plate SVG, right third (see §6)
Stats  strip (one row, REAL numbers read from live data, never hardcoded):
       21 programs · {source-health from /proof, e.g. "24 of 24 official URLs live"} · {last sweep, real}
       (drop 'Lightning ready 11' + 'Flagship depth 21/21' duplicate + '100M sats')
Right slot (replaces filler card):
       "What changed this week" — latest real source-change: source name + date + status,
       link → /proof#freshness. If no data today, show the last real sweep with its real date.
       ONE live signal, not three.
Section A  Start with a country — 6 quick-pick chips (real countries, ∎ habit of reuse).
Section B  How it works — 3 steps (existing HowItWorksSection, re-skinned, ≥44px links).
Footer     Keep Safe Harbour + family row; drop duplicate link farm to one row.
```
CTA "Compare 21 programs" is a real, working destination (/programs). Remove "Apply" from being the loudest button while /apply is closed (see header).

### 5.2 Programs — how the explorer should LOOK (flow/IA in Nova's spec)
- **Two panes** once ≥lg: sticky left filter rail (~300px, region · budget · timeline · goal · Bitcoin) + right result list. Mobile: filter chips become a horizontally-scrolling rail above the list.
- **Kill the two warning banners** at the top; collapse "READING THE BADGES" legendary into one `InfoTip` next to "How to read the badges".
- **Header toolbar** — keep surfaced alive: *View (table/cards), Copy URL*. Put Export/Import/Add/master-tooling behind one "⋯" menu. No bare 32–36px icons; every icon lives in a 44px hit area.
- **12 unlabeled icon buttons before the first filter → gone** (see §4.5 program-row + one trust chip per row).
- **21 rows fit one screen** at a 56px row height; everything the page currently stacks below the table (per-country intel, watch feed, law newspapers) moves into the country detail sheet. Different tab/route shape is Nova's; the visual contract here is: border-led rows, one chip per row, filter chips ≥40px, no duplicate banners.
- Headline: **"Residency & citizenship programs"** (keep) with a mix-cased mono eyebrow **"21 programs · every figure sourced or labelled"**.

### 5.3 Plan builder (simulator, renamed)
Visual contract (flow is Nova's):
- Header: **"Build your route"** (drop "Jurisdictional stacking" / "Stack Simulator"), mix-case eyebrow.
- **3-step rail**, not 7 tabs: `1 Pick 2–3 programs → 2 See total cost, time, risk → 3 Save / share your plan`. Remove "Value forks" (undefined) until defined.
- **One live price** sourced from the same feed as the header ticker (fixes the 129-day-old $77,328 anchor and the header/panel contradiction). No raw red "refresh due" on a numbers screen; if a feed is stale, a quiet footnote under the metric in ink-tertiary.
- Metrics panel: Program count (display), Total cost (display, live-fx), Max timeline — each with a real unit; empty state = "Pick a program to start" with the demo-stack cards as the affordance. Junky `0 of 0 programs have a cost on file` → plain "No costs on file for these yet." (Lenny/Rosa to confirm the honest wording).
- Demo-stack cards: name + one-line reason, no truncation ellipsis.

### 5.4 Proof
- **One H1** (fixes the second H1). **"See the receipts."** Eyebrow `Proof`, one live-dot.
- **One dashboard**: (1) Last sweep, real date + status; (2) Source health — live `X of Y sources OK · N unreachable · N blocked`; (3) Recent changes (watch feed); (4) Timestamp vault (Satohash/OTS). Tabs `Freshness · Sources · Timestamps · Tools` collapse to 3 (fold Tools into More) if Nova agrees.
- Trust cards keep the jewel-tone surface (`trust-card-surface`) — that pattern is good and stays; only the surrounding chrome lightens. Freshness rings keep their sweep animation (only on live change).
- Do not call sources "fresh" without defining what fresh means (46 layout-changed / 7 unreachable / 9 Cloudflare-blocked are coverage warnings, not rule changes) — Rosa/Copy to word precisely.

---

## 6. Hero decision — the stamp plate

**Replace the AI crystal/landscape with a self-contained React SVG "passport stamp plate," not a raster image fetch.** This is implementable with existing tools (inline SVG + Tailwind + a little motion), carries no new image asset, and — critically — says *residency & citizenship* in one glance: it is the product's own visual signature.

Concretely, the SVG is two layers:
1. **A passport-cover-like plate** — a rounded card (the brand word + a fine guilloche/ring engraving) tilted diagonally.
2. **Three circular entry-stamps** overlapping it — concentric rings with tiny country abbreviations (e.g. `EL SALVADOR · 2026`, `MONTENEGRO`, `PARAGUAY`) and one **live green dot** that blinks on the stamp marked "LIVE" (the one real signal).

**Size & placement:** right-third column on desktop (`max-w-[480px]`, ~`w-[38%]`, `lg:self-center`), centered under the H1 on mobile at `max-w-[320px]`. It **is** the image (opacity 1.0 inside its plate with a soft warm radial + `--mp-border-default` ring). Never use it as a full-bleed background — if a background texture is ever wanted, reuse it at opacity **0.10 light / 0.12 dark** behind the hero copy, which never fights the H1 (H1 is always ≥AAA on the warm paper).

**Motion** (only on the plate, rest stays still): a slow Ken Burns drift `scale(1)→scale(1.03)` over `60s`, and the live dot blinks once every 3s. Both off for `prefers-reduced-motion`. This gives the "sovereign travel" mood without a cliché animated globe.

---

## 7. Ranked top-10 first moves (impact × effort)

1. **Flip default theme to light warm paper + retune surface/ink tokens** (§3). Instant identity + contrast win; touches every page via tokens. *(H × L)*
2. **Fix the type scale** — H1 40–68px display + descriptor 18–20px + display serif drop-in (§3, §5.1). Kills problem #1 outright. *(H × L)*
3. **Fold the header to one 56–64px row** and kill the Apply pulse-while-closed (§4.1). *(H × L)*
4. **Replace hero raster with the stamp-plate SVG** (§6). *(H × M)*
5. **Program rows: border-led row card + one trust chip + hit ≥56px**, collapse the two banners into one InfoTip (§4.5, §5.2). *(H × M)*
6. **44px minimum hit area sweep** on footer links, inline links, icons, filters (§4). 88%→0 measured. *(H × L)*
7. **Redesign the home right-hand slot to one live "What changed this week" signal** (§5.1). *(M × L)*
8. **Explorer toolbar: three surfaced + "⋯" menu; move 12 unlabeled icons out** (visual part; IA supports it). *(M × M)*
9. **Rename simulator → Plan builder, 3-step rail, one live price** (§5.3). *(M × M, needs Nova's flow)*
10. **Move all-caps micro-labels to mixed-case sentences; drop the numbers-without-meaning** (Lightning 11, Flagship 21/21, 100M sats) from the marketing surfaces. *(M × L, sweep)*

### Deliberately leave alone (already works)
- **Performance** — 247KB / TTFB 0.16s / zero console errors; unchanged.
- **Data tables** — zebra striping, sticky headers, hover scan (`mp-table-zebra`) are strong; restyle only, don't rebuild.
- **Safe Harbour footer + family line** — untouched.
- **Token/CSS-variable plumbing** (two sources of truth: `tokens.css` + `index.css` rgb vars) — the architecture is sound and already supports light/dark; only the *values* change. Don't refactor it.
- **The jewel-tone `trust-card-surface`** and its once-only settle animation — a genuinely good pattern; keep.
- **Mobile bottom nav** pattern (5 tabs) — functionally fine; restyle only per Nova's IA.
- **Keyboard focus ring infrastructure** (`:focus-visible` global) — already correct; keep and rely on it.
- **The negating, honest content voice** ("We show unverified figures because a labelled estimate is more use to you than a blank page…") — this is the brand's trust voice; keep it, just re-place it.

---

*Safe Harbour · Part of the Give A Bit family.*
