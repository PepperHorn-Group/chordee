import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { INSTRUMENTS, lookupGuitarChord, positionToMidi } from "@pepperhorn/chordl-guitar"
import { runner } from "./layout-parity/chromium.mjs"

const { chromium } = runner("playwright")
const origin = new URL(process.env.CHORDEE_BROWSER_URL ?? "http://localhost:5570").origin
const baseline = process.env.CHORDEE_BASE_URL && new URL(process.env.CHORDEE_BASE_URL).origin
const out = process.env.CHORDEE_BROWSER_PROOF
assert.ok(out, "Set CHORDEE_BROWSER_PROOF to a proof directory")
await mkdir(out, { recursive: true })
const browser = await chromium.launch()
const evidence = { chromium: browser.version(), geometry: [], midi: [], pdf: {}, parity: {} }
const firstId = "april-bar-1-beat-1-slot"
const repeatId = "april-bar-8-beat-1-slot"
const chartSvg = (page) => page.locator(".chart-zoom-wrapper > svg")
const frames = (page) => chartSvg(page).locator(".inline-guitar-frame")
const frame = (page, id = firstId) => chartSvg(page).locator(`.inline-guitar-frame[data-slot-id="${id}"]`)
const strip = (page) => page.locator(".chart-container > .guitar-frame-strip:visible")
const stripG6 = (page) => strip(page).locator('[data-frame-label="G6"]')
const btn = (scope, name) => scope.getByRole("button", { name, exact: true })

async function readFixture(page, { stress = false, enabled, mode, base = false } = {}) {
  await page.evaluate(async ({ stress, enabled, mode, base }) => {
    const { aprilShowers } = await import("/scripts/fixtures/april-showers.ts")
    const { createBeatSlot } = await import("/src/lib/utils.ts")
    window.chartStore = (await import("/src/lib/store.ts")).useChartStore
    window.playbackStore = (await import("/src/lib/plugins/playback/playback-store.ts")).usePlaybackStore
    const state = window.chartStore.getState()
    state.setViewMode("full")
    state.setGuitarFrameSize(1)
    state.setGuitarFrameStyle("clean")
    state.setTheme("light")
    const chart = aprilShowers()
    if (enabled !== undefined) chart.meta.guitarFrames = { enabled, selections: {} }
    if (stress) {
      const first = chart.sections[0].measures[0].beats[0]
      first.division = "eighth"
      const slot = createBeatSlot()
      slot.id = "adjacent-in-beat"
      slot.chord = { root: "D", quality: "maj", bass: "F#" }
      first.slots.push(slot)
      const lyricBeat = chart.sections[0].measures[0].beats[1]
      lyricBeat.lyrics = "This long phrase wraps in an oversized first bar"
    }
    state.openLocalDocument(chart)
    if (!base && mode) state.setGuitarFrameMode(mode)
  }, { stress, enabled, mode, base })
  await chartSvg(page).filter({ has: page.locator(".bar-group") }).waitFor()
}

async function setup(width, { url = origin, ...fixture } = {}) {
  const mobile = width < 768
  const context = await browser.newContext({
    viewport: { width, height: 844 }, hasTouch: mobile, isMobile: mobile,
    deviceScaleFactor: 2, serviceWorkers: "block",
  })
  await context.addInitScript(() => {
    window.sampler = []
    window.AudioContext = class { state = "running"; currentTime = 0 }
  })
  await context.route("**/*", (route) => {
    const path = new URL(route.request().url())
    if (path.origin !== url) return route.abort()
    if (!path.pathname.endsWith("/smplr.js")) return route.continue()
    return route.fulfill({ contentType: "application/javascript", body: `
      export class Soundfont {
        constructor(_context, { instrument }) { this.instrument = instrument; this.load = Promise.resolve(this); }
        start({ note }) { window.sampler.push([this.instrument, note]); }
        stop() {}
      }
    ` })
  })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.clock.setFixedTime(new Date("2026-12-13T00:00:00Z"))
  await page.goto(url)
  await page.getByRole("img", { name: "Chord chart: Autumn Leaves" }).waitFor()
  await readFixture(page, fixture)
  return { page, async close() { await context.close(); assert.deepEqual(errors, []) } }
}

async function waitForFrames(page, expected = 9) {
  await page.waitForFunction((expected) => {
    const frames = [...document.querySelectorAll(".chart-zoom-wrapper .inline-guitar-frame")]
    return frames.length === expected && frames.every((frame) => frame.dataset.frameState === "ready")
  }, expected)
}

async function changeMode(page, mode, width = 1280) {
  const menu = btn(page, width < 768 ? "Editor menu" : "View options")
  await menu.click()
  await page.getByLabel("Frames", { exact: true }).filter({ visible: true }).selectOption(mode)
  if (width < 768) await menu.click()
  else await page.keyboard.press("Escape")
}

