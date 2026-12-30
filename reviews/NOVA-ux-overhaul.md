# NOVA-UX-OVERHAUL — Information Architecture, Navigation, User Flows, Copy Hierarchy

**Author:** Nova (product/UX) · **Date:** 2026-12-29 · **Repo HEAD:** bd975ae8 · **Live build:** 2026.11.17-bd975ae
**Build target:** branch `overhaul/2026-12-29`, implemented by Mimi after this spec + `reviews/MIMI-visual-overhaul.md`.
**Scope boundary:** this spec owns *IA, nav, flows, primary CTA, copy hierarchy, trust narrative, measurement*. Mimi owns *visual system, typography, palette, motion, imagery, component look*. Where a number or a route is named here, it is the contract; where a look is implied (e.g. "chip") its styling is Mimi's to set.

---

## 0. Thesis (one paragraph)

MotoPass is not 25 tools. It is **one job: "put the best path to a second passport/residency in front of me, and let me prove it is real."** Every screen, label and CTA either advances that job (find → plan → verify) or gets out of the way. The loudest affordance on the site — a pulsing **Apply** button — currently dead-ends into "applications are closed". That single contradiction is what most damages the product: it tells an operator the whole platform is a broken promise. The overhaul makes the honest open action (compare, plan, verify) the primary CTA on every page, and demotes Apply to an honest, calmly-worded status page reachable only with context. Everything else is reduction: four top-level destinations, one focused country explorer, plain-language plan builder, and a trust narrative that states receipts instead of shouting about what is missing. No new backend. No new features. No claims the data cannot back.

---

## 1. Job-to-be-done + personas

**JTBD (the core):** *"Help me find and compare realistic residency/citizenship programs, model the total cost and timeline of stacking them, and confirm — at the level of a cited source and a Bitcoin timestamp — that the figures I am relying on are real."*

The ONE job each persona lands on:

| Persona | Who they are | One job → route |
|---|---|---|
| **A. Bitcoin sovereign mover** (primary) | A Bitcoin-holder who already runs self-custody, uses Nostr, values verifiability over convenience. Wants a clean second residency that accepts/accords Bitcoin without defending their wealth on paper. | **Build & compare a plan** → `/plan` (simulator + compare). Lands on Compare first, models a stack, needs figures to carry a source link and a stamped date. |
| **B. HNW second-passport shopper** (secondary) | A high-net-worth individual comparing investment-migration options (St Kitts, Portugal, UAE, Uruguay). Price/effort/time focused. Decides on **cost and timeline**. | **Find a country** → `/programs`. Filters by budget and timeline, opens program detail, exports the comparison so an advisor can review it. |
| **C. Curious researcher** (tertiary) | A journalist/LLM-adjacent visitor testing whether the site's "verified" claims hold. Reads methodology, checks dates, may never apply. | **Verify a claim** → `/proof`. Needs last-swept dates to be real and a clear sourced / not-traced distinction, plus a corrections log. |

Design rule that falls out: **A and B drive the nav and the empty states; C drives the trust framing. None of the three is served by a pulsing dead-end Apply button.**

---

## 2. Route inventory — every route → Keep / Merge / Hide / Kill

Semantics:
- **Keep** — first-class route AND primary chrome (top-level nav).
- **Merge** — stays routable, but the destination is folded into a top-level parent as a tab/sub-view and removed from top-level chrome.
- **Hide** — stays routable (deep links, SEO, inbound URLs still work) but is removed from ALL nav chrome; reachable only from a related surface (e.g. a program detail link).
- **Kill** — removed/redirected: a dead alias or a mechanism that must not exist.

