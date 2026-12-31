// Run after pnpm run check:docs. See check-editor-browser.md for the optional runner.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { networkInterfaces } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import { checkMobilePartials } from './check-mobile-partials.mjs'
import { checkMobilePartialsExtended } from './check-mobile-partials-extended.mjs'
import { checkMobilePartialsReview } from './check-mobile-partials-review.mjs'

const dist = resolve(process.env.CHORDEE_DIST ?? 'dist')
const proof = resolve(process.env.CHORDEE_BROWSER_PROOF ?? '/tmp/chordee-editor-browser')
const port = Number(process.env.CHORDEE_BROWSER_PORT ?? 5293)
const origin = `http://localhost:${port}`
const fonts = ['Bravura', 'BravuraText', 'Petaluma', 'PetalumaScript', 'PetalumaText']
  .map((name) => `/fonts/${name}.woff2`)
const accidentals = [['Natural', '\uE261'], ['Sharp', '\uE262'], ['Flat', '\uE260']]
const mime = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
}
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
let offline = false
const served = []
const server = createServer(async (req, res) => {
  const path = new URL(req.url, origin).pathname
  const dest = req.headers['sec-fetch-dest']
  const row = { path, method: req.method, dest, offline }
  served.push(row)
  if (offline) {
    req.socket.destroy()
    return
  }
  try {
    let file = resolve(dist, '.' + path)
    if (file !== dist && !file.startsWith(dist + sep)) return res.writeHead(404).end()
    if (/^\/c\/[a-z0-9]+\/?$/i.test(path)) file = join(dist, 'index.html')
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html')
    const raw = await readFile(file)
    const ext = extname(file)
    const gzip = /\.(?:html|js|css|svg)$/.test(ext) && req.headers['accept-encoding']?.includes('gzip')
    const body = gzip ? gzipSync(raw) : raw
    Object.assign(row, { status: 200, raw: raw.length, transfer: req.method === 'HEAD' ? 0 : body.length })
    res.writeHead(200, {
      'Content-Type': mime[ext] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "connect-src 'self'; script-src 'self' 'unsafe-inline'; worker-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:;",
      ...(gzip && { 'Content-Encoding': 'gzip' }),
    }).end(req.method === 'HEAD' ? undefined : body)
  } catch {
    row.status = 404
    res.writeHead(404).end()
  }
})
await readFile(join(dist, 'index.html'))
await new Promise((ok, reject) => server.listen(port, '0.0.0.0', ok).once('error', reject))
if (process.argv.includes('--serve')) {
  console.log(origin)
} else {
  try {
    await checkEditor()
  } finally {
    server.closeAllConnections()
    server.close()
  }
}