async function geometry(page, width, size, mode, stress = false) {
  const actual = await chartSvg(page).evaluate((svg) => {
    const parent = svg.closest(".chart-container")
    const bounds = parent.getBoundingClientRect()
    const diagrams = [...svg.querySelectorAll(".inline-guitar-frame")]
    const box = (node) => node.getBoundingClientRect()
    const overlaps = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5
      && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5
    const ink = [...svg.querySelectorAll(".slot-group .chord-symbol, .slot-group .nashville-number, .beat-lyric-text, .optional-chord text")]
    const collisions = diagrams.flatMap((diagram, index) => {
      const rect = box(diagram.querySelector(".inline-guitar-frame-target"))
      const others = diagrams.slice(index + 1).map((el) => el.querySelector(".inline-guitar-frame-target"))
      return [...others, ...ink].filter((el) => overlaps(rect, box(el))).map((el) => [
        diagram.dataset.slotId, el.closest("[data-slot-id]")?.getAttribute("data-slot-id"), el.getAttribute("class"), el.textContent,
      ])
    })
    const first = diagrams[0]?.querySelector("svg")
    const grid = [...(first?.querySelectorAll(".bc-frame-string") ?? [])].map((line) => box(line).left)
    return {
      scroll: [document.documentElement, parent].map((el) => [el.clientWidth, el.scrollWidth]),
      overflow: diagrams.filter((diagram) => box(diagram).right > bounds.right + 0.5).map((el) => el.dataset.slotId),
      collisions,
      slots: diagrams.map((el) => el.dataset.slotId),
      primary: [...svg.querySelectorAll(".slot-group:has(.chord-symbol)")].map((slot) => slot.dataset.slotId),
      bars: [...svg.querySelectorAll(".chart-line:has(.bar-group)")].map((line) => line.querySelectorAll(".bar-group").length),
      frameWidth: diagrams[0] && box(diagrams[0].querySelector("rect")).width,
      gridWidth: grid.length ? Math.max(...grid) - Math.min(...grid) : null,
      wrapLines: svg.querySelectorAll(".beat-lyric-text tspan").length,
      scaled: svg.querySelectorAll(".chart-line[transform*=scale]").length,
    }
  })
  assert.deepEqual(actual.collisions, [], JSON.stringify({ width, size, mode, stress }))
  assert.deepEqual(actual.overflow, [])
  for (const [client, scroll] of actual.scroll) assert.equal(scroll, client, JSON.stringify({ width, size, mode, stress }))
  if (mode === "inline" || mode === "both") assert.deepEqual(actual.slots, actual.primary)
  else assert.equal(actual.slots.length, 0)
  if (mode === "inline" && size === 1 && width === 1280 && !stress) {
    assert.deepEqual(actual.bars, [4, 4])
    assert.ok(actual.gridWidth >= 28, `Readable grid: ${actual.gridWidth}px`)
  }
  evidence.geometry.push({ width, size, mode, stress, ...actual })
}

async function checkGeometry(width) {
  const { page, close } = await setup(width)
  try {
    for (const mode of ["off", "strip", "inline", "both"]) {
      await changeMode(page, mode, width)
      for (const size of [0.6, 1, 1.6]) {
        await page.evaluate((size) => window.chartStore.getState().setGuitarFrameSize(size), size)
        if (mode === "inline" || mode === "both") await waitForFrames(page)
        await geometry(page, width, size, mode)
      }
    }
    await changeMode(page, "inline", width)
    await page.evaluate(() => window.chartStore.getState().setGuitarFrameSize(1))
    await waitForFrames(page)
    if (width !== 320) {
      for (const theme of ["light", "dark"]) {
        for (const style of ["clean", "handdrawn"]) {
          await page.evaluate(({ theme, style }) => {
            const state = window.chartStore.getState()
            state.setTheme(theme)
            state.setGuitarFrameStyle(style)
          }, { theme, style })
          await waitForFrames(page)
          assert.equal(await frames(page).first().locator("path.bc-frame-string").count(), style === "handdrawn" ? 6 : 0)
          await page.screenshot({ path: `${out}/april-${width}-${theme}-${style}.png` })
        }
      }
    }
    await readFixture(page, { stress: true, mode: "inline" })
    for (const size of [0.6, 1, 1.6]) {
      await page.evaluate((size) => window.chartStore.getState().setGuitarFrameSize(size), size)
      await waitForFrames(page, 10)
      await geometry(page, width, size, "inline", true)
    }
  } finally {
    await close()
  }
}

async function assertShape(page, id, index, overridden) {
  await waitForFrames(page)
  assert.match(await frame(page, id).getAttribute("data-frame-position"), new RegExp(`^${index}/`))
  assert.equal(await frame(page, id).getAttribute("data-frame-override"), overridden ? "true" : null)
}