| Route | Decision | Reason |
|---|---|---|
| `/` (home) | **Keep** | Brand + one-job landing. No top-level tab is active on it — it is the door, not a destination. |
| `/programs` | **Keep** | Top-level destination **1 (Programs)** — the country explorer, the product's heart. |
| `/simulator` | **Merge → `/plan`** | The plan builder. Becomes the core of Plan; rename "Plan builder", clear the jargon. |
| `/compare` | **Merge → `/plan`** | Side-by-side finance compare is a *view of the plan* (compare → model → save). Live as `/plan/compare`; no separate top-level item. |
| `/portfolio` | **Merge → `/plan`** | "Acquired programs" is a *saved plan state*. Reachable from Plan, not chrome. |
| `/proof` | **Keep** | Top-level destination **2 (Proof)** — the verify-everything surface (already a hub: trust/sources/vault/tools tabs). |
| `/trust` | **Merge → `/proof?tab=trust`** | Already absorbed as a Proof tab per `PROOF_TABS`. Deep link stays. |
| `/sources` | **Merge → `/proof?tab=sources`** | Source monitor is the "sources" tab. Deep link stays. |
| `/vault` | **Merge → `/proof?tab=vault`** | Timestamp vault is the "vault" tab. Deep link stays (Apply/Vault attachments use it). |
| `/tools` | **Merge → `/proof?tab=tools`** | Local BTC tools (hash/verify/receipt) are the "tools" tab. Deep link stays. |
| `/verify` | **Merge → `/proof?tab=tools`** | Standalone hash-verify is a Proof tool. Keep `/verify` deep link; remove from chrome. |
| `/tools/receipt` | **Hide** | Receipt deep link produced by tools; remove from chrome, keep routable. |
| `/btcmap` | **Hide** | Country-level Bitcoin merchant density is a *program-detail feature* ("Open BTC Map layer"), not a destination. Remove from More sheet; reach from a country's detail via `?program=`. |
| `/distressed` | **Hide** | Proof-gated distressed marketplace is a power user's secondary lane. Keep routable; surface from Proof/Plan as "Distressed deals" link only. |
| `/agents` | **Hide** | Liaison agents are a future/power surface. Reach from Plan/Proof footers; not a top-level destination. |
| `/blog` + `/blog/:slug` | **Hide** | Insights articles are peripheral. Reach from footer; not chrome. |
| `/apply` | **Keep (demoted)** | Honest pre-launch status page — keep the route, **remove from nav as a CTA** (see §5). Only reachable via a non-pulsing "Application status" link under More + home context (rename the "What applying involves" link, see §6). |
| `/thank-you` | **Keep** | Post-submit confirmation (when open). |
| `/apply/thank-you` | **Kill** | Duplicate alias of `/thank-you`. Point both to `/thank-you`; delete the alias. |
| `/register` | **Keep** | Account entry (Nostr npub). Header aside only, not a top-level destination. |
| `/dashboard` | **Keep** | Authenticated home. Reachable from header account control when logged in. |
| `/profile` | **Keep** | Documents registry. Reachable from account menu. |
| `/404` (`*`) | **Keep** | Not-found, with a program search. |

**Result — target topology: exactly 4 top-level destinations: `Programs · Plan · Proof · More`.** Everything is either one of these four, a sub-surface of them, or removed from chrome.

---

## 3. New sitemap + primary nav spec

### 3.1 Sitemap (4 top-level)

```
/
├── Programs        /programs                 ← the explorer (destination 1)
│     └─ program detail (modal/sheet)         ← Rome: all intel lives here
│          └─ Open BTC Map layer   /btcmap?program=id
├── Plan            /plan                     ← build & compare (destination 2)
│     ├─ Compare    /plan/compare             ← side-by-side (was /compare)
│     ├─ Simulator  /plan/stack               ← model a stack (was /simulator)
│     └─ My stack   /plan/portfolio           ← acquired (was /portfolio)
├── Proof           /proof                    ← verify everything (destination 3)
│     ├─ Trust      /proof?tab=trust          (was /trust)
│     ├─ Sources    /proof?tab=sources        (was /sources, /source-monitor)
│     ├─ Vault      /proof?tab=vault          (was /vault)
│     └─ Tools      /proof?tab=tools          (was /tools, /verify, /tools/receipt)
└── More  (sheet)   /more (no static route; a collection)
      ├─ Distressed /distressed
      ├─ Agents     /agents
      ├─ Insights   /blog
      └─ Application status /apply            ← honest, non-pulsing
Account (header, not a destination):
      ├─ Register (npub)  /register
      └─ Dashboard / Profile (when logged in) /dashboard · /profile
Footer (never a nav): Safe Harbour · family · verify-this-page · contact
```

### 3.2 Desktop primary nav — ONE row, four links

Replace `MAIN_NAV_ROUTES` (currently `Programs · Compare · Simulator · Proof · Apply`) with:

| Label | Route | Lights up (active) when pathname is… |
|---|---|---|
| **Programs** | `/programs` | `/programs`, `/programs?*`, `/btcmap` (detail-layer) |
| **Plan** | `/plan` | `/plan`, `/plan/compare`, `/plan/stack`, `/plan/portfolio`, `/simulator`, `/compare`, `/portfolio` (legacy deep links still mark Plan active) |
| **Proof** | `/proof` | `/proof?*`, `/trust`, `/sources`, `/vault`, `/tools`, `/tools/receipt`, `/verify` |
| **More** | opens sheet | `/distressed`, `/agents`, `/blog`, `/apply` (non-primary) |

Active matching already exists in `isNavActive(pathname, to, end)`; Plan/Proof should use `end=false` with the legacy-path OR list so old bookmarks keep the right tab lit.

**The desktop header becomes a single row:** logo · 4 links · live price chip · account (register/dashboard) · settings. **Apply is REMOVED from desktop nav entirely** — no orange pill on every page (see §5). `ApplyNavLink` is retired as a CTA; the `/apply` link moves to the More sheet as a quiet text row.

### 3.3 Mobile — bottom tabs + More sheet

Replace `MOBILE_TAB_ROUTES` + the hardcoded pulsing Apply tab with **four** tabs:

| Label | Route | Icon | Active |
|---|---|---|---|
| **Programs** | `/programs` | LayoutGrid | same as desktop Programs |
| **Plan** | `/plan` | SlidersHorizontal (retire ArrowLeftRight from tab) | `/plan*`, `/simulator`, `/compare`, `/portfolio` |
| **Proof** | `/proof` | ShieldCheck | `/proof?*`, `/trust`, `/sources`, `/vault`, `/tools`, `/verify` |
| **More** | (sheet) | MoreHorizontal | `/distressed`, `/agents`, `/blog`, `/apply` |

- **Apply tab is deleted.** The pulsing `apply-nav-tab-pulse` dies. Nothing pulses.
- **More sheet** reorders to: program search (keep — genuinely useful) → **the other three destinations' deep links** (Distressed, Agents, Insights, **Application status**) → settings.
- The GoToTiles in `MoreNavSheet` currently expose Simulator·BTC Map·Verify·Vault — **stop them from pointing at /simulator, /btcmap, /verify, /vault as separate "Go to" tiles** now that those are sub-surfaces. Replace tiles with: **Build a plan → `/plan`, Distressed deals → `/distressed`, Application status → `/apply`, Insights → `/blog`, Agents → `/agents`.** No route in More may advertise a surface that is a tab of Programs/Plan/Proof.

### 3.4 Route refactor note (implementation constraint)

`/plan` is a new container route; it renders `StackSimulatorPage`/`FinanceComparePage`/`PortfolioPage` under one Plan header with a shared "build a plan" stepper. To make Plan active for legacy deep links, `isNavActive` needs a small extension; the old routes stay registered (they are `Merge`/`Hide`, not `Kill`), so **no link breaks**.

---

## 4. Primary CTA strategy — one open action per page while applications are closed

**Rule:** while `applicationsOpen === false`, the single primary (orange, full-contrast) button on every page is an **open, non-dead-end action**. Apply is never the loudest thing.

| Page | Primary CTA | Exact label (replace current string) |
|---|---|---|
| Home `/` | Compare | `pitch.cta` → **"Compare {count} programs"** *(current value is already this; keep it — it is the right label)* |
| Programs `/programs` | Open a country | "Compare programs side-by-side" → route to `/plan/compare` (secondary on the page; primary is the country row itself) |
| Plan `/plan` | Build a stack | "Pick 2–3 programs" → keeps focus in-page |
| Proof `/proof` | Verify a source | "Check a source link" / "Explore the vault" (per tab) |
| Apply `/apply` | Status, not CTA | **Primary on this page is "Compare programs" (goes to `/plan`), secondary is "See what applies to get there"** |
| Global (desktop + mobile) | Get updates | retired Apply pill replaced by **"Get notified"** → `/register` (Nostr npub, no email). Label verbatim: **"Get notified when applications open"** (compact mobile: "Get notified"). |

**Exact wording changes:**
- `nav.apply` ("Apply") — **no longer used as a CTA label anywhere.**
- `pitch.start.applyCta` ("What applying involves") → **"Application status"** — it stays an honest route to `/apply` but reads as status, not as a call to act.
- Footer "Not accepting applications yet" → folded into the `/apply` page itself; footer shows only "Applications currently closed — stay updated" linking to `/register`.
- `apply.closed.title` stays honest but quiet: **"Applications are closed" → "Applications open later — you can prep now"** with subcopy: "We're not accepting applications yet. You can already compare programs, model a stack, and verify every figure — and get notified the moment the form opens." (No meta-commentary like the current self-referential "This page is honest about that…" phrasing; see §8.)