async function checkEditor() {
  assert.ok(process.env.CHORDEE_BROWSER_MODULES, 'Set CHORDEE_BROWSER_MODULES to the optional runner node_modules')
  const require = createRequire(join(resolve(process.env.CHORDEE_BROWSER_MODULES), 'runner.cjs'))
  assert.equal(require('./playwright/package.json').version, '1.64.1')
  const { chromium } = require('./playwright')
  await mkdir(proof, { recursive: true })
  const browser = await chromium.launch()
  const evidence = { chromium: browser.version(), viewports: [] }
  const partialsHarness = { origin, proof, blockExternal, openSample, mobileDockGeometry, contrast, importMobileChart, exportMobileChart }
  try {
    const extendedBaseline = process.argv.includes('--mobile-partials-extended-baseline')
    if (extendedBaseline || process.argv.includes('--mobile-partials-extended')) {
      const extended = await checkMobilePartialsExtended(browser, partialsHarness, extendedBaseline)
      await writeFile(join(proof, 'mobile-partials-extended.json'), JSON.stringify(extended, null, 2) + '\n')
      console.log(JSON.stringify(extended, null, 2))
      return
    }
    const partialsReviewBaseline = process.argv.includes('--mobile-partials-review-baseline')
    if (partialsReviewBaseline || process.argv.includes('--mobile-partials-review')) {
      const review = await checkMobilePartialsReview(browser, partialsHarness, partialsReviewBaseline)
      await writeFile(join(proof, 'mobile-partials-review.json'), JSON.stringify(review, null, 2) + '\n')
      console.log(JSON.stringify(review, null, 2))
      return
    }
    const partialsBaseline = process.argv.includes('--mobile-partials-baseline')
    if (partialsBaseline || process.argv.includes('--mobile-partials-only')) {
      const partials = await checkMobilePartials(browser, partialsHarness, partialsBaseline)
      await writeFile(join(proof, 'mobile-partials-evidence.json'), JSON.stringify(partials, null, 2) + '\n')
      console.log(JSON.stringify(partials, null, 2))
      return
    }
    if (process.argv.includes('--http-only')) {
      const http = await checkHttpNewChart(browser)
      await writeFile(join(proof, 'http-new-chart.json'), JSON.stringify(http, null, 2) + '\n')
      console.log(JSON.stringify(http, null, 2))
      return
    }
    if (process.argv.includes('--mobile-entry-only') || process.argv.includes('--mobile-entry-baseline')) {
      const mobile = await checkMobileEntry(browser, process.argv.includes('--mobile-entry-baseline'))
      await writeFile(join(proof, 'mobile-entry-evidence.json'), JSON.stringify(mobile, null, 2) + '\n')
      console.log(JSON.stringify(mobile, null, 2))
      return
    }
    const reviewBaseline = process.argv.includes('--mobile-review-fixes-baseline')
    if (reviewBaseline || process.argv.includes('--mobile-review-fixes')) {
      const review = await checkMobileReviewFixes(browser, reviewBaseline)
      await writeFile(join(proof, 'mobile-review-evidence.json'), JSON.stringify(review, null, 2) + '\n')
      console.log(JSON.stringify(review, null, 2))
      return
    }
    const desktop = await browser.newContext({ deviceScaleFactor: 2, locale: 'en-AU' })
    desktop.setDefaultTimeout(8000)
    await blockExternal(desktop)
    await desktop.addInitScript(() => {
      const host = /** @type {Window & { exportSvgs: Promise<string>[] }} */ (window)
      host.exportSvgs = []
      const createObjectURL = URL.createObjectURL.bind(URL)
      URL.createObjectURL = (blob) => {
        if (blob.type === 'image/svg+xml;charset=utf-8') host.exportSvgs.push(blob.text())
        return createObjectURL(blob)
      }
    })
    const page = await desktop.newPage()
    await openSample(page, 1280, 800)
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    const cold = served.filter((row) => /\/_astro\/.*\.js$/.test(row.path))
    assert.ok(cold.some((row) => row.dest === 'script'))
    assert.ok(cold.some((row) => row.dest === 'empty'))
    assert.ok(!served.some((row) => pdfChunk(row.path)), 'Cold editor/install requested PDF')
    assert.ok(!served.some((row) => fonts.includes(row.path) && row.dest === 'empty'), 'Worker install fetched a notation font')
    const sizes = (rows) => Object.values(Object.fromEntries(rows.map((row) => [row.path, row])))
      .reduce((sum, row) => ({ raw: sum.raw + row.raw, gzip: sum.gzip + row.transfer }), { raw: 0, gzip: 0 })
    evidence.cold = { window: sizes(cold.filter((row) => row.dest === 'script')), union: sizes(cold), requests: served.slice() }

    for (const [width, height] of [[1280, 800], [1366, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height })
      const row = await page.evaluate(() => ({
        width: innerWidth, height: innerHeight, document: document.documentElement.scrollWidth,
        toolbar: document.querySelector('.toolbar').scrollWidth,
      }))
      assert.equal(row.document, width)
      assert.equal(row.toolbar, width)
      const account = await box(button(page, 'Sign in'))
      const playback = await box(button(page, 'Playback settings'))
      assert.ok(account.x + account.width <= width && playback.x + playback.width <= width)
      evidence.viewports.push({ ...row, account, playback })
    }
    await page.setViewportSize({ width: 1280, height: 800 })
    await button(page, 'Playback settings').click()
    await page.getByText('Chord Playback', { exact: true }).waitFor()
    await button(page, 'Playback settings').click()
    await button(page, 'View options').click()
    await button(page, 'Zoom In').click()
    await isFocused(button(page, 'Zoom In'))
    await page.keyboard.press('Escape')
    await isFocused(button(page, 'View options'))

    const panel = page.locator('.properties-panel')
    for (const label of ['Key', 'Tempo', 'Title', 'Subtitle', 'Composer', 'Arranger', 'Copyright', 'Footer Text', 'Style', 'Clef']) {
      await panel.getByLabel(label, { exact: true }).waitFor()
    }
    await panel.getByRole('tab', { name: 'Layout' }).click()
    for (const label of ['Bars Per Line', 'Justification', 'Chord', 'Chord color', 'Clef & Key Sig']) {
      await panel.getByLabel(label, { exact: true }).waitFor({ state: 'attached' })
    }
    await button(panel, 'Flat').click()
    await panel.getByLabel('Fill color', { exact: true }).waitFor({ state: 'attached' })
    await select(panel, 'Bars Per Line', /Fixed/)
    await panel.getByLabel('Measures Per Line', { exact: true }).waitFor()
    await select(panel, 'Bars Per Line', 'Auto')

    const score = page.getByRole('img', { name: 'Chord chart: Autumn Leaves' })
    const bars = score.locator('.bar-group')
    const slots = score.locator('.slot-hit-area')
    const chartActions = page.locator('.section-bar-actions')
    const addA = button(page, 'Add bar to section A')
    const removeA = button(page, 'Remove last bar from section A')
    const addB = button(page, 'Add bar to section B')
    const removeB = button(page, 'Remove last bar from section B')
    assert.equal(await score.locator('button').count(), 0)
    assert.equal(await chartActions.count(), 2)
    await panel.getByRole('tab', { name: 'Tools' }).click()
    await slots.first().click()
    for (const label of ['Name', 'Rehearsal Mark', 'Navigation', 'Start Barline', 'End Barline', 'Dynamics', 'Lyrics']) {
      await panel.getByLabel(label, { exact: true }).waitFor()
    }
    const divisions = panel.getByRole('group', { name: 'Division', exact: true })
    for (const name of ['Whole note', 'Half note', 'Quarter note', 'Eighth note', 'Sixteenth note', 'Thirty-second note']) {
      await button(divisions, name).waitFor()
    }
    assert.equal(await button(divisions, 'Quarter note').getAttribute('aria-pressed'), 'true')
    await score.locator('.section-rehearsal-label').first().click()
    await panel.getByLabel('Time Signature', { exact: true }).waitFor()
    await slots.first().click()
    await score.focus()
    await page.keyboard.press('Tab')
    assert.equal(await bars.nth(1).locator('.slot-group--selected').count(), 1)
    await score.focus()
    await page.keyboard.press('Shift+Tab')
    assert.equal(await bars.first().locator('.slot-group--selected').count(), 1)
    await score.focus()
    await page.keyboard.press('Shift+Tab')
    await page.waitForFunction(() => document.activeElement?.id !== 'chart-area')
    await slots.last().click()
    await score.focus()
    await page.keyboard.press('Tab')
    await isFocused(addA)
    await page.keyboard.press('Enter')
    await count(bars, 17, page)
    await page.keyboard.press('Tab')
    await isFocused(removeA)
    const selectedSlot = await score.locator('.slot-group--selected').getAttribute('data-slot-id')
    await page.keyboard.press('ArrowLeft')
    await isFocused(removeA)
    assert.equal(await score.locator('.slot-group--selected').getAttribute('data-slot-id'), selectedSlot)
    await page.keyboard.press('Space')
    await count(bars, 16, page)
    await page.keyboard.press('Tab')
    await isFocused(addB)
    await page.keyboard.press('Shift+Tab')
    await isFocused(removeA)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await count(bars, 17, page)
    await page.keyboard.press('Tab')
    await isFocused(removeB)
    await page.keyboard.press('Space')
    await count(bars, 16, page)
    evidence.keyboard = 'Canvas next/previous and exit at both boundaries; A/B actions Tab, Shift+Tab, Enter and Space; ArrowLeft respects control focus; named divisions; 16 → 17 → 16 in each section'

    const jsonEvent = page.waitForEvent('download')
    await button(page, 'Export JSON').click()
    const importedJson = JSON.parse(await readFile(await (await jsonEvent).path(), 'utf8'))

    // Cold offline retry uses the same window and a real edit that must survive.
    const title = panel.getByLabel('Title', { exact: true })
    await panel.getByRole('tab', { name: 'Chart' }).click()
    await title.fill('Autumn Leaves offline draft')
    offline = true
    const desktopPdf = button(page, 'Export PDF')
    await desktopPdf.click()
    await page.getByRole('status').filter({ hasText: 'Reconnect and try again' }).waitFor()
    assert.equal(await title.inputValue(), 'Autumn Leaves offline draft')
    assert.equal(await page.getByRole('dialog', { name: 'Export PDF' }).count(), 0)
    assert.ok(!served.some((row) => pdfChunk(row.path)), 'Cold offline attempt tried dynamic import')
    offline = false
    await title.fill('Autumn Leaves')
    const dialog = await openPdf(page)
    assert.equal(await dialog.locator('.section-bar-actions, .bar-controls').count(), 0)
    await dialog.getByLabel('Paper size', { exact: true }).waitFor()
    assert.equal(await bg(dialog), 'rgb(255, 255, 255)')
    await page.keyboard.press('Tab')
    assert.equal(await dialog.evaluate((el) => el.contains(document.activeElement)), true)
    await page.keyboard.press('Escape')
    await isFocused(desktopPdf)
    const online = await downloadPdf(page, await openPdf(page), 'online')
    await isFocused(desktopPdf)

    const cache = await page.evaluate(async (paths) => {
      const stored = await caches.open('chordee-notation-fonts-v1')
      return Promise.all(paths.map(async (path) => {
        const response = await stored.match(path)
        if (!response) return { path }
        const bytes = await response.arrayBuffer()
        const sha = await crypto.subtle.digest('SHA-256', bytes)
        return { path, bytes: bytes.byteLength, sha256: Array.from(new Uint8Array(sha), (byte) => byte.toString(16).padStart(2, '0')).join('') }
      }))
    }, fonts)
    for (const font of cache) {
      const bytes = await readFile(join(dist, font.path))
      assert.deepEqual(font, { path: font.path, bytes: bytes.length, sha256: digest(bytes) })
    }
    const requests = []
    page.on('response', (res) => {
      const path = new URL(res.url()).pathname
      if (fonts.includes(path) || pdfChunk(path)) requests.push({ path, status: res.status(), worker: res.fromServiceWorker() })
    })
    const beforeOfflineReload = served.length
    offline = true
    await page.reload()
    await score.waitFor()
    assert.ok(await page.evaluate(() => !!navigator.serviceWorker.controller))
    const warmDialog = await openPdf(page)
    const warm = await downloadPdf(page, warmDialog, 'warm-offline')
    await isFocused(desktopPdf)
    assert.ok(requests.some(({ path, status, worker }) => pdfChunk(path) && status === 200 && worker))
    assert.deepEqual([...new Set(requests.filter(({ status, worker }) => status === 200 && worker).map(({ path }) => path).filter((path) => fonts.includes(path)))].sort(), fonts)
    const offlineServerRequests = served.slice(beforeOfflineReload)
    assert.ok(offlineServerRequests.every(({ path, status, offline }) => path === '/sw.js' && !status && offline),
      'Only failed browser worker update checks may hit the offline server')
    const pageHashes = await comparePages(online.file, warm.file, online.pages)
    for (const run of [online, warm]) {
      assert.equal(run.pages, pageHashes.length)
      assert.deepEqual(run.embeddedFonts, Object.fromEntries(cache.map(({ path, sha256 }) => [path.split('/').at(-1).slice(0, -6), sha256])))
      assert.ok(run.notationGlyphs > 0)
    }
    evidence.export = {
      online, warm, fonts: cache, offlineResponses: requests, offlineServerRequests, pageHashes,
      coldRetry: 'Offline prompt preserved edited title, then export opened without a page reload',
    }
    await page.evaluate(async (path) => {
      const cache = await caches.open('chordee-notation-fonts-v1')
      await cache.delete(path)
    }, '/fonts/BravuraText.woff2')
    await page.reload()
    const missingFontDialog = await openPdf(page)
    await button(missingFontDialog, 'Download PDF').click()
    await missingFontDialog.getByRole('alert').filter({ hasText: 'PDF notation fonts could not be loaded' }).waitFor()
    offline = false
    await downloadPdf(page, missingFontDialog, 'font-retry')
    evidence.export.fontRetry = 'Missing WOFF2 stayed in dialog with an alert; same-dialog retry downloaded after reconnection'

    const phone = await browser.newContext({ deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-AU' })
    phone.setDefaultTimeout(8000)
    await blockExternal(phone)
    const mobile = await phone.newPage()
    await openSample(mobile, 390, 844)
    const mobileScore = mobile.getByRole('img', { name: 'Chord chart: Autumn Leaves' })
    const mobileBars = mobileScore.locator('.bar-group')
    await mobileScore.locator('.slot-hit-area').first().tap()
    const tools = mobile.locator('.mobile-keyboard')
    const root = button(tools, 'C', true)
    const maj7 = button(builder(tools), 'maj')
    const entryBounds = [await box(root), await box(maj7)]
    assert.equal(await tools.locator('.mobile-kb-tools').evaluate((el) => el.scrollTop), 0)
    assert.ok(entryBounds.every(({ y, height }) => y >= 0 && y + height <= 844))
    await root.tap()
    await maj7.tap()
    assert.equal((await mobileScore.locator('.chord-symbol').first().textContent()).trim(), 'Cmaj7')
    const menu = button(mobile, 'Editor menu')
    assert.ok((await box(menu)).width >= 44 && (await box(menu)).height >= 44)
    await menu.tap()
    await button(mobile, 'Undo').tap()
    assert.equal((await mobileScore.locator('.chord-symbol').first().textContent()).trim(), 'Cm7')
    const contrasts = []
    for (const theme of ['light', 'dark']) {
      assert.equal(await mobile.locator('html').getAttribute('data-theme'), theme)
      for (const label of ['Piano', 'Bass']) {
        const colors = await button(mobile, label).evaluate((el) => {
          const css = getComputedStyle(el)
          return [css.color, css.backgroundColor, el.getAttribute('aria-pressed')]
        })
        assert.equal(colors[2], 'true')
        const ratio = contrast(...colors)
        assert.ok(ratio >= 4.5)
        contrasts.push({ theme, label, ratio })
      }
      await button(mobile, 'Theme').tap()
      if (theme === 'dark') {
        await button(mobile, 'Theme').tap()
        await button(mobile, 'Theme').tap()
      }
    }
    await mobile.locator('.btn-new-score:visible').tap()
    const newDialog = mobile.getByRole('dialog')
    await newDialog.waitFor()
    assert.equal(await bg(newDialog), 'rgb(18, 18, 18)')
    await mobile.keyboard.press('Escape')
    await isFocused(menu)
    assert.equal(await menu.getAttribute('aria-expanded'), 'false')
    await mobileScore.locator('.slot-hit-area').first().tap()
    await button(mobile, 'Properties').tap()
    await tools.getByLabel('Lyrics', { exact: true }).waitFor()
    await button(mobile, 'Next beat').tap()
    await root.waitFor()
    assert.equal(await tools.locator('.mobile-kb-tools').evaluate((el) => el.scrollTop), 0)

    await button(mobile, 'Close tools').tap()
    const touchAdd = button(mobile, 'Add bar to section B')
    const touchRemove = button(mobile, 'Remove last bar from section B')
    const targets = [await hitTarget(touchAdd, 390, 844), await hitTarget(touchRemove, 390, 844)]
    const lastSlot = await box(mobileScore.locator('.slot-hit-area').last())
    assert.ok(targets.every(({ y }) => lastSlot.y + lastSlot.height <= y), 'Bar buttons overlap the score hit area')
    await mobile.screenshot({ path: join(proof, 'mobile-bar-actions.png') })
    await touchAdd.tap()
    await count(mobileBars, 17, mobile)
    await touchRemove.tap()
    await count(mobileBars, 16, mobile)

    await menu.tap()
    const mobilePdf = await openPdf(mobile)
    assert.equal(await bg(mobilePdf), 'rgb(18, 18, 18)')
    assert.equal(await bg(mobile.locator('.chart-container-wrap')), 'rgb(255, 255, 255)')
    assert.ok((await box(mobilePdf)).width <= 390)
    await button(mobilePdf, 'Cancel').tap()
    await isFocused(menu)
    evidence.phone = { entryBounds, targets, lastSlot, contrasts, pdfFocus: 'Editor menu', newChartFocus: 'Editor menu' }
    evidence.mobileRoot = await checkMobileRoot(mobile, importedJson)
    await panel.getByRole('tab', { name: 'Tools' }).click()
    const compactTools = panel.locator('.touch-controls')
    evidence.compactAccidentals = await assertAccidentalGlyphs(compactTools)
    const presets = compactTools.getByRole('group', { name: 'Quality', exact: true })
    assert.deepEqual(await presets.getByRole('button').allTextContents(),
      ['maj', 'min', '7', 'maj7', 'm7', 'dim', 'aug', 'm7b5', 'sus4', 'sus2', '6', '9'])

    for (const [width, height] of [[375, 667], [320, 568]]) {
      await openSample(mobile, width, height)
      await mobileScore.locator('.slot-hit-area').first().tap()
      await menu.tap()
      const barsChoice = button(mobile, 'Bars per line: 2')
      const barsHit = await hitTarget(barsChoice, width, height, 1)
      const pdfHit = await hitTarget(button(mobile, 'Export PDF'), width, height)
      await barsChoice.tap()
      await tools.waitFor()
      assert.equal(await mobileScore.locator('.slot-group--selected').count(), 1)
      await menu.tap()
      assert.equal(await barsChoice.getAttribute('aria-pressed'), 'true')
      const shortPdf = await openPdf(mobile)
      await button(shortPdf, 'Cancel').tap()
      await isFocused(menu)
      evidence.viewports.push({ width, height, barsHit, pdfHit })
    }
    await menu.tap()
    await mobile.locator('.btn-new-score:visible').tap()
    await button(mobile, /^Continue without saving/).tap()
    await mobile.getByRole('img', { name: 'Chord chart: Untitled' }).waitFor()
    const removeIntro = button(mobile, 'Remove last bar from section Intro')
    for (let remaining = 3; remaining >= 1; remaining--) {
      await removeIntro.tap()
      await count(mobile.locator('#chart-area .bar-group'), remaining, mobile)
    }
    assert.equal(await removeIntro.count(), 0)
    await isFocused(button(mobile, 'Add bar to section Intro'))
    await mobile.locator('#chart-area .slot-hit-area').first().tap()
    await assertQualityButtonsEnabled(tools)
    for (const [name] of accidentals) assert.equal(await button(tools, name).isDisabled(), true)
    await root.tap()
    await button(tools, 'Sharp').tap()
    await tools.getByText('C♯ → quality', { exact: true }).waitFor()
    assert.equal(await mobile.locator('#chart-area .chord-symbol').count(), 0)
    await button(tools, 'Next beat').tap()
    await assertQualityButtonsEnabled(tools)
    assert.equal(await mobile.locator('#chart-area .chord-symbol').count(), 0)
    evidence.mobileQuality = await checkMobileQuality(mobile, importedJson)

    const reader = await browser.newContext({ bypassCSP: true, serviceWorkers: 'block' })
    reader.setDefaultTimeout(8000)
    await blockExternal(reader, { ...importedJson, meta: { ...importedJson.meta, title: 'Read-only audition' } })
    const shared = await reader.newPage()
    await shared.goto(origin + '/c/readonly', { waitUntil: 'networkidle' })
    const sharedScore = shared.getByRole('img', { name: 'Chord chart: Read-only audition' })
    await sharedScore.waitFor()
    assert.equal(await sharedScore.locator('.bar-group').count(), 16)
    assert.equal(await shared.getByRole('button', { name: /Add bar to section|Remove last bar/ }).count(), 0)
    await shared.setViewportSize({ width: 390, height: 844 })
    await shared.reload()
    await sharedScore.locator('.slot-hit-area').first().click()
    const sharedTools = shared.locator('.mobile-keyboard')
    await assertQualityButtonsEnabled(sharedTools)
    for (const name of [...'CDEFGAB', ...accidentals.map(([name]) => name)]) {
      assert.equal(await button(sharedTools, name).isDisabled(), true)
    }
    assert.equal(await chordField(sharedTools).inputValue(), 'Cm7')
    assert.equal(await chordField(sharedTools).isDisabled(), true)
    assert.equal((await sharedScore.locator('.chord-symbol').first().textContent()).trim(), 'Cm7')
    await extensions(sharedTools).locator('summary').click()
    assert.equal(await slashBass(sharedTools).isDisabled(), true)
    await button(sharedTools, 'Next beat').click()
    assert.equal(await chordField(sharedTools).getAttribute('placeholder'), 'Inherited: Cm7')
    await button(shared, 'Editor menu').click()
    assert.equal(await button(shared, 'Undo').isDisabled(), true)
    const readOnlyDownload = shared.waitForEvent('download')
    await button(shared, 'Export JSON').click()
    const readOnlyExport = JSON.parse(await readFile(await (await readOnlyDownload).path(), 'utf8'))
    assert.deepEqual(readOnlyExport.sections, importedJson.sections)
    evidence.readOnly = '16-bar unsigned local share fixture; no section bar buttons; text, root, accidental, quality and bass controls disabled. Next beat navigated, Undo stayed disabled, and exported sections matched the fixture.'
    evidence.mobileEntry = await checkMobileEntry(browser)
    evidence.mobileReview = await checkMobileReviewFixes(browser)
    evidence.mobilePartials = await checkMobilePartials(browser, partialsHarness)
    evidence.mobilePartialsExtended = await checkMobilePartialsExtended(browser, partialsHarness)
    evidence.mobilePartialsReview = await checkMobilePartialsReview(browser, partialsHarness)
    evidence.plainHttp = await checkHttpNewChart(browser)
    await writeFile(join(proof, 'browser-evidence.json'), JSON.stringify(evidence, null, 2) + '\n')
    console.log(JSON.stringify(evidence, null, 2))
  } finally {
    await browser.close()
    await writeFile(join(proof, 'requests.json'), JSON.stringify(served, null, 2) + '\n')
  }
}

function builder(tools) {
  return tools.getByRole('group', { name: 'Chord builder', exact: true })
}

function chordField(tools) {
  return tools.getByRole('textbox', { name: 'Type chord', exact: true })
}

function extensions(tools) {
  return tools.locator('details').filter({ hasText: 'Extensions & bass' })
}

function slashBass(scope, baseline = false) {
  return scope.getByLabel(baseline ? 'Slash bass' : 'Slash bass / Over', { exact: true })
}

async function assertQualityButtonsEnabled(tools, expected = []) {
  const keys = builder(tools)
  await keys.getByRole('button').first().waitFor()
  assert.equal(await keys.getByRole('button').count(), 6)
  assert.deepEqual(await keys.locator('button:enabled').allTextContents(), expected)
}

async function checkMobileQuality(page, sample) {
  await openSample(page, 390, 844)
  const tools = page.locator('.mobile-keyboard')
  const keys = builder(tools)
  const key = (name) => button(keys, name)
  const undo = button(tools, 'Undo')
  const selectFirstSlot = (score) => score.locator('.slot-hit-area').first().tap()
  const selectedText = async () => (await page.locator('#chart-area .slot-group--selected .chord-symbol').textContent()).trim()

  const score = page.getByRole('img', { name: 'Chord chart: Autumn Leaves' })
  await selectFirstSlot(score)
  assert.equal(await selectedText(), 'Cm7')
  await assertQualityButtonsEnabled(tools, ['maj', 'min', 'sus', 'dim', '7', '9'])
  assert.equal(await key('min').getAttribute('aria-pressed'), 'true')
  await button(tools, 'D').tap()
  await button(tools, 'Flat').tap()
  await extensions(tools).locator('summary').tap()
  await button(extensions(tools), '♭9').tap()
  await extensions(tools).locator('summary').tap()
  await key('maj').tap()
  assert.equal(await selectedText(), 'Dbmaj7b9')
  await key('min').tap()
  assert.equal(await selectedText(), 'Dbm7b9')
  assert.equal(await key('min').getAttribute('aria-pressed'), 'true')
  await undo.tap()
  assert.equal(await selectedText(), 'Dbmaj7b9')
  assert.equal(await key('maj').getAttribute('aria-pressed'), 'true')

  await button(tools, 'Next beat').tap()
  assert.equal(await chordField(tools).getAttribute('placeholder'), 'Inherited: Dbmaj7b9')
  await assertQualityButtonsEnabled(tools)
  await button(tools, 'G').tap()
  await tools.getByText('G → quality', { exact: true }).waitFor()
  assert.equal(await page.locator('#chart-area .slot-group--selected .chord-symbol').count(), 0)
  await button(tools, 'Next beat').tap()
  assert.equal(await chordField(tools).inputValue(), 'F7')
  await button(tools, 'Previous beat').tap()
  assert.equal(await chordField(tools).getAttribute('placeholder'), 'Inherited: Dbmaj7b9')
  await assertQualityButtonsEnabled(tools)
  await tools.locator('summary', { hasText: 'Chord actions' }).tap()
  await button(tools, 'N.C.').tap()
  await assertQualityButtonsEnabled(tools)
  await button(tools, 'E').tap()
  assert.equal(await selectedText(), 'N.C.')
  await assertQualityButtonsEnabled(tools, ['maj', 'min', 'sus', 'dim', '7', '9'])
  await key('min').tap()
  await key('7').tap()
  assert.equal(await selectedText(), 'Em7')

  const fixture = structuredClone(sample)
  fixture.meta.title = 'Quality flags audition'
  const slot = fixture.sections[0].measures[0].beats[0].slots[0]
  slot.chord = { root: 'Db', quality: 'maj7', extensions: ['b9'], bass: 'Ab', bassOnly: true }
  slot.nashvilleChord = { degree: '4', quality: '7', extensions: ['#9'] }
  slot.slash = { articulation: 'accent', tied: true, rest: false, stem: true, stemDirection: 'down' }
  const imported = await importMobileChart(page, fixture, 'quality-flags.json')
  await selectFirstSlot(imported)
  assert.equal(await key('maj').getAttribute('aria-pressed'), 'true')
  await key('min').tap()
  const file = join(proof, 'mobile-quality-flags.json')
  const exported = await exportMobileChart(page, file)
  assert.deepEqual(exported.sections[0].measures[0].beats[0].slots[0], {
    ...slot,
    chord: { root: 'Db', quality: 'min7', extensions: ['b9'], bass: 'Ab' },
  })
  return {
    viewport: [390, 844],
    sequence: ['Dbmaj7b9', 'Dbm7b9', 'Dbmaj7b9 (one Undo)'],
    guards: 'Empty, inherited and N.C. slots require their own root for quality changes. A rooted entry replaces N.C.',
    flags: file,
  }
}

async function checkMobileRoot(page, sample) {
  await openSample(page, 390, 844)
  const fixture = structuredClone(sample)
  fixture.meta.title = 'Root edits audition'
  const beats = fixture.sections[0].measures[0].beats
  beats[0].slots[0].chord = { root: 'Eb', quality: 'maj7', extensions: ['b9'] }
  const flagged = beats[2].slots[0]
  flagged.chord = { ...beats[0].slots[0].chord, bass: 'Ab', bassOnly: true }
  flagged.nashvilleChord = { degree: '4', quality: '7', extensions: ['#9'] }
  flagged.slash = { articulation: 'accent', tied: true, rest: false, stem: true, stemDirection: 'down' }

  const score = await importMobileChart(page, fixture, 'root-edits.json')
  const tools = page.locator('.mobile-keyboard')
  const key = (name) => button(tools, name)
  const menu = button(page, 'Editor menu')
  const editorMenu = page.locator('#editor-mobile-menu')
  const editorUndo = button(editorMenu, 'Undo')
  const chord = score.locator('.slot-group--selected .chord-symbol')
  const assertChord = async (expected, root, accidental) => {
    assert.equal((await chord.textContent()).trim(), expected)
    assert.equal(await chordField(tools).inputValue(), expected)
    assert.equal(await key(root).getAttribute('aria-pressed'), 'true')
    for (const [name] of accidentals) {
      assert.equal(await key(name).getAttribute('aria-pressed'), String(name === accidental))
    }
    assert.equal(await button(builder(tools), 'maj').getAttribute('aria-pressed'), 'true')
    assert.equal(await button(builder(tools), '7').getAttribute('aria-pressed'), 'true')
  }
  const undo = async () => {
    await menu.tap()
    await editorUndo.tap()
    await menu.tap()
  }

  await score.locator('.slot-hit-area').first().tap()
  const glyphs = await assertAccidentalGlyphs(tools)
  for (const entry of glyphs) entry.target = await hitTarget(key(entry.name), 390, 844)
  await button(tools, 'B').locator('..').screenshot({ path: join(proof, 'mobile-accidental-keys.png') })
  await assertChord('Ebmaj7b9', 'E', 'Flat')
  await key('E').tap()
  await key('Flat').tap()
  await menu.tap()
  await editorUndo.tap()
  await page.getByRole('img', { name: 'Chord chart: Autumn Leaves' }).waitFor()
  assert.equal(await editorUndo.isDisabled(), true)
  await button(editorMenu, 'Redo').tap()
  await score.waitFor()
  await menu.tap()

  await key('G').tap()
  await assertChord('Gmaj7b9', 'G', 'Natural')
  await key('G').tap()
  await key('Natural').tap()
  await undo()
  await assertChord('Ebmaj7b9', 'E', 'Flat')
  await key('G').tap()

  for (const [label, spelling] of [['Sharp', 'G#'], ['Flat', 'Gb']]) {
    await key(label).tap()
    await assertChord(`${spelling}maj7b9`, 'G', label)
    await key(label).tap()
    await key('G').tap()
    await undo()
    await assertChord('Gmaj7b9', 'G', 'Natural')
  }
  await key('Flat').tap()
  await key('Natural').tap()
  await assertChord('Gmaj7b9', 'G', 'Natural')
  await key('Natural').tap()
  await undo()
  await assertChord('Gbmaj7b9', 'G', 'Flat')

  await score.locator('.slot-hit-area').nth(2).tap()
  await key('A').tap()
  await key('Sharp').tap()
  const file = join(proof, 'mobile-root-flags.json')
  const exported = await exportMobileChart(page, file)
  const exportedSlots = exported.sections[0].measures[0].beats.map((beat) => beat.slots[0])
  assert.deepEqual(exportedSlots, beats.map(({ slots: [slot] }, index) => {
    if (index === 0) return { ...slot, chord: { ...slot.chord, root: 'Gb' } }
    if (index === 2) return { ...slot, chord: { root: 'A#', quality: 'maj7', extensions: ['b9'], bass: 'Ab' } }
    return slot
  }))
  return {
    viewport: [390, 844],
    glyphs,
    root: 'Ebmaj7b9 → Gmaj7b9 on G → Ebmaj7b9 on one Undo',
    accidentals: 'G → G# → Undo to G; G → Gb → Undo to G; Gb → G → Undo to Gb',
    noOp: 'Repeated active letters and accidentals leave Undo unchanged',
    draft: 'Empty and inherited slots stay unwritten after root taps; changing selection clears a draft. N.C. stays until a quality tap.',
    flags: file,
  }
}

async function assertAccidentalGlyphs(tools) {
  const rootRow = button(tools, 'B').locator('..')
  await rootRow.waitFor()
  assert.deepEqual((await rootRow.getByRole('button').allTextContents()).slice(7, 10), accidentals.map(([, glyph]) => glyph),
    'Keypad accidentals must display the score’s SMuFL glyphs')
  const evidence = []
  for (const [name, glyph] of accidentals) {
    const symbol = button(rootRow, name).locator('span[aria-hidden="true"]')
    assert.equal(await symbol.textContent(), glyph)
    const font = await symbol.evaluate(async (el) => {
      await document.fonts.ready
      const { fontFamily, fontSize } = getComputedStyle(el)
      const loaded = [...document.fonts].some((face) => face.family === 'Petaluma' && face.status === 'loaded')
      return { fontFamily, fontSize, loaded }
    })
    assert.match(font.fontFamily, /^Petaluma,/)
    assert.equal(font.loaded, true)
    evidence.push({ name, codepoint: `U+${glyph.codePointAt(0).toString(16).toUpperCase()}`, ...font })
  }
  return evidence
}

async function importMobileChart(page, chart, name) {
  const menu = button(page, 'Editor menu')
  await menu.tap()
  const chooser = page.waitForEvent('filechooser')
  await button(page, 'Import').tap()
  await (await chooser).setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(chart)) })
  const score = page.getByRole('img', { name: `Chord chart: ${chart.meta.title}` })
  await score.waitFor()
  await menu.tap()
  return score
}

