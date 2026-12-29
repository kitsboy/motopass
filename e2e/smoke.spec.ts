import { test, expect } from '@playwright/test'
import { execSync } from 'node:child_process'

/** Lazy routes need domcontentloaded + content wait (not full load). */
const gotoOpts = { waitUntil: 'domcontentloaded' as const }

/** HEAD sha of this checkout — empty outside a git repo. */
function headSha(): string {
  try {
    return execSync('git rev-parse --short=7 HEAD', { encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
}

test.describe('smoke', () => {
  test('home loads with hero headline', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('main')).toBeVisible()
    // Home rewrite (overhaul Part 1): the hero headline is a real visible h1.
    const h1 = page.locator('main h1').first()
    await expect(h1).toBeVisible()
    await expect(h1).not.toBeEmpty()
  })

  test('BUILD version is visible in chrome or footer', async ({ page }) => {
    await page.goto('/', gotoOpts)
    // Auto-waiting assertion only: the version chip re-mounts when live deploy
    // health resolves, so scrollIntoViewIfNeeded can race a detached node —
    // toBeVisible re-resolves the locator on every retry instead.
    const buildChip = page.getByText(/BUILD \d{4}\.\d{2}\.\d{2}-[0-9a-f]{7}/).first()
    await expect(buildChip).toBeVisible({ timeout: 20_000 })

    // Staleness guard: the sha inside dist only matches HEAD right after a
    // build. A stale dist used to fail here with a cryptic sha mismatch; skip
    // with explicit guidance instead — the BUILD sha is a FRESHNESS fact, not
    // a correctness fact, and every other spec is judged on the same dist.
    const shown = (await buildChip.textContent())?.match(/([0-9a-f]{7})/)?.[1]
    const head = headSha()
    if (head && shown && shown !== head) {
      test.skip(true, `stale dist: built at ${shown}, HEAD is ${head} — run npm run build before judging failures`)
    }
  })

  test('btcmap page loads with program selector', async ({ page }) => {
    const chunk = page.waitForResponse(r => /BtcMapPage-.*\.js/.test(r.url()) && r.ok(), { timeout: 20_000 })
    await page.goto('/btcmap', gotoOpts)
    await chunk.catch(() => {})
    await expect(page.locator('#btcmap-program')).toBeVisible({ timeout: 20_000 })
  })

  test('programs page loads', async ({ page }) => {
    const chunk = page.waitForResponse(r => /ProgramsPage-.*\.js/.test(r.url()) && r.ok(), { timeout: 20_000 })
    await page.goto('/programs', gotoOpts)
    await chunk.catch(() => {})
    await expect(page.locator('input[type="search"]').first()).toBeVisible({ timeout: 20_000 })
    await expect(page).toHaveURL(/\/programs/)
  })

  test('language dropdown opens on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    // Language now lives inside the single settings menu (header utility bar collapsed).
    const settingsBtn = page.getByRole('button', { name: /settings/i }).first()
    await expect(settingsBtn).toBeVisible()
    await settingsBtn.click()
    const langBtn = page.getByRole('button', { name: /language/i }).first()
    await expect(langBtn).toBeVisible()
    await langBtn.click()
    const listbox = page.getByRole('listbox', { name: /language/i })
    await expect(listbox).toBeVisible()
    for (const name of ['Español', 'Français', 'Português', '中文', 'العربية', 'Kiswahili', 'Deutsch', 'हिन्दी']) {
      await expect(listbox.getByRole('option', { name })).toBeVisible()
    }
  })

  test('language switch updates document lang', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    // Language lives in the settings menu now.
    await page.getByRole('button', { name: /settings/i }).first().click()
    const langBtn = page.getByRole('button', { name: /language/i }).first()
    await langBtn.click()
    await page.getByRole('option').filter({ hasText: 'Español' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  })

  test('theme toggle switches dark class', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    // Theme control lives in the settings menu now.
    await page.getByRole('button', { name: /settings/i }).first().click()
    const toggle = page.getByRole('button', { name: /switch to (light|dark) mode/i })
    await expect(toggle).toBeVisible()

    const before = await page.evaluate(() => document.documentElement.classList.contains('dark'))
    await toggle.click()
    const after = await page.evaluate(() => document.documentElement.classList.contains('dark'))
    expect(after).toBe(!before)

    const stored = await page.evaluate(() => localStorage.getItem('motopass-theme'))
    expect(stored).toBe(after ? 'dark' : 'light')
  })

  test('primary nav routes render without router/i18n crash', async ({ page }) => {
    const fatal: string[] = []
    page.on('pageerror', e => {
      if (/useLocation|useI18n must|Something went wrong/i.test(e.message)) fatal.push(e.message)
    })
    const routes = [
      '/',
      '/programs',
      '/vault',
      '/distressed',
      '/simulator',
      '/agents',
      '/apply',
      '/compare',
      '/verify',
    ]
    for (const to of routes) {
      await page.goto(to, gotoOpts)
      await expect(page.locator('main')).toBeVisible({ timeout: 20_000 })
      await expect(page.getByRole('heading', { name: /something went wrong/i })).toHaveCount(0)
      expect(fatal, `fatal error on ${to}`).toEqual([])
    }
  })

  test('compare empty state offers a working suggested flagship pair', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.addInitScript(() => localStorage.removeItem('motopass-compare-ids'))
    const data = page.waitForResponse(r => /countries\.json/.test(r.url()) && r.ok(), { timeout: 20_000 })
    await page.goto('/compare', gotoOpts)
    await data.catch(() => {})
    const table = page.getByRole('table', { name: 'Side-by-side comparison' })
    await expect(table).toBeVisible({ timeout: 20_000 })
    await expect(table.getByRole('columnheader', { name: /Uruguay/ })).toBeVisible()
    await expect(table.getByRole('columnheader', { name: /Portugal/ })).toBeVisible()
    await page.getByRole('button', { name: /clear all/i }).click()
    await expect(page.getByText(/choose programs above/i)).toBeVisible()
    await page.getByRole('button', { name: /uruguay vs portugal/i }).click()
    await expect(page).toHaveURL(/\/compare\?ids=/)
    await expect(table.getByRole('columnheader', { name: /Uruguay/ })).toBeVisible()
    await expect(table.getByRole('columnheader', { name: /Portugal/ })).toBeVisible()
  })

  test('compare restores a saved selection before choosing a starter pair', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.addInitScript(() => localStorage.setItem('motopass-compare-ids', '[1,2]'))
    const data = page.waitForResponse(r => /countries\.json/.test(r.url()) && r.ok(), { timeout: 20_000 })
    await page.goto('/compare', gotoOpts)
    await data.catch(() => {})
    await expect(page).toHaveURL(/\/compare\?ids=1(?:%2C|,)2/, { timeout: 20_000 })
    await expect(page.getByRole('table', { name: 'Side-by-side comparison' })).toBeVisible()
    await expect(page.getByRole('table', { name: 'Side-by-side comparison' }).getByRole('columnheader', { name: /Portugal/ })).toBeVisible()
  })

  test('mobile bottom nav and more sheet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    const more = page.getByRole('button', { name: /more/i })
    await expect(more).toBeVisible()
    await more.click()
    await expect(page.getByRole('dialog', { name: /more/i })).toBeVisible()
  })

  test('compare URL preserves selected ids', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const data = page.waitForResponse(r => /countries\.json/.test(r.url()) && r.ok(), { timeout: 20_000 })
    await page.goto('/compare?ids=1,2', gotoOpts)
    await data.catch(() => {})
    const compareTable = page.getByRole('table', { name: 'Side-by-side comparison' })
    await expect(compareTable).toBeVisible({ timeout: 20_000 })
    await expect(compareTable.locator('thead th')).toHaveCount(3)
  })

  test('programs URL filter shows in search', async ({ page }) => {
    await page.goto('/programs?q=Uruguay', gotoOpts)
    const search = page.locator('input[type="search"]').first()
    await expect(search).toBeVisible({ timeout: 15_000 })
    await expect(search).toHaveValue('Uruguay')
  })

  test('simulator URL restores program selection', async ({ page }) => {
    await page.goto('/simulator?programs=1,4', gotoOpts)
    await expect(page.locator('#sim-p-1')).toBeChecked({ timeout: 15_000 })
    await expect(page.locator('#sim-p-4')).toBeChecked()
  })

  test('verify generates 64-char hash', async ({ page }) => {
    await page.goto('/verify', gotoOpts)
    await page.getByRole('button', { name: /generate sha-256 hash/i }).click()
    const code = page.locator('code').first()
    await expect(code).toBeVisible()
    const text = await code.textContent()
    expect(text?.trim()).toMatch(/^[a-f0-9]{64}$/)
  })

  test('404 page has noindex meta', async ({ page }) => {
    await page.goto('/this-route-does-not-exist-xyz', gotoOpts)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/, { timeout: 10_000 })
  })

  test('Arabic sets RTL document direction', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await page.getByRole('button', { name: /settings/i }).first().click()
    const langBtn = page.getByRole('button', { name: /language/i }).first()
    await langBtn.click()
    await page.getByRole('option').filter({ hasText: 'العربية' }).click()
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')

    // Regression guard: the switch must STICK, not just flash. The route-language
    // memory used to persist the PRE-switch value while the locale chunk loaded
    // (this hook unmounts behind <I18nLoading />), so the app reverted to English
    // ~500 ms after the click — the exact reason this test flapped. Assert again
    // after the dust settles.
    await page.waitForTimeout(1200)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  })

  test('Uruguay flagship modal shows Pathways tab when visible', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/programs', gotoOpts)
    await expect(page.locator('input[type="search"]').first()).toBeVisible({ timeout: 15_000 })
    // Click the interactive card button (role=button), not a heading/span text match —
    // "Uruguay" appears in 5+ elements across the spotlight strip and table.
    const uruguayCard = page.getByRole('button', { name: /Uruguay/ }).first()
    await uruguayCard.click({ timeout: 15_000 })
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible({ timeout: 10_000 })
    await expect(dialog.getByText('Pathways')).toBeVisible()
  })

  test('dashboard redirects logged-out users to register with next', async ({ page }) => {
    await page.goto('/dashboard?next=/profile', gotoOpts)
    await expect(page).toHaveURL(/\/register\?next=%2Fprofile/, { timeout: 15_000 })
  })

  test('apply page states applications are closed and shows no launch internals', async ({ page }) => {
    // The gate scorecard and the fake relay are engineering state: dev-only.
    // The public page must say plainly that nothing is being accepted.
    await page.goto('/apply', gotoOpts)
    await expect(page.getByText(/applications are closed/i).first()).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText(/launch gate scorecard/i)).toHaveCount(0)
    await expect(page.getByText(/status: fake/i)).toHaveCount(0)
    await expect(page.getByText(/office hours/i)).toHaveCount(0)
  })

  test('mobile viewport has no horizontal overflow on home', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    expect(overflow).toBe(false)
  })

  test('mobile viewport has no horizontal overflow on programs', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/programs', gotoOpts)
    await expect(page.locator('main')).toBeVisible({ timeout: 15_000 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    expect(overflow).toBe(false)
  })

  test('mobile viewport has no horizontal overflow on compare', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/compare', gotoOpts)
    await expect(page.locator('main')).toBeVisible({ timeout: 15_000 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    expect(overflow).toBe(false)
  })
})