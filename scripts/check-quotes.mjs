#!/usr/bin/env node
/**
 * Quote check: every claim must still be sayable by its own source.
 *
 * For each `claim_sources` entry in research/countries.json, open the URL in a
 * real browser (government portals are often JS-only or bot-gated, and a plain
 * fetch would fail them for the wrong reason), read the rendered text, and
 * check the quoted words are still on the page.
 *
 * A quote that has drifted off the page is worse than no source at all: it
 * looks like evidence. This fails the build.
 *
 *   node scripts/check-quotes.mjs            # check all
 *   node scripts/check-quotes.mjs --fix-miss # only print misses, no exit code
 */
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
// The matcher has its own tests (src/lib/quoteMatch.test.ts). The script must
// use that one, not a second copy that can drift.
import { normaliseText, quoteOnPage } from './lib/quote-match.mjs'

const ROOT = new URL('..', import.meta.url).pathname
const corpus = JSON.parse(fs.readFileSync(`${ROOT}research/countries.json`, 'utf8'))

const normalise = normaliseText

// A Cloudflare 5xx (520, 521, …) "unknown error" page or a bot / WAF challenge
// is NOT page content: it is the host refusing the headless browser. Treating
// it as content would report a bot-wall as a drifted quote — the opposite of
// what an evidence gate must do. The markers below were checked against the
// live Grenada page (curl, HTTP 200): none of them appear in real content, so
// they are safe to test for in the rendered text.
const WALL_RE =
  /web server is returning an unknown error|error code 52\d|error 52\d|origin web server|an unknown connection issue between cloudflare|cannot? be displayed|what happened\??|just a moment|cf-challenge|cf_chl|checking you'?re not a bot|verifying you are human|ddos protection|enable javascript (?:and cookies|to view)|radware error page|request (?:rejected|was )by the security|attention required/i

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const flexible = quote =>
  new RegExp(escapeRe(normalise(quote)).replace(/[-\s]+/g, '[-\\s]+').replace(/\\\./g, '\\.?'), 'i')

const claims = []
for (const program of corpus.programs ?? corpus) {
  for (const [path, src] of Object.entries(program.claim_sources ?? {})) {
    if (!src?.url || !src?.quote) continue
    claims.push({ name: program.name, path, url: src.url, quote: src.quote, fetched: src.fetched })
  }
}

/**
 * Some government hosts answer a headless browser with an empty response while
 * serving a normal client fine. Falling back to curl with a browser user-agent
 * separates "the host refuses headless Chrome" from "the quote is gone" — two
 * very different findings.
 */
const fetchWithCurl = (url) => {
  const html = execFileSync('curl', ['-sL', '--http1.1', '--max-time', '60', '-A',
    // A short agent string: these hosts drop the connection for long ones.
    'Mozilla/5.0',
    url], { encoding: 'utf8', maxBuffer: 25 * 1024 * 1024 })
  return normalise(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&'),
  )
}

const browser = await chromium.launch({ args: ['--disable-http2'] })
const page = await browser.newPage({
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36',
})

const byUrl = new Map()
for (const c of claims) {
  if (!byUrl.has(c.url)) byUrl.set(c.url, [])
  byUrl.get(c.url).push(c)
}

let pass = 0
const fails = []
const unreachable = []
for (const [url, list] of byUrl) {
  let text = ''
  let err = ''
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
      await page.waitForTimeout(2500)
      text = normalise(await page.evaluate(() => document.body?.innerText ?? ''))
      // A Cloudflare/bot error page is not content either: it is the host
      // refusing the headless browser, so it should be read via curl — not
      // reported as a drifted quote.
      if (text.length > 200 && !WALL_RE.test(text)) {
        err = ''
        break
      }
      err = WALL_RE.test(text) ? 'page is a Cloudflare/bot error page' : 'page rendered no text'
    } catch (e) {
      err = String(e.message || e).slice(0, 90)
      await page.waitForTimeout(1500)
    }
  }
  if (err) {
    // Second opinion from curl before calling the page unreadable.
    try {
      const curlText = fetchWithCurl(url)
      if (curlText.length > 200) {
        text = curlText
        err = ''
      }
    } catch {
      /* keep the browser's error: the host is unreachable both ways */
    }
  }
  for (const c of list) {
    const ok = !err && quoteOnPage(text, c.quote)
    if (ok) {
      pass += 1
      console.log(`ok    ${c.name} ${c.path}`)
    } else if (err) {
      // The page could not be read from here. That is not a drifted quote, so it
      // is reported separately and does not fail the build — but it is printed.
      unreachable.push({ ...c, err })
      console.log(`SKIP  ${c.name} ${c.path} — ${err}`)
    } else {
      fails.push({ ...c, err: '' })
      console.log(`FAIL  ${c.name} ${c.path} — quote not on page`)
    }
  }
}
await browser.close()

console.log(`\nquotes checked ${claims.length} · pass ${pass} · fail ${fails.length} · unreadable ${unreachable.length}`)
fs.writeFileSync(
  `${ROOT}research/quote-check.json`,
  JSON.stringify({ checked_at: new Date().toISOString(), total: claims.length, pass, fails, unreachable }, null, 1),
)
// The site must not call a figure traced until its quote has been read back
// from the live page in CI. This file is that gate.
const status = {}
for (const p of corpus.programs ?? corpus) {
  status[p.name] = {}
  for (const path of Object.keys(p.claim_sources ?? {})) {
    status[p.name][path] = false
  }
}
const checkedOn = new Date().toISOString().slice(0, 10)
const dates = {}
for (const c of claims) {
  const bad = fails.some(f => f.name === c.name && f.path === c.path)
  const unknown = unreachable.some(u => u.name === c.name && u.path === c.path)
  status[c.name][c.path] = !bad && !unknown
  // Only a quote read back from the live page gets a date. An unreachable page
  // leaves the previous date alone rather than refreshing a claim we did not check.
  if (!bad && !unknown) dates[`${c.name}|${c.path}`] = checkedOn
}
status._verifiedOn = dates
fs.writeFileSync(`${ROOT}src/data/quoteStatus.json`, JSON.stringify(status, null, 1) + '\n', )

if (fails.length && !process.argv.includes('--fix-miss')) process.exit(1)