async function exportMobileChart(page, file) {
  await button(page, 'Editor menu').tap()
  const download = page.waitForEvent('download')
  await button(page, 'Export JSON').tap()
  await (await download).saveAs(file)
  return JSON.parse(await readFile(file, 'utf8'))
}

async function mobileEntryContract(tools, baseline) {
  const observed = {
    chordField: await chordField(tools).count(),
    slashBass: await slashBass(tools, baseline).count(),
  }
  return {
    observed,
    assertPresent: () => assert.deepEqual(observed, { chordField: 1, slashBass: 1 }, 'Mobile entry surfaces missing'),
  }
}

async function mobileDockGeometry(page) {
  const info = await page.evaluate(async () => {
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
    const bounds = (element) => {
      const { x, y, width, height } = element.getBoundingClientRect()
      return { x, y, width, height }
    }
    const atCenter = ({ x, y, width, height }) => document.elementFromPoint(x + width / 2, y + height / 2)
    const dock = document.querySelector('.mobile-keyboard')
    const tools = dock.querySelector('.mobile-kb-tools')
    const selected = document.querySelector('.slot-group--selected')
    const beat = bounds(selected.querySelector('.slot-hit-area'))
    const keys = [...tools.querySelectorAll('.mobile-chord-roots button, [aria-label="Chord builder"] button')]
      .map((el) => {
        const rect = bounds(el)
        return { label: el.getAttribute('aria-label') || el.textContent, ...rect, hit: el.contains(atCenter(rect)) }
      })
    return {
      width: innerWidth, height: innerHeight, dpr: devicePixelRatio, scrollWidth: document.documentElement.scrollWidth,
      dock: bounds(dock), tools: bounds(tools), scrollTop: tools.scrollTop,
      score: bounds(document.querySelector('.chart-container')), beat, beatHit: selected.contains(atCenter(beat)),
      keys, fieldFocused: dock.querySelector('input') === document.activeElement,
    }
  })
  assert.equal(info.scrollWidth, info.width)
  assert.equal(info.scrollTop, 0)
  assert.equal(info.fieldFocused, false)
  assert.equal(info.beatHit, true, JSON.stringify(info))
  assert.ok(info.beat.y >= info.score.y - 1 && info.beat.y + info.beat.height <= info.dock.y + 1, JSON.stringify(info))
  assert.deepEqual(info.keys.slice(-6).map(({ label }) => label), ['maj', 'min', 'sus', 'dim', '7', '9'])
  assert.equal(info.keys.length, 17)
  for (const key of info.keys) {
    assert.ok(key.width >= 43.99 && key.height >= 43.99 && key.x >= 0 && key.x + key.width <= info.width &&
      key.y >= info.tools.y && key.y + key.height <= info.height && key.hit, JSON.stringify(key))
  }
  return info
}