**Why this works:** a Bitcoin sovereign mover (persona A) who came to plan, and a HNW shopper (persona B) who came to compare, both get their one open action on every screen. The only visitor who needs `/apply` is someone already committed — and for them the honest status + a "notify me" escape is the most respectful answer, not a pulsing dead end.

---

## 5. Three core flows — step-by-step screens

Format: **screen → primary action → next screen**, with empty / error / success states. These are the three user paths every other page must not interrupt.

### Flow A — Find a country → open program detail (persona B, and entry to A)

1. **Land on `/programs`.** Page loads immediately to the explorer (see §7): sticky filter rail + result grid all above the fold. *Empty search?* The rail defaults to Region=All, 21 rows visible — there is no empty state at default; the only empty state is no-search-match after filters (see E1).
2. **Set a budget** (goal finder chip: "Under $100k", or the budget slider). Result count updates live ("**{count} programs match your filters**").
3. **Tap a country row/card** → opens the **country sheet** (`ProgramModal`) — this modal, not the page below it, is where every intel section now lives (government advice, source changes, law newspapers, days-in-country, Bitcoin payment, one route per country, gold standard, residency clocks — the essay that was on `/programs` moves here as tabs).
4. **Read the figures.** Each figure carries an inline trust chip: `✓ sourced` (green, links to the page + "Last checked <date>") or `○ not traced` (neutral, no source) — never an orange scare.
   - *Error: a source link is dead.* The chip flips to `○ source unreachable <date>` and links to the reviewed record; the figure is treated as not-traced. Never a red ringing alarm on the numbers screen.
   - *Success:* figure has `✓ sourced · page fetched <date> · stamped block <n>` → user can open the source or the Bitcoin proof in one tap.
5. **Primary next-step** on the sheet: "Add to my plan" → switches to the **Plan** context with this program pre-selected (see Flow B). Secondary: "Open on BTC Map".

### Flow B — Build & compare a plan (persona A, primary)

1. **Land on `/plan`.** Renamed from Simulator; header reads "**Plan builder**" (kill "Jurisdictional stacking"). A guided 3-step caption above the work area: *Pick programs → See total cost & time → Save or share.*
2. **Choose programs.** Empty state (*first-time user, nothing selected*): a friendly panel — "Start with a demo — *Budget starter* (El Salvador, CAR, Georgia) / *Fastest passports* / *Max sovereignty*" — plus the picker. The demo-chip label bug is fixed: **no truncated "El S…"; full text, 2-line chips.** Replace the dead "0 / — / 0 of 0 programs have a cost on file" with a plain empty line: "**No programs in your plan yet** — add 2–3 from Programs, or start with a demo."
3. **See the metrics.** Displayed immediately on selection:
   - Total investment (USD + sats, live price — **no stale red anchor**; §8).
   - Total timeline months.
   - Stack mix (high/medium/low synergy), spelled out, not "value forks".
   - *Missing data state:* where a figure is not on file, show "**—**" and "not on file" only where relevant, never a red expiry warning.
   - *Error (data failed to load):* "Couldn't load program data — retry" with `common.retry`; the page never renders a fabricated total.
4. **Compare (optional but supported).** Switch to `Plan > Compare` with the selected programs; side-by-side ≥2.
5. **Name & save / share.** Primary button "Save plan" → success toast "Plan saved"; share → "Copy plan summary" (markdown) → "Copied". Success screen keeps a link back to "Compare again".

### Flow C — Verify a claim on `/proof` (persona C, and the trust backstop for A & B)

1. **Land on `/proof` (one H1).** Top strip = **live status card**: `Last sweep <real date> · {live}/{total} source URLs live · {changed} changed this week · {dead} unreachable`. No hardcoded "checked 2026-11-15" text — the pipeline must supply the real date (§8).
2. **Pick the verify surface** from tabs: Sources / Vault / Tools.
3. **Verify a claim.** 
   - *Sources tab:* filter sources OK / Changed / Unreachable; open a source, read "Last fetched <date>", see any rule-change note.
   - *Vault tab:* paste a hash or open a program proof → "Verify on Satohash" opens the external receipt; if a `.ots` is provided, validate locally.
   - *Empty:* before any proof is loaded, "**No proofs on this device yet** — upload a `.ots` file or open a program's stamped record."
   - *Error:* "Satohash is unreachable right now — the local check passed, confirm on chain later." (Calm, not alarming.)
   - *Success:* green `✓ verified — Bitcoin block <n>` with a timestamped date. This is the trust payoff.