async function sampler(page, label, index) {
  const position = lookupGuitarChord("G6").positions[index - 1]
  const expected = [["acoustic_bass", 43], ...positionToMidi(position, INSTRUMENTS.guitar.openMidi)
    .map((note) => ["electric_guitar_jazz", note])]
  await page.waitForFunction((count) => window.sampler.length >= count, expected.length)
  const played = await page.evaluate(() => window.sampler.splice(0))
  assert.deepEqual(played, expected)
  evidence.midi.push({ label, shape: index, played })
}

async function downloadPdf(page, name, mode) {
  await btn(page, "Export PDF").click()
  const dialog = page.getByRole("dialog", { name: "Export PDF" })
  const preview = dialog.locator(".preview-page")
  await preview.first().waitFor()
  if (mode === "inline" || mode === "both") {
    assert.equal(await preview.count(), mode === "both" ? 2 : 1, "Default A4 pagination")
    const inline = preview.locator(".inline-guitar-frame")
    assert.equal(await inline.count(), 9)
    assert.equal(await preview.locator(".pdf-guitar-frame-strip").count(), mode === "both" ? 1 : 0)
    const fingers = (node) => [...node.querySelectorAll("svg circle.finger")].map((finger) => [finger.getAttribute("cx"), finger.getAttribute("cy")])
    const displayed = frame(page)
    const printed = inline.filter({ has: page.locator(".inline-guitar-frame-override") })
    assert.equal(await printed.count(), 1)
    assert.equal(await printed.getAttribute("data-slot-id"), firstId)
    assert.deepEqual(await printed.evaluate(fingers), await displayed.evaluate(fingers))
    assert.ok((await printed.evaluate(fingers)).length > 0)
    const headingGap = await preview.first().evaluate((page) => {
      const title = page.querySelector(".section-name").getBoundingClientRect()
      const frame = page.querySelector(".inline-guitar-frame-target").getBoundingClientRect()
      return frame.top - title.bottom
    })
    assert.ok(headingGap >= 0 && headingGap < 60, `Section heading gap: ${headingGap}px`)
    await preview.first().screenshot({ path: `${out}/${name}-preview.png` })
  }
  const pending = page.waitForEvent("download", { timeout: 30000 })
  await btn(dialog, "Download PDF").click()
  const file = `${out}/${name}.pdf`
  await (await pending).saveAs(file)
  await dialog.waitFor({ state: "hidden" })
  const bytes = await readFile(file)
  assert.match(bytes.subarray(0, 8).toString(), /^%PDF-/)
  return { sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length }
}

async function checkJourney() {
  const { page, close } = await setup(1280, { enabled: true })
  try {
    await stripG6(page).waitFor()
    assert.equal(await frames(page).count(), 0)
    await changeMode(page, "both")
    await assertShape(page, firstId, 1, false)
    await page.evaluate(() => window.playbackStore.setState({ instrument: "guitar", listenMode: true }))
    const hit = (id) => chartSvg(page).locator(`.slot-group[data-slot-id="${id}"] .slot-hit-area`)
    await hit(firstId).click({ force: true })
    await sampler(page, "listen default", 1)
    await frame(page).click()
    await sampler(page, "inline tap", 2)
    await assertShape(page, firstId, 2, true)
    await assertShape(page, repeatId, 1, false)
    await stripG6(page).click()
    await sampler(page, "strip default", 2)
    await assertShape(page, firstId, 2, true)
    await assertShape(page, repeatId, 2, false)
    await stripG6(page).click()
    await sampler(page, "strip default changed again", 3)
    await assertShape(page, firstId, 2, true)
    await assertShape(page, repeatId, 3, false)
    await hit(repeatId).click({ force: true })
    await sampler(page, "listen shared default", 3)
    await hit(firstId).click({ force: true })
    await sampler(page, "listen slot override", 2)
    await frame(page).click({ button: "right" })
    await assertShape(page, firstId, 3, false)
    await btn(page, "Undo").click()
    await assertShape(page, firstId, 2, true)

    const targets = await frames(page).filter({ visible: true }).all()
    await targets[0].focus()
    for (const target of targets.slice(1)) {
      await page.keyboard.press("Tab")
      assert.ok(await target.evaluate((el) => el === document.activeElement))
    }
    await frame(page).focus()
    await page.keyboard.press("Enter")
    await sampler(page, "keyboard Enter", 3)
    await assertShape(page, firstId, 3, true)
    await page.keyboard.press("Space")
    await sampler(page, "keyboard Space", 4)
    await assertShape(page, firstId, 4, true)
    await page.keyboard.press("Delete")
    await assertShape(page, firstId, 3, false)
    await btn(page, "Undo").click()
    await assertShape(page, firstId, 4, true)

    const json = page.waitForEvent("download")
    await btn(page, "Export JSON").click()
    const file = `${out}/april-inline-selections.json`
    await (await json).saveAs(file)
    await page.reload()
    await page.getByRole("img", { name: "Chord chart: Autumn Leaves" }).waitFor()
    const chooser = page.waitForEvent("filechooser")
    await btn(page, "Import").click()
    await (await chooser).setFiles(file)
    await assertShape(page, firstId, 4, true)
    await assertShape(page, repeatId, 3, false)
    evidence.pdf.both = await downloadPdf(page, "april-both", "both")
    await changeMode(page, "inline")
    evidence.pdf.inline = await downloadPdf(page, "april-inline", "inline")
    await page.emulateMedia({ media: "print" })
    assert.equal(await frames(page).filter({ visible: true }).count(), 9)
    assert.equal(await strip(page).count(), 0)
    await page.emulateMedia({ media: "screen" })

    await btn(page, "Compact").click()
    await stripG6(page).waitFor()
    const compact = page.locator(".chart-screen-compact > svg")
    await compact.waitFor()
    assert.equal(await compact.locator(".inline-guitar-frame").count(), 0)
    const geometry = await compact.evaluate((svg) => svg.outerHTML)
    await page.getByLabel("Frames", { exact: true }).filter({ visible: true }).selectOption("off")
    assert.equal(await strip(page).count(), 0)
    assert.equal(await compact.evaluate((svg) => svg.outerHTML), geometry)
    evidence.parity.compact = true
  } finally {
    await close()
  }
}