async function checkMobileEntry(browser, baseline = false) {
  const phone = await browser.newContext({ deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-AU' })
  phone.setDefaultTimeout(8000)
  await blockExternal(phone)
  try {
    const page = await phone.newPage()
    await openSample(page, 390, 844)
    const tools = page.locator('.mobile-keyboard')
    const field = chordField(tools)
    const menu = button(page, 'Editor menu')
    const navigation = tools.locator('.mobile-kb-nav')
    const next = button(navigation, 'Next beat')
    const previous = button(navigation, 'Previous beat')
    const speaker = button(navigation, 'Replay chord')
    const apply = button(tools, 'Apply chord')
    const undo = button(tools, 'Undo')
    const modes = tools.getByRole('group', { name: 'Editing mode' })
    const pickMode = (mode) => button(modes, mode).tap()
    const activeMode = modes.locator('[aria-pressed="true"]')
    const selectSlot = (index) => page.locator('#chart-area .slot-hit-area').nth(index).tap()
    const selected = page.locator('#chart-area .slot-group--selected')
    const selectedId = () => selected.getAttribute('data-slot-id')
    const scoreText = async (index) => (await page.locator('#chart-area .slot-group').nth(index).locator('.chord-symbol').textContent()).trim()
    const exportAndReturn = async (name) => {
      const chart = await exportMobileChart(page, join(proof, name))
      await menu.tap()
      return chart
    }
    await selectSlot(0)
    await button(tools, 'C').waitFor()
    const contract = await mobileEntryContract(tools, baseline)
    if (baseline) {
      assert.throws(contract.assertPresent, /Mobile entry surfaces missing/)
      assert.deepEqual(contract.observed, { chordField: 0, slashBass: 0 })
      return { viewport: [390, 844], chart: 'Autumn Leaves', editableSelectedBeat: await button(tools, 'C').isEnabled(),
        ...contract.observed, outcome: 'Expected presence assertion fails on the built pinned base' }
    }
    contract.assertPresent()

    const fixture = await exportAndReturn('mobile-entry-source.json')
    fixture.meta.title = 'Mobile entry audition'
    fixture.meta.notationDisplay = 'chords'
    fixture.sections = fixture.sections.slice(0, 1)
    fixture.sections[0].measures = fixture.sections[0].measures.slice(0, 2)
    const beats = fixture.sections[0].measures.flatMap((m) => m.beats)
    assert.equal(beats.length, 8)
    const slots = beats.map((beat) => beat.slots[0])
    for (const [index, slot] of slots.entries()) {
      slot.chord = [1, 4].includes(index) ? { root: 'C', quality: 'maj' }
        : index === 5 ? { root: 'G', quality: 'maj' } : null
      slot.nashvilleChord = null
      slot.noChord = index === 3
    }
    slots[4].slash.articulation = 'accent'

    const viewports = []
    for (const [width, height] of [[320, 568], [375, 667], [390, 844]]) {
      await openSample(page, width, height)
      await importMobileChart(page, fixture, 'mobile-entry.json')
      const nav = []
      for (const mode of ['Chord', 'Rhythm', 'Properties']) {
        await selectSlot(4)
        await pickMode(mode)
        const hasSpeaker = mode === 'Chord'
        assert.equal(await speaker.count(), Number(hasSpeaker))
        nav.push({ mode, ...await mobileNavGeometry(previous, next, width, height, hasSpeaker ? speaker : undefined) })
        await navigation.screenshot({ path: join(proof, `mobile-nav-${width}-${mode.toLowerCase()}.png`) })
        await next.tap()
        assert.equal(await selectedId(), slots[5].id)
        assert.equal(await activeMode.textContent(), mode === 'Properties' ? 'Rhythm' : mode)
        assert.equal(await field.and(page.locator(':focus')).count(), 0)
        await pickMode(mode)
        await previous.tap()
        assert.equal(await selectedId(), slots[4].id)
        assert.equal(await field.and(page.locator(':focus')).count(), 0)
        await selectSlot(0)
        await pickMode(mode)
        assert.equal(await previous.isDisabled(), true)
        assert.equal(await next.isEnabled(), true)
        await selectSlot(7)
        await pickMode(mode)
        assert.equal(await previous.isEnabled(), true)
        assert.equal(await next.isDisabled(), true)
      }
      await pickMode('Chord')
      await field.fill('Am7')
      assert.equal(await next.count(), 0)
      await apply.tap()
      assert.equal(await scoreText(7), 'Am7')
      assert.equal(await selectedId(), slots[7].id)
      assert.equal(await next.isDisabled(), true)
      assert.equal(await field.and(page.locator(':focus')).count(), 0)
      await undo.tap()
      assert.equal(await field.inputValue(), '')
      await selectSlot(4)
      assert.equal(await field.inputValue(), 'C')
      const before = await mobileDockGeometry(page)
      await page.screenshot({ path: join(proof, `mobile-entry-${width}.png`) })
      await page.keyboard.press('Tab')
      await previous.focus()
      await isFocused(previous.and(page.locator(':focus-visible')))
      await page.keyboard.press('Tab')
      await isFocused(speaker.and(page.locator(':focus-visible')))
      await page.keyboard.press('Tab')
      await isFocused(field)
      await page.keyboard.press('Tab')
      await isFocused(next.and(page.locator(':focus-visible')))
      await field.tap()
      await isFocused(field)
      await field.fill('C/E')
      await next.tap()
      assert.equal(await selectedId(), slots[5].id)
      assert.equal(await scoreText(4), 'C/E')
      const after = await mobileDockGeometry(page)
      if (width === 320) await page.screenshot({ path: join(proof, 'mobile-entry-320-after.png') })
      const file = `mobile-entry-${width}.json`
      const exported = await exportAndReturn(file)
      assert.deepEqual(exported.sections[0].measures[1].beats[0].slots[0], {
        ...slots[4], chord: { root: 'C', quality: 'maj', bass: 'E' },
      })
      await undo.tap()
      assert.equal(await scoreText(4), 'C')
      await undo.tap()
      await page.getByRole('img', { name: 'Chord chart: Autumn Leaves' }).waitFor()
      assert.equal(await undo.isDisabled(), true)
      viewports.push({ width, height, nav, before, after, typedSlash: file, undo: 'C/E → C' })
    }

    await importMobileChart(page, fixture, 'mobile-entry-guards.json')
    await selectSlot(0)
    assert.match(await field.getAttribute('placeholder'), /^Blank/)
    await next.tap()
    assert.equal(await field.inputValue(), 'C')
    await next.tap()
    assert.equal(await field.getAttribute('placeholder'), 'Inherited: C')
    await next.tap()
    assert.equal(await field.getAttribute('placeholder'), 'N.C.')
    await next.tap()
    assert.equal(await selectedId(), slots[4].id)

    await field.fill('G#7')
    await button(tools, 'Close tools').tap()
    await button(tools, 'Tools').tap()
    assert.equal(await field.inputValue(), 'C')
    for (const mode of ['Rhythm', 'Properties']) {
      await field.fill('G#7')
      await button(tools, mode).tap()
      assert.equal(await field.count(), 0)
      await button(tools, 'Chord').tap()
      assert.equal(await field.inputValue(), 'C')
    }
    await field.fill('G#7')
    await selectSlot(5)
    assert.equal(await field.inputValue(), 'G')
    await previous.tap()
    assert.equal(await field.inputValue(), 'C')
    await field.fill('Q-invalid')
    await next.tap()
    assert.equal(await selectedId(), slots[4].id)
    assert.equal(await field.getAttribute('aria-invalid'), 'true')
    assert.equal(await field.inputValue(), 'Q-invalid')
    assert.match(await tools.getByRole('alert').textContent(), /Invalid/i)
    assert.equal(await scoreText(4), 'C')

    await field.fill('C/E')
    await field.press('Enter')
    assert.equal(await selectedId(), slots[5].id)
    await isFocused(field)
    await page.keyboard.insertText('D♭m7')
    assert.equal(await field.inputValue(), 'D♭m7')
    await page.keyboard.press('Enter')
    await page.keyboard.insertText('F7♭9')
    await page.keyboard.press('Enter')
    assert.equal(await selectedId(), slots[7].id)
    await page.keyboard.insertText('A♯')
    await page.keyboard.press('Enter')
    await isFocused(field)
    assert.equal(await selectedId(), slots[7].id)
    assert.equal(await next.isDisabled(), true)
    const typed = await exportAndReturn('mobile-entry-rapid.json')
    const typedSlots = typed.sections[0].measures.flatMap((m) => m.beats.map((b) => b.slots[0]))
    assert.deepEqual(typedSlots.slice(0, 4), slots.slice(0, 4))
    assert.deepEqual(typedSlots.slice(4).map((s) => s.chord), [
      { root: 'C', quality: 'maj', bass: 'E' }, { root: 'Db', quality: 'min7' },
      { root: 'F', quality: 'dom7', extensions: ['b9'] }, { root: 'A#', quality: 'maj' },
    ])

    for (let i = 0; i < 4; i++) await undo.tap()
    await page.getByRole('img', { name: 'Chord chart: Mobile entry audition' }).waitFor()
    assert.equal(await scoreText(4), 'C')
    await undo.tap()
    await page.getByRole('img', { name: 'Chord chart: Autumn Leaves' }).waitFor()
    assert.equal(await undo.isDisabled(), true, 'Navigation, invalid text, or a discarded draft added history')

    await importMobileChart(page, fixture, 'mobile-entry-restore.json')
    await selectSlot(0)
    await button(tools, 'A').tap()
    await field.fill('G#7')
    const replacement = structuredClone(fixture)
    replacement.meta.title = 'Same slot IDs, new document'
    await importMobileChart(page, replacement, 'mobile-entry-replacement.json')
    assert.equal(await selectedId(), slots[0].id)
    assert.equal(await field.inputValue(), '')
    assert.equal(await button(tools, 'A').getAttribute('aria-pressed'), 'false')
    assert.equal(await button(builder(tools), 'maj').isDisabled(), true)
    await undo.tap()
    await page.getByRole('img', { name: 'Chord chart: Mobile entry audition' }).waitFor()

    await selectSlot(4)
    await button(tools, 'Rhythm').tap()
    await button(tools, 'Rest').tap()
    await button(tools, 'Properties').tap()
    await tools.getByLabel('Lyrics', { exact: true }).fill('Beat belongs here')
    await button(tools, 'Chord').tap()
    const props = await exportAndReturn('mobile-entry-rhythm-properties.json')
    const editedBeat = props.sections[0].measures[1].beats[0]
    assert.equal(editedBeat.lyrics, 'Beat belongs here')
    assert.equal(editedBeat.slots[0].slash.rest, true)
    assert.deepEqual(editedBeat.slots[0].chord, slots[4].chord)

    const nashville = structuredClone(fixture)
    nashville.meta.title = 'Nashville mobile audition'
    nashville.meta.notationDisplay = 'nashville'
    await importMobileChart(page, nashville, 'mobile-entry-nashville.json')
    await selectSlot(0)
    await field.fill('4m7')
    await next.tap()
    assert.equal(await selectedId(), slots[1].id)
    assert.equal(await page.locator('#chart-area .nashville-number').first().textContent(), '4m7')
    const numeric = await exportAndReturn('mobile-entry-nashville.json')
    assert.deepEqual(numeric.sections[0].measures[0].beats[0].slots[0].nashvilleChord, { degree: '4', quality: 'min7' })
    await previous.tap()
    await button(builder(tools), '9').tap()
    assert.equal(await page.locator('#chart-area .nashville-number').first().textContent(), '4m9')
    const builtNumber = await exportAndReturn('mobile-entry-nashville-builder.json')
    assert.deepEqual(builtNumber.sections[0].measures[0].beats[0].slots[0], {
      ...slots[0], nashvilleChord: { degree: '4', quality: 'min9' },
    })

    const builderProof = await checkMobileBuilder(page, fixture)
    return { viewports, builder: builderProof, guards: 'Blank, written, inherited and N.C. navigation left history clean. Invalid text did not move or write. Close, mode switch, new selection and same-ID import discarded drafts.',
      keyboard: 'Enter wrote C/E, D♭m7, F7♭9 and A♯ without refocusing or wrapping', nashville: 'Typed 4m7 and used the 9 key to build 4m9 without converting the stored number',
      rhythmAndProperties: 'Rest and Lyrics changed in JSON without modifying the chord' }
  } finally {
    await phone.close()
  }
}

async function mobileNavGeometry(previous, next, width, height, speaker) {
  const left = await hitTarget(previous, width, height)
  const right = await hitTarget(next, width, height)
  assert.deepEqual([left.width, right.width, left.height, right.height], [44, 44, 44, 44])
  assert.equal(left.y, right.y)
  assert.equal(left.x, 8)
  assert.equal(left.x, width - right.x - right.width)
  const replay = speaker ? await hitTarget(speaker, width, height) : undefined
  if (replay) assert.deepEqual(replay, { x: left.x + left.width + 4, y: left.y, width: 44, height: 44 })
  const readIcon = (button) => button.evaluate((el) => {
    const svg = el.querySelector('svg[aria-hidden="true"]')
    const path = svg.querySelector('path')
    const { width, height } = svg.getBoundingClientRect()
    const { backgroundColor, color, opacity } = getComputedStyle(el)
    const { stroke, strokeWidth } = getComputedStyle(path)
    const points = [0, 0.5, 1].map((position) => {
      const { x, y } = path.getPointAtLength(path.getTotalLength() * position)
      return [x, y]
    })
    return { width, height, text: el.textContent.trim(), backgroundColor, color, opacity, stroke, strokeWidth, points }
  })
  const { points: leftPoints, ...leftStyle } = await readIcon(previous)
  const { points: rightPoints, ...rightStyle } = await readIcon(next)
  assert.deepEqual(leftStyle, rightStyle)
  assert.equal(leftStyle.backgroundColor, 'rgba(0, 0, 0, 0)')
  assert.deepEqual([leftStyle.width, leftStyle.height, leftStyle.text], [22, 22, ''])
  assert.deepEqual(leftPoints, [[15, 18], [9, 12], [15, 6]])
  assert.deepEqual(rightPoints, leftPoints.map(([x, y]) => [24 - x, y]))
  return { left, right, replay, iconStyle: leftStyle, leftPoints, rightPoints }
}

async function checkMobileBuilder(page, fixture) {
  await openSample(page, 390, 844)
  await importMobileChart(page, fixture, 'mobile-builder.json')
  const tools = page.locator('.mobile-keyboard')
  const keys = builder(tools)
  const key = (label) => button(keys, label)
  const undo = button(tools, 'Undo')
  const disclosure = extensions(tools)
  const summary = disclosure.locator('summary')
  const bass = slashBass(disclosure)
  const slot = (index) => page.locator('#chart-area .slot-hit-area').nth(index)
  const chord = page.locator('#chart-area .slot-group--selected .chord-symbol')
  const expectShape = async (text, pressed) => {
    assert.equal((await chord.textContent()).trim(), text)
    assert.deepEqual(await keys.locator('[aria-pressed="true"]').allTextContents(), pressed)
    assert.equal(await chordField(tools).evaluate((el) => el === document.activeElement), false)
  }
  await slot(0).tap()
  await button(tools, 'C').tap()
  assert.equal(await chord.count(), 0)
  await undo.tap()
  await page.getByRole('img', { name: 'Chord chart: Autumn Leaves' }).waitFor()
  assert.equal(await undo.isDisabled(), true)
  await button(page, 'Editor menu').tap()
  await button(page, 'Redo').tap()
  await button(page, 'Editor menu').tap()
  await button(tools, 'C').tap()
  await key('7').tap()
  await expectShape('C7', ['7'])
  await key('9').tap()
  await expectShape('C9', ['7', '9'])
  await undo.tap()
  await expectShape('C7', ['7'])
  await key('maj').tap()
  await expectShape('Cmaj7', ['maj', '7'])
  await key('9').tap()
  await expectShape('Cmaj9', ['maj', '7', '9'])
  await key('9').tap()
  await expectShape('Cmaj7', ['maj', '7'])
  await key('7').tap()
  await expectShape('C', ['maj'])
  await key('maj').tap()
  await undo.tap()
  await expectShape('Cmaj7', ['maj', '7'])
  await key('maj').tap()
  await expectShape('C7', ['7'])
  await key('min').tap()
  await expectShape('Cm7', ['min', '7'])
  await key('9').tap()
  await expectShape('Cm9', ['min', '7', '9'])
  await key('9').tap()
  await expectShape('Cm7', ['min', '7'])
  await key('min').tap()
  await expectShape('C7', ['7'])
  assert.equal(await key('sus').isEnabled(), true)
  await key('dim').tap()
  await expectShape('Cdim7', ['dim', '7'])
  assert.equal(await key('9').isDisabled(), true)
  assert.equal(await tools.getByText('dim 9 unavailable', { exact: true }).count(), 0)
  await key('7').tap()
  await expectShape('Cdim', ['dim'])
  await key('sus').tap()
  await expectShape('Csus4', ['sus'])
  await key('7').tap()
  await expectShape('C7sus', ['sus', '7'])
  await key('9').tap()
  await expectShape('C9sus', ['sus', '7', '9'])
  await key('9').tap()
  await expectShape('C7sus', ['sus', '7'])
  await key('7').tap()
  await expectShape('Csus4', ['sus'])

  await slot(4).tap()
  await summary.tap()
  const types = disclosure.getByRole('group', { name: 'Extensions and bass options' })
  await button(types, 'add9').tap()
  await expectShape('Cadd9', [])
  await button(types, 'm7♭5').tap()
  await expectShape('Cm7b5', [])
  await button(types, 'm7♭5').tap()
  await undo.tap()
  await expectShape('Cadd9', [])
  await key('maj').tap()
  await expectShape('C', ['maj'])
  await bass.selectOption('E')
  await expectShape('C/E', ['maj'])
  await summary.tap()
  assert.match(await summary.textContent(), /\/E/)
  await summary.tap()
  await bass.selectOption('')
  await expectShape('C', ['maj'])
  await button(disclosure, '♭9').tap()
  await expectShape('Cb9', ['maj'])
  assert.equal(await button(disclosure, '♯9').getAttribute('aria-pressed'), 'false')
  await button(disclosure, '♯9').tap()
  await expectShape('Cb9#9', ['maj'])
  assert.equal(await button(disclosure, '♭9').getAttribute('aria-pressed'), 'true')
  assert.equal(await button(disclosure, '♯9').getAttribute('aria-pressed'), 'true')
  await button(disclosure, '♭9').tap()
  await expectShape('C#9', ['maj'])
  await button(disclosure, '♭9').tap()
  await button(disclosure, '♭5').tap()
  assert.equal(await button(disclosure, 'no5').isDisabled(), true)
  assert.equal(await button(disclosure, '♭5').getAttribute('aria-pressed'), 'true')
  await button(disclosure, '♯5').tap()
  assert.equal(await button(disclosure, '♭5').getAttribute('aria-pressed'), 'false')
  assert.equal(await button(disclosure, 'no5').isDisabled(), true)
  assert.equal(await button(disclosure, 'no5').getAttribute('aria-pressed'), 'false')
  await bass.selectOption('Gb')
  await summary.tap()
  assert.match(await summary.textContent(), /♭9♯9 ♯5 \/G♭/)
  await page.screenshot({ path: join(proof, 'mobile-entry-modifiers.png') })
  await key('7').tap()
  await expectShape('C7b9#9#5/Gb', ['7'])
  await key('min').tap()
  await expectShape('Cm7b9#9#5/Gb', ['min', '7'])
  const file = 'mobile-entry-builder.json'
  const exported = await exportMobileChart(page, join(proof, file))
  const original = fixture.sections[0].measures[1].beats[0].slots[0]
  assert.deepEqual(exported.sections[0].measures[1].beats[0].slots[0], {
    ...original, chord: { root: 'C', quality: 'min7', extensions: ['b9#9', '#5'], bass: 'Gb' },
  })
  await button(page, 'Editor menu').tap()
  await undo.tap()
  await expectShape('C7b9#9#5/Gb', ['7'])

  // An inherited slash keeps the bass-walk spelling. Removing a bass-only
  // note restores its full chord, while leaving the other slot fields intact.
  await slot(2).tap()
  if (!(await summary.evaluate((el) => el.parentElement.open))) await summary.tap()
  await bass.selectOption('Ab')
  assert.equal((await chord.textContent()).trim(), '/Ab')
  const slash = await exportMobileChart(page, join(proof, 'mobile-entry-bass-only.json'))
  assert.deepEqual(slash.sections[0].measures[0].beats[2].slots[0].chord, {
    root: 'C', quality: 'maj', bass: 'Ab', bassOnly: true,
  })
  await button(page, 'Editor menu').tap()
  await bass.selectOption('')
  await expectShape('C', ['maj'])
  await summary.tap()
  await tools.locator('summary', { hasText: 'Chord actions' }).tap()
  await button(tools, 'Clear').tap()
  assert.equal(await chord.count(), 0)
  await undo.tap()
  await expectShape('C', ['maj'])
  await button(tools, 'Redo').tap()
  assert.equal(await chord.count(), 0)
  return { file, slashBass: 'C → C/E → C; inherited C → /Ab → C', actions: 'Clear → Undo → Redo',
    sequences: ['C7 → C9', 'C7 → Cmaj7 → Cmaj9 → Cmaj7 → C', 'C7 → Cm7 → Cm9 → Cm7',
      'C7 → Cdim7 → Cdim → Csus4 → C7sus → C9sus → C7sus → Csus4'],
    modifiers: 'Direct ♭9/♯9, combined b9#9, fifth exclusivity, bass/slot preservation, and one Undo' }
}

async function checkMobileReviewFixes(browser, baseline = false) {
  const phone = await browser.newContext({ deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-AU' })
  phone.setDefaultTimeout(8000)
  await blockExternal(phone)
  try {
    const page = await phone.newPage()
    await openSample(page, 320, 568)
    const menu = button(page, 'Editor menu')
    const tools = page.locator('.mobile-keyboard')
    const keys = builder(tools)
    const key = (label) => button(keys, label)
    const field = chordField(tools)
    const undo = button(tools, 'Undo')
    const selected = page.locator('#chart-area .slot-group--selected')
    const selectSlot = (index) => page.locator('#chart-area .slot-hit-area').nth(index).tap()
    const current = (selector = '.chord-symbol') => selected.locator(selector).textContent().then((text) => text.trim())
    const display = async (notation) => {
      await menu.tap()
      await button(page, `Notation: ${notation}`).tap()
      await menu.tap()
    }
    const download = async (name) => {
      const json = await exportMobileChart(page, join(proof, name))
      await menu.tap()
      return json.sections[0].measures[0].beats.map(({ slots: [slot] }) => slot)
    }
    const fixture = await exportMobileChart(page, join(proof, 'review-source.json'))
    await menu.tap()
    fixture.meta.title = 'Bass-walk regression'
    fixture.meta.key = 'C'
    fixture.meta.notationDisplay = 'chords'
    fixture.sections = fixture.sections.slice(0, 1)
    fixture.sections[0].measures = fixture.sections[0].measures.slice(0, 1)
    const originals = fixture.sections[0].measures[0].beats.map(({ slots: [slot] }) => {
      Object.assign(slot, { chord: null, nashvilleChord: null, noChord: false })
      return slot
    })
    originals[1].slash = { ...originals[1].slash, articulation: 'accent', stemDirection: 'down' }
    const shown = (selector) => Promise.all([current(selector), field.inputValue()])
    const extensionSummary = extensions(tools).locator('summary')
    const bass = slashBass(tools, baseline)
    const expectedBass = ['/E', 'C7/E', 'Cm7/E', 'Dm7/E'].map((text) => [text, text])
    const bassOnly = { root: 'C', quality: 'maj', bass: 'E', bassOnly: true }
    const editedBass = { root: 'D', quality: 'min7', bass: 'E' }

    await importMobileChart(page, fixture, 'review-bass-walk.json')
    await selectSlot(0)
    await field.fill('C')
    await button(tools, baseline ? 'Next' : 'Next beat').tap()
    await extensionSummary.tap()
    await bass.selectOption('E')
    if (!baseline) {
      await bass.selectOption('E')
      await bass.selectOption('G')
      const bassChange = await download('review-bass-only-change.json')
      assert.deepEqual(bassChange[1], { ...originals[1], chord: { ...bassOnly, bass: 'G' } })
      await undo.tap()
    }
    await extensionSummary.tap()
    assert.deepEqual(await shown(), ['/E', '/E'])
    if (!baseline) {
      await key('maj').tap()
      await button(tools, 'C').tap()
      await button(tools, 'Natural').tap()
      assert.deepEqual(await shown(), ['/E', '/E'])
    }
    const bassTransitions = [await shown()]
    for (const [scope, label] of [[keys, '7'], [keys, 'min'], [tools, 'D']]) {
      await button(scope, label).tap()
      bassTransitions.push(await shown())
    }
    await page.screenshot({ path: join(proof, 'review-bass-harmony-320.png') })
    const bassExport = await download('review-bass-harmony.json')
    if (baseline) {
      assert.throws(() => assert.deepEqual(bassTransitions, expectedBass), { code: 'ERR_ASSERTION' })
      assert.deepEqual(bassTransitions, Array(4).fill(['/E', '/E']))
      assert.deepEqual(bassExport[1], { ...originals[1], chord: { ...editedBass, bassOnly: true } })
    } else {
      assert.deepEqual(bassTransitions, expectedBass)
      assert.deepEqual(bassExport[1], { ...originals[1], chord: editedBass })
      for (const expected of expectedBass.slice(0, -1).reverse()) {
        await undo.tap()
        assert.deepEqual(await shown(), expected)
      }
      const restored = await download('review-bass-undo.json')
      assert.deepEqual(restored[1], { ...originals[1], chord: bassOnly })
      await undo.tap()
      assert.equal(await selected.locator('.chord-symbol').count(), 0, 'No-op taps created history')
      assert.equal(await field.getAttribute('placeholder'), 'Inherited: C')

      // An extension tap also changes the visible harmony, without discarding
      // tensions that were carried into the bass walk.
      await selectSlot(0)
      await field.fill('Cmaj#11')
      await field.press('Enter')
      await extensionSummary.tap()
      await bass.selectOption('E')
      await button(extensions(tools), '♭9').tap()
      assert.deepEqual(await shown(), ['C#11b9/E', 'C#11b9/E'])
      const tension = await download('review-bass-tension.json')
      assert.deepEqual(tension[1], {
        ...originals[1], chord: { root: 'C', quality: 'maj', extensions: ['#11', 'b9'], bass: 'E' },
      })
      await undo.tap()
      assert.deepEqual(await shown(), ['/E', '/E'])
    }

    const numbers = structuredClone(fixture)
    numbers.meta.title = 'Number-only regression'
    numbers.meta.notationDisplay = 'nashville'
    const dual = numbers.sections[0].measures[0].beats[2].slots[0]
    dual.chord = { root: 'G', quality: 'min', bass: 'Bb' }
    dual.nashvilleChord = { degree: '4', quality: 'maj7', extensions: ['#11'] }
    await importMobileChart(page, numbers, 'review-numbers.json')
    await selectSlot(0)
    await field.fill('4m7')
    await button(tools, baseline ? 'Next' : 'Next beat').tap()
    await display('Nashville')
    await selectSlot(0)
    assert.deepEqual(await shown(), ['4m7', '4m7'])
    const keyState = async () => ({
      pressed: await keys.locator('[aria-pressed="true"]').allTextContents(),
      ninthEnabled: await key('9').isEnabled(),
    })
    const before = await keyState()
    const expectedBefore = { pressed: ['min', '7'], ninthEnabled: true }
    if (baseline) {
      assert.throws(() => assert.deepEqual(before, expectedBefore), { code: 'ERR_ASSERTION' })
      assert.deepEqual(before, { pressed: [], ninthEnabled: false })
      await button(tools, 'G').tap()
      await key('min').tap()
      assert.deepEqual(await shown(), ['Gm', 'Gm'])
    } else {
      assert.deepEqual(before, expectedBefore)
      if (!(await extensionSummary.evaluate((summary) => summary.parentElement.open))) await extensionSummary.tap()
      assert.equal(await bass.isDisabled(), true)
      await extensionSummary.tap()
      await key('9').tap()
      assert.deepEqual(await shown(), ['4m9', '4m9'])
      assert.deepEqual((await keyState()).pressed, ['min', '7', '9'])
      await page.screenshot({ path: join(proof, 'review-number-in-chords-320.png') })
      await undo.tap()
      assert.deepEqual(await shown(), ['4m7', '4m7'])
      await key('9').tap()
    }
    await display('Chords')
    await display('Chords + Nashville')
    const nashville = await current('.nashville-number--primary')
    const numericExport = await download('review-numeric-edit.json')
    if (baseline) {
      assert.equal(nashville, '4m7')
      assert.deepEqual(numericExport[0], {
        ...originals[0], nashvilleChord: { degree: '4', quality: 'min7' }, chord: { root: 'G', quality: 'min' },
      })
    } else {
      assert.equal(nashville, '4m9')
      assert.deepEqual(numericExport[0], { ...originals[0], nashvilleChord: { degree: '4', quality: 'min9' } })
      await display('Nashville')
      assert.deepEqual(await shown(), ['4m9', '4m9'])
      await selectSlot(2)
      await key('7').tap()
      assert.deepEqual(await shown(), ['Gm7/Bb', 'Gm7/Bb'])
      const chordFirst = await download('review-dual-chords.json')
      assert.deepEqual(chordFirst[2], { ...dual, chord: { ...dual.chord, quality: 'min7' } })
      await display('Chords')
      await display('Chords + Nashville')
      await key('9').tap()
      assert.deepEqual(await shown('.nashville-number--primary'), ['4maj9#11', '4maj9#11'])
      const numberFirst = await download('review-dual-nashville.json')
      assert.deepEqual(numberFirst[2], {
        ...chordFirst[2], nashvilleChord: { ...dual.nashvilleChord, quality: 'maj9' },
      })
    }
    const compact = baseline ? undefined : await checkCompactBassOnly(browser, fixture)
    return { viewport: [320, 568], chromium: browser.version(), baseline, bassTransitions, bass: bassExport[1],
      number: { before, afterSwitch: nashville, stored: numericExport[0] }, compact }
  } finally {
    await phone.close()
  }
}

async function checkCompactBassOnly(browser, source) {
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  desktop.setDefaultTimeout(8000)
  await blockExternal(desktop)
  try {
    const page = await desktop.newPage()
    await openSample(page, 1280, 800)
    const fixture = structuredClone(source)
    fixture.meta.title = 'Compact bass-walk parity'
    const slot = fixture.sections[0].measures[0].beats[0].slots[0]
    slot.chord = { root: 'C', quality: 'maj', bass: 'E', bassOnly: true }
    const chooser = page.waitForEvent('filechooser')
    await button(page, 'Import').click()
    await (await chooser).setFiles({ name: 'compact-bass.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fixture)) })
    const score = page.getByRole('img', { name: `Chord chart: ${fixture.meta.title}` })
    await score.locator('.slot-hit-area').first().click()
    const panel = page.locator('.properties-panel')
    await panel.getByRole('tab', { name: 'Tools' }).click()
    const compact = panel.locator('.touch-controls')
    await button(compact, 'D').click()
    await button(compact, 'm7').click()
    await button(compact, '9').last().click()
    const download = page.waitForEvent('download')
    await button(page, 'Export JSON').click()
    const json = JSON.parse(await readFile(await (await download).path(), 'utf8'))
    const stored = json.sections[0].measures[0].beats[0].slots[0]
    assert.deepEqual(stored, {
      ...slot, chord: { ...slot.chord, root: 'D', quality: 'min7', extensions: ['b9'] },
    })
    return { viewport: [1280, 800], chord: stored.chord }
  } finally {
    await desktop.close()
  }
}

async function checkHttpNewChart(browser) {
  const host = process.env.CHORDEE_HTTP_HOST ?? Object.values(networkInterfaces()).flat()
    .find((entry) => entry?.family === 'IPv4' && !entry.internal)?.address
  assert.ok(host, 'Set CHORDEE_HTTP_HOST to this machine’s non-loopback IPv4 address')
  const http = new URL(`http://${host}:${port}`).origin
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true,
    serviceWorkers: 'block',
  })
  context.setDefaultTimeout(8000)
  try {
    await blockExternal(context, undefined, http)
    const page = await context.newPage()
    const downloads = []
    const errors = []
    page.on('download', (download) => downloads.push(download))
    page.on('pageerror', (error) => errors.push(error.message))
    // This fixture blocks the audio sampler's external startup fetch.
    const unexpectedErrors = () => errors.filter((message) => message !== 'Failed to fetch')
    const sample = page.getByRole('img', { name: 'Chord chart: Autumn Leaves' })
    const untitled = page.getByRole('img', { name: 'Chord chart: Untitled' })
    const dialog = page.getByRole('dialog', { name: 'Start a new chart?' })

    const openNew = async () => {
      await page.goto(http)
      await sample.waitFor()
      assert.equal(await sample.locator('.bar-group').count(), 16)
      await button(page, 'Editor menu').tap()
      await button(page, 'Listen ON').tap()
      await page.locator('.btn-new-score:visible').tap()
      await dialog.waitFor()
    }
    const editNew = async () => {
      await dialog.waitFor({ state: 'hidden' })
      await untitled.waitFor()
      assert.equal(await untitled.locator('.bar-group').count(), 4)
      await untitled.locator('.slot-hit-area').first().tap()
      const tools = page.locator('.mobile-keyboard')
      await button(tools, 'C').tap()
      await button(builder(tools), '7').tap()
      await button(builder(tools), 'maj').tap()
      assert.equal((await untitled.locator('.chord-symbol').first().textContent()).trim(), 'Cmaj7')
    }

    await openNew()
    const capability = await page.evaluate(() => ({
      isSecureContext, randomUUID: typeof crypto.randomUUID, getRandomValues: typeof crypto.getRandomValues,
    }))
    assert.deepEqual(capability, { isSecureContext: false, randomUUID: 'undefined', getRandomValues: 'function' })
    await button(dialog, /^Continue without saving/).tap()
    assert.deepEqual(unexpectedErrors(), [])
    await editNew()
    assert.equal(downloads.length, 0)

    await openNew()
    const downloadEvent = page.waitForEvent('download')
    await button(dialog, /^Export current chart/).tap()
    assert.deepEqual(unexpectedErrors(), [])
    const backup = await downloadEvent
    assert.equal(backup.suggestedFilename(), 'Autumn Leaves.json')
    assert.equal(await backup.failure(), null)
    const backupPath = join(proof, 'http-new-chart-backup.json')
    await backup.saveAs(backupPath)
    const payload = JSON.parse(await readFile(backupPath, 'utf8'))
    assert.equal(payload.meta.title, 'Autumn Leaves')
    assert.equal(payload.sections.reduce((n, section) => n + section.measures.length, 0), 16)
    await editNew()
    assert.equal(downloads.length, 1)
    assert.deepEqual(unexpectedErrors(), [])
    return {
      origin: http, capability, viewport: [390, 844], discardDownloads: 0, exportDownloads: 1, backupPath,
      both: 'Populated Autumn Leaves → dialog closed → 4-bar Untitled → entered Cmaj7',
      blockedExternalFetchErrors: errors.length,
    }
  } finally {
    await context.close()
  }
}

function pdfChunk(path) { return /\/PdfExportDialog\.[\w-]+\.js$/.test(path) }
function button(scope, name, exact = true) { return scope.getByRole('button', { name, exact }) }
async function bg(locator) { return locator.evaluate((el) => getComputedStyle(el).backgroundColor) }
async function box(locator) {
  const rect = await locator.boundingBox()
  assert.ok(rect, 'Expected a rendered element')
  return rect
}
async function hitTarget(locator, width, height, minSize = 43.99) {
  await locator.scrollIntoViewIfNeeded()
  const r = await box(locator)
  assert.ok(r.width >= minSize && r.height >= minSize && r.x >= 0 && r.x + r.width <= width && r.y >= 0 && r.y + r.height <= height, JSON.stringify(r))
  assert.ok(await locator.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  }), 'Target is covered')
  return r
}
async function isFocused(locator) { await locator.and(locator.page().locator(':focus')).waitFor() }
async function count(locator, expected, page) {
  await page.waitForFunction(({ selector, expected }) => document.querySelectorAll(selector).length === expected,
    { selector: '#chart-area .bar-group', expected })
  assert.equal(await locator.count(), expected)
}
async function select(scope, label, option) {
  await scope.getByRole('combobox', { name: label, exact: true }).click()
  await scope.page().getByRole('option', { name: option, exact: true }).click()
}
async function openSample(page, width, height) {
  await page.setViewportSize({ width, height })
  await page.goto(origin)
  await page.getByRole('img', { name: 'Chord chart: Autumn Leaves' }).waitFor()
}
async function openPdf(page) {
  await button(page, 'Export PDF').click()
  const dialog = page.getByRole('dialog', { name: 'Export PDF' })
  await dialog.locator('.preview-page-badge').first().waitFor()
  return dialog
}
async function downloadPdf(page, dialog, label) {
  const event = page.waitForEvent('download', { timeout: 30_000 })
  await button(dialog, 'Download PDF').click()
  const download = await event.catch(async (error) => {
    const messages = await dialog.getByRole('alert').allTextContents()
    throw new Error(`${label} PDF download did not complete${messages.length ? `: ${messages.join('; ')}` : ''}`, { cause: error })
  })
  assert.equal(download.suggestedFilename(), 'Autumn Leaves.pdf')
  assert.equal(await download.failure(), null)
  const file = join(proof, `${label}.pdf`)
  await download.saveAs(file)
  const bytes = await readFile(file)
  assert.match(bytes.subarray(0, 8).toString(), /^%PDF-1\./)
  const info = execFileSync('pdfinfo', [file], { encoding: 'utf8' })
  const pages = Number(info.match(/^Pages:\s+(\d+)/m)?.[1])
  assert.ok(pages > 0)
  await dialog.waitFor({ state: 'hidden' })
  const svgs = await page.evaluate(() => {
    const host = /** @type {Window & { exportSvgs: Promise<string>[] }} */ (window)
    return Promise.all(host.exportSvgs.splice(0))
  })
  assert.equal(svgs.length, pages)
  const embeddedFonts = Object.fromEntries([...svgs[0].matchAll(/font-family:"(\w+)";src:url\(data:[^,]+,([A-Za-z0-9+/=]+)\)/g)]
    .map(([, name, data]) => [name, digest(Buffer.from(data, 'base64'))]))
  const notationGlyphs = svgs.join('').match(/[\uE000-\uF8FF]/g)?.length ?? 0
  return { file, bytes: bytes.length, pages, embeddedFonts, notationGlyphs, paper: info.match(/^Page size:\s+(.*)$/m)?.[1] }
}
async function comparePages(online, offlinePdf, pages) {
  const render = async (pdf, label) => {
    const prefix = join(proof, label)
    execFileSync('pdftoppm', ['-r', '120', '-png', pdf, prefix])
    const digits = String(pages).length
    return Promise.all(Array.from({ length: pages }, async (_, i) => {
      const page = String(i + 1).padStart(digits, '0')
      return digest(await readFile(`${prefix}-${page}.png`))
    }))
  }
  const onlinePages = await render(online, 'online-page')
  assert.deepEqual(await render(offlinePdf, 'offline-page'), onlinePages)
  return onlinePages
}
function contrast(foreground, background) {
  const luminance = (rgb) => rgb.match(/\d+/g).map(Number).map((n) => {
    const x = n / 255
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  }).reduce((total, n, i) => total + n * [0.2126, 0.7152, 0.0722][i], 0)
  const [dark, light] = [luminance(foreground), luminance(background)].sort((a, b) => a - b)
  return (light + 0.05) / (dark + 0.05)
}
async function blockExternal(context, readOnlyFixture, allowedOrigin = origin) {
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin === allowedOrigin) return route.continue()
    if (readOnlyFixture && url.origin === 'https://apps.pepperhorn.com' && url.pathname === '/items/shortcoder') {
      const headers = {
        'access-control-allow-origin': allowedOrigin,
        'access-control-allow-methods': 'GET, OPTIONS',
        'access-control-allow-headers': 'content-type',
      }
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      if (route.request().method() === 'GET') {
        return route.fulfill({
          headers,
          json: { data: [{ id: 'fixture', code: 'readonly', visibility_at_create: 'public', anonymous_payload: readOnlyFixture }] },
        })
      }
    }
    return route.abort()
  })
}