4. **Output:** a copyable/verifiable receipt (hash + block + Satohash URL). The corrections log (already on `/proof`) stays below the tabs.

---

## 6. Home page — section-by-section rewrite (BEFORE → AFTER)

Current `/` (PitchPage) already follows a sound arc and partly pre-fixes the vision; the changes are **cutting the duplicate + the dead Apply + the filler, and tightening copy**. Use the real current strings below.

**Section 1 — Hero**
- BEFORE: stat strip `pitch.hero.statLabel.*` (corpus/flagship/lightning/anchor) **plus** an `EvolvingPitchRotator` that shows "Bitcoin is the speed./value./sovereignty." — two overlapping live signals, the tagline echoing the pitch page.
- AFTER: **one headline, one CTA, one honest live line.** H1 `pitch.h1` (current: "Compare residency and citizenship programs") stays — it *is* the job. Sub `pitch.sub` (current: "{count} programs side by side, with each figure marked as traced …") stays — it already frames trust correctly. Remove the rotator taglines (`pitch.tagline*`) from the hero; they belong on /plan copy, if at all. Single primary CTA: `pitch.cta` → "Compare {count} programs". Under it, one honest status strip in place of the redundant stat grid: "**{count} countries · {sources} official sources · last sweep <real date> · stamped on Bitcoin**". Keep `BtcPriceTicker` + `pitch.researchDate` (real dates).

**Section 2 — "Why trust it"**
- BEFORE: `pitch.trust.eyebrow` "Why trust it", three promise cards → all link to **the same** `/proof` (different tabs), then an `IntelWatchStrip` "ticker" — so section 2 and the hero status strip carry overlapping claims.
- AFTER: collapse to **one promise line** + **one proof-you-can-touch panel.** Headline `pitch.trust.title` → **"Every figure says whether it has a source"** (current) is good; keep. Body `pitch.trust.sub` (current: "Every figure here either links to the official page it came from, or says plainly that it has not been traced yet.") — **keep verbatim; this is the honest trust narrative.** Replace the *three cards* with **one live "What changed this week" panel** driven by real pipeline data (sources changed / dead), so "trust" is a live artifact, not a trio of promises. Remove the redundant `IntelWatchStrip` (its data now feeds the panel).