async function checkMobileReplay() {
  const { page, close } = await setup(390, { mode: "inline" })
  try {
    await waitForFrames(page)
    await page.evaluate(() => window.playbackStore.setState({ instrument: "guitar", listenMode: true }))
    await chartSvg(page).locator(`.slot-group[data-slot-id="${firstId}"] .slot-hit-area`).tap({ force: true })
    await sampler(page, "mobile listen default", 1)
    await btn(page, "Replay chord").tap()
    await sampler(page, "mobile replay creates an override", 2)
    await assertShape(page, firstId, 2, true)
    await btn(page, "Replay chord").tap()
    await sampler(page, "mobile replay advances the override", 3)
    await assertShape(page, firstId, 3, true)
    await assertShape(page, repeatId, 1, false)
  } finally {
    await close()
  }
}

async function checkStripReplay() {
  const { page, close } = await setup(390, { mode: "strip" })
  try {
    const indicator = stripG6(page).locator(".guitar-frame-position")
    await indicator.waitFor()
    await page.evaluate(() => window.playbackStore.setState({ instrument: "guitar", listenMode: true }))
    await chartSvg(page).locator(`.slot-group[data-slot-id="${firstId}"] .slot-hit-area`).tap({ force: true })
    await sampler(page, "strip listen default", 1)
    const sequence = [await indicator.innerText()]
    const replay = btn(page, "Replay chord")
    for (const index of [2, 3]) {
      await replay.tap()
      await sampler(page, "strip replay", index)
      sequence.push(await indicator.innerText())
    }
    const settings = await page.evaluate(() => window.chartStore.getState().chart.meta.guitarFrames)
    assert.deepEqual({ sequence, slotSelections: settings.slotSelections ?? {} }, {
      sequence: ["1/4", "2/4", "3/4"], slotSelections: {},
    })
    const { frets, baseFret } = lookupGuitarChord("G6").positions[2]
    assert.deepEqual(Object.values(settings.selections), [{ frets, baseFret }])
    evidence.stripReplay = sequence
  } finally {
    await close()
  }
}

async function verifyPdfParity() {
  if (!baseline) return
  for (const enabled of [false, true]) {
    const name = enabled ? "strip" : "off"
    const before = await setup(1280, { enabled, url: baseline, base: true })
    const after = await setup(1280, { enabled })
    try {
      const score = (page) => chartSvg(page).evaluate((svg) => svg.outerHTML)
      assert.equal(await score(after.page), await score(before.page))
      const basePdf = await downloadPdf(before.page, `base-${name}`, name)
      const candidatePdf = await downloadPdf(after.page, `candidate-${name}`, name)
      assert.deepEqual(candidatePdf, basePdf)
      evidence.parity[name] = candidatePdf
    } finally {
      await before.close()
      await after.close()
    }
  }
}

try {
  await checkStripReplay()
  for (const width of [320, 390, 1280]) await checkGeometry(width)
  await checkJourney()
  await checkMobileReplay()
  await verifyPdfParity()
  await writeFile(`${out}/browser-evidence.json`, JSON.stringify(evidence, null, 2) + "\n")
  console.log(`${evidence.geometry.length} viewport/mode/size collision checks and ${evidence.midi.length} sampler checks passed.`)
} finally {
  await browser.close()
}