**Section 3 — "How it works"** (persona A & B)
- BEFORE: three steps **Compare / Model your plan / Register interest** where step 3 ("Register interest") routes to `/apply` — a dead end.
- AFTER: three steps **Explore → Plan → Verify**, all open, no dead ends:
  - Step 1 (Explore): `pitch.steps.compare.title` "Compare" → keep; CTA "Open the program list" → `/programs`. ✓
  - Step 2 (Plan): `pitch.steps.model.title` "Model your plan" → keep; CTA "Open the simulator" → **`/plan`** (renamed destination).
  - Step 3 (Verify): **rename step from "Register interest" to "Verify every claim"**, body: "Every figure cites an official page or says plainly it hasn't been traced; records are stamped on Bitcoin." CTA "Open the proof page" → `/proof`. (Persona C's natural entry point.)

**Section 4 — "What's inside"**
- BEFORE: `pitch.browse.eyebrow` "What's inside", `PitchTrustedStrip` grid of all programs + a "See all {count}" button.
- AFTER: keep the strip (it is the real catalogue, good), tighten the CTA label remains "See all {count}". **Add one "Start with a country" quick-pick row** (6 chips: Uruguay, Portugal, UAE, El Salvador, Georgia, St Kitts) that deep-links to `/programs?program=<id>` → opens the country sheet. Turns the sticky catalogue into an entry point.

**Section 5 — "Start with the data" (the old Apply band)**
- BEFORE: `pitch.start.title` "Start with the data", body, **amber "Applications are closed" note**, and THREE CTAs: primary "Compare {count} programs", secondary `pitch.start.applyCta` "What applying involves" → `/apply`, tertiary "How verification works" → `/proof`. (One of three is a dead end, and the amber banner is a scare strip.)
- AFTER: **single primary CTA** "Compare {count} programs" → `/programs`. **One quiet status line instead of the amber block:** "Applications open later — **Get notified** when the form opens" (→ `/register`). No dead-end Apply button, no warning banner. `/apply` is reachable via the More sheet + footer only.

---

## 7. Programs page — from a 30,164px mobile essay to a focused explorer

### 7.1 The problem (measured)
Current render order on `/programs` (ProgramsPage): PageHeader + **7–8 icon-only toolbar buttons** (table/card, density, share, export filtered, export all, import, add) → `UnverifiedNote` (orange) → `ProgramsOnboarding` ("READING THE BADGES") → `GoalFinder` → `SelectionBoard` → `AdvisoryBoard` (gov advice) → `ChangeBellPanel` (source changes) → `RuleSentenceStrip` (law newspapers) → `GazetteStrip` → `PresenceDays` (days-in-country) → `FeeInvoicePanel` (Bitcoin payment) → `RouteMixer` (one route/country) → `GoldStandardSpotlight` → `ProgramsComplianceStrip` (residency clocks) → `IntelWatchStrip` (watch feed) → then — *finally* — the filter rail + grid. ~30,000px of essay before the actual tool.

### 7.2 The fix — explorer-first
1. **Reorder: the grid IS the page.** First section after a compact header = filter rail + result grid. Every intel pane below moves into the country sheet (see 7.3).
2. **Header toolbar → one "⋯" menu.** The 7 icon buttons collapse into a single labeled "Tools" menu (Share link, Export JSON, Import JSON, Add program, Table/Card toggle). Toggle buttons get a visible label, not title-only 32px icons. This kills problem #4.
3. **Trust chip per row** replaces the orange `UnverifiedNote` banner and the "READING THE BADGES" onboarding wall: each row shows one small chip — `✓ sourced` or `○ not traced`. One legend line, collapsible, under the header (see §8 microcopy).
4. **Filter order & defaults (new):** Region → Budget (goal-finder chips incl. Under $100k) → Timeline → Goal (Residency/Citizenship/Fastest) → Bitcoin-friendliness → Sovereignty. **Default:** Region All, no presets → 21 rows visible. Advanced filters (min/max sovereignty, investment ranges, crypto score) stay behind "More filters" — already present, keep collapsed by default.
5. **Result density:** the 21 rows must be scannable in one viewport — compact table default on desktop, cards on mobile. Result-count line always present ("{count} programs match your filters", real string).
6. **Empty state** (only when a filter yields 0): "No programs match — widen budget/timeline or clear filters" + the preset chips (current `programs.emptySuggest` / `programs.noMatch` — rewrite the sub to name the fix, not "Try a quick filter").

### 7.3 Where the intel sections move (implementation)
All the essay panes become **tabs in the country sheet** (`ProgramModal`, which already has tabs Overview/Pathways/Finance/Bitcoin/Critical/Legal/Intel/Paige/Evidence/Sources). Map:
- `AdvisoryBoard` (gov advice) → sheet tab **Intel > What the government tells its citizens**
- `ChangeBellPanel` (source changes) → **Evidence > Recent changes** (tied to the program's watched sources)
- `RuleSentenceStrip` / `GazetteStrip` (law newspapers) → **Intel > Law & watch feed**
- `PresenceDays` (days-in-country) → **Overview / Pathways** (a field, not a section)
- `FeeInvoicePanel` (Bitcoin payment) → **Bitcoin > What you can pay in**
- `RouteMixer` (one route per country) → **Pathways** (already there)
- `GoldStandardSpotlight` → **Intel > Flagship programs** (related-country card)
- `ProgramsComplianceStrip` (residency clocks) → **Overview > Timeline** (a small visual, not a wall)
- `IntelWatchStrip` (watch feed) stays **only as a compact single-strip** at the very bottom of `/programs` (cross-country change feed) and inside `/proof`; on `/programs` it renders **after** the grid, collapsible, never mid-page.

**Effect:** `/programs` drops from ~30k to <5k px mobile; the country sheet becomes rich but on-demand. Nothing is deleted — all intel is reachable, just not stranded between the user and the tool.

---

## 8. Trust narrative rules + exact microcopy

**Rules (write decisions):**
1. **State receipts, never deficiencies.** Do not lead with "unverified". Lead with what a figure *has*: a source link and a fetch date, or a stamp and a block. "Not traced" is a neutral second state, not a warning.
2. **One date per figure, sourced.** There is a *fetch date* (we opened the page) and a *stamp date* (Bitcoin anchor). Never conflate them; never hardcode either (see data reality note below). A live, honest date beats a stale-but-pretty one.
3. **Orange is reserved for action and true danger.** A stale figure is a neutral `○ not traced <date>` state, not a red `refresh due` alarm. Red/orange is for genuine blockers only (e.g. "Satohash unreachable", "source link dead").
4. **No meta-commentary about the page.** Strings that talk about being honest ("This page is honest about that rather than showing a form that goes nowhere") are removed. Show the honest state; do not narrate the courage of showing it.
5. **Badges must not overclaim.** A Bitcoin stamp proves the *record hasn't changed since stamping* — it does *not* vouch the figures are right. One sentence says this everywhere a proof badge appears (current `vault.tip.badgeVerified` / `PitchTrust` already say it well — re-use, don't re-litigate).

**Data reality (must-fix, non-negotiable):** live intel.json is dated **2026-11-13**, source-monitor **2026-11-11**, yet copy says "checked 2026-11-15" and "swept 08:08 PM UTC daily". After Kimi restores the daily-intel merge pipeline (PR #48), **every "last sweep / last checked" string must render the real pipeline date**, never a hardcoded constant, and must say plainly what "fresh" measures (page fetched & compared) vs "traced" (quote read). Never call a 46-day-old snapshot "fresh".

**Exact microcopy:**

Badge legend (replaces "READING THE BADGES" wall; one collapsible line):
> **Sourced** — links to the official page the figure came from, and shows when we last opened it. · **Not traced** — we hold it on file but haven't matched it to a cited page yet; treat it as unconfirmed. · **Stamped** — a Bitcoin timestamp proving this record hasn't changed since it was written (not that the figures are right). · **Last sweep** — when we last fetched the source pages and compared them.

Empty / unverified states:
- Figure with no source: `○ not traced · <no date>` (neutral).
- Dead source link: `○ not traced · source unreachable <date>` (neutral text, links to reviewed record).
- Data year+ stale (post-pipeline): `⚠ page last fetched <date> — confirm current rules before relying on it` (amber *only* here, and never on the metrics panel of /plan).
- Vault before any proof: "No proofs on this device yet — upload a `.ots` file or open a program's stamped record."

**No scaring:** the word "unverified" is dropped from hero/subtitle leads; a count is given instead: "**{traced} of {shown} figures cite a source**" (existing `/proof` coverage line) is the honest normal, not a warning.

---

## 9. Measurement plan — Umami events (cookie-less, on motopass.giveabit.io)

Add via `umami.track(name, { data })`. 6–8 events, each with a success signal that closes the funnel:

| # | Event name | Where fired | Success signal |
|---|---|---|---|
| 1 | `program_search_started` | `/programs` — first keystroke in search, or first goal-finder chip click, per session | high fraction that then fire `program_open` |
| 2 | `program_open` | country sheet opens (row/card/quick-pick/details link) | the primary funnel top; watch program→plan |
| 3 | `program_add_to_plan` | "Add to my plan" on the sheet | opens `/plan` with program preloaded → `plan_saved` |
| 4 | `plan_compare_started` | Plan/Compare with ≥2 programs selected | ≥2 programs → `plan_saved` |
| 5 | `plan_saved` | Plan stack saved/named | the money-moment; then `plan_shared` |
| 6 | `plan_shared` | "Copy plan summary" / share | proves export/advisor use case (persona B) |
| 7 | `proof_verify_used` | any Proof tab verification action (open source / vault verify / tools hash) | `proof_verify_ok` reachable; also surfaces dead/rot |
| 8 | `apply_status_viewed` | `/apply` loads AND `get_notified_click` for "Get notified" | **pre-launch: low apply views, but notify-rate>0** = healthy pipeline; post-launch: high apply views + form start |

Success dashboard read (after a week): **search→open→add-to-plan→save→share** conversion rates by persona; Proof verify-rate as the trust health proxy; Apply view rate as the closed-door honesty check (it should be low while closed and event 8's notify-rate should climb).

---

## 10. Ranked top-10 UX moves (impact × effort) + leave-alone list

Ranked by impact (user-facing value) ÷ effort (in this existing React/Tailwind app):

| # | Move | Impact | Effort | Why now |
|---|---|---|---|---|
| 1 | **Kill the pulsing Apply CTA / demote Apply** (nav + home + mobile tab) | ★★★★★ | low | Fixes the loudest dead-end; instant trust recovery. |
| 2 | **Collapse Programs toolbar to one "⋯" menu + explorer-first order** (grid before intel) | ★★★★★ | medium | −25k px on mobile; un-hides the actual tool. |
| 3 | **4-top-level nav** (Programs·Plan·Proof·More), Apply out of chrome | ★★★★★ | medium | Users finally know what the product is for. |
| 4 | **Move Programs intel panes into the country sheet** as tabs | ★★★★★ | medium | Same data, on-demand; the explorer becomes scannable. |
| 5 | **Trust copy reset** (state receipts, drop "unverified" leads, real sweep date, `○ not traced` chip per row) | ★★★★☆ | low | Honest without scaring; believable "this updates itself". |
| 6 | **Simulator → Plan builder** (plain-language stepper, kill jargon, real empty state, no stale red anchor) | ★★★★☆ | medium | Persona A's core action made consumable. |
| 7 | **Home section fix** (cut duplicate live strip, dead Apply, filler taglines; add quick-pick chips) | ★★★★☆ | low | One job per screen; clear single CTA. |
| 8 | **`/plan` container** merging compare/simulator/portfolio with shared header + builder step | ★★★☆☆ | medium | Concretises "Plan" destination; unblocks 3. |
| 9 | **Proof one-H1 dashboard** (single live status card; keep tabs) | ★★★☆☆ | low | Where C trusts; removes double-H1 and repetitive leads. |
| 10 | **Umami event instrumentation + funnel dashboard** | ★★★★☆ | low | Turns every later call into a measured decision. |

**Leave-alone list (do NOT touch — changing these would break working mechanisms or reduce trust):**
- The lazy-route + `RouteSuspense` load-skeleton system (batch + bundle-slim perf work — keep, do not eager-load).
- The `Proof` hub tab pattern (`PROOF_TABS`: trust/sources/vault/tools) — already the right shape; only its copy/visuals change.
- Satohash / OpenTimestamps / Vault stamp mechanics and their privacy model (hash-only, file never leaves device).
- Nostr npub registration (no email account) — the identity promise.
- The corrections log on `/proof` — a flagship honesty surface, do not bury or delete.
- Cookie-less Umami (no GDPR creep) — only add events per §9.
- i18n architecture (9 non-en locales) — copy changes must be landed with keys, not hardcoded English.
- The dual USD/BTC price display via `BtcDualPrice`/`BtcPriceTicker` — keep live-price convention everywhere.
- Dark mode toggle, keyboard shortcuts, breadcrumbs, back-to-top, focus-trap on sheet — polish pieces that already work.
- The technical pipeline fixes themselves (PR #48 daily-intel merge) — Kimi's lane; this spec only depends on real dates flowing through.

---

## 11. Handoff to implementer (Mimi)

- **Do:** implement §3 nav spec, §4 CTA, §5 flows, §6 home rewrite, §7 Programs explorer cut + intel-to-sheet, §8 copy & badge legend, §9 Umami events, §10 items 1–9 (all in the existing React + react-router + Tailwind app; no backend). Add new i18n keys for every new string so 9 locales resolve to English gracefully.
- **Do not:** change Satohash/Vault/Nostr mechanics, eager-load lazy routes, remove the corrections log, hardcode dates, or add features beyond this spec.
- **Watch for hotspot colliding with parallel work:** `src/i18n/locales/*` and `src/i18n/translations.ts` will be touched by copy changes; `src/components/nav/*` and `src/lib/navRoutes.ts` are the nav surface. Coordinate with any other feature card touching these files.
- **Contract for done:** `reviews/NOVA-ux-overhaul.md` items marked in this spec are verifiable in the live DOM: 4 top-level nav items, no pulsing Apply, Programs loads grid-first under 5k px mobile, `/apply` reads calm/status, real (non-hardcoded) sweep dates, `plan`/`proof` active states correct on legacy deep links, Umami events firing.

*Safe Harbour · Part of the Give A Bit family · This file is a spec for implementation, not a statement of completed product — it must not be treated as a launch claim itself.*
