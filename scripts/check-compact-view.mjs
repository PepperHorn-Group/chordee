// Build with pnpm run check:docs for --serve. Run --size against Astro dev.
// Set CHORDEE_BROWSER_MODULES as in check-editor-browser.md.
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { browserScript, layoutSource, runner } from "./layout-parity/chromium.mjs"

const port = Number(process.env.CHORDEE_BROWSER_PORT ?? 5470)
const origin = `http://localhost:${port}`
const proof = process.env.CHORDEE_BROWSER_PROOF ?? "/tmp/chordee-compact-proof"
const { chromium } = runner("./playwright")
const code = await browserScript(layoutSource("compact.ts").pathname, "compactProof")
const button = (scope, name) => scope.getByRole("button", { name, exact: true })
const score = (page) => page.locator("#chart-area")
const slider = (page) => page.getByRole("slider", { name: "Compact chord size", exact: true })
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex")

async function startServer() {
  const server = spawn(process.execPath, ["scripts/check-editor-browser.mjs", "--serve"], {
    env: { ...process.env, CHORDEE_BROWSER_PORT: String(port) },
    stdio: ["ignore", "pipe", "inherit"],
  })
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject)
      server.once("exit", (status) => reject(new Error(`Preview server exited: ${status}`)))
      server.stdout.once("data", resolve)
    })
    return server
  } catch (error) {
    server.kill()
    throw error
  }
}

async function newContext(browser, width, wake, fixture) {
  const mobile = width < 768
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 800 },
    bypassCSP: !!fixture, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block",
  })
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url())
    if (url.origin === origin) return route.continue()
    if (fixture && url.origin === "https://apps.pepperhorn.com" && url.pathname === "/items/shortcoder") {
      const headers = { "access-control-allow-origin": origin, "access-control-allow-methods": "GET, OPTIONS" }
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers })
      if (route.request().method() === "GET") return route.fulfill({
        headers, json: { data: [{ id: "fixture", code: "readonly", visibility_at_create: "public", anonymous_payload: fixture }] },
      })
    }
    return route.abort()
  })
  await context.addInitScript((mode) => {
    window.wakeEvents = []
    let visibility = "visible"
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility })
    window.setTestVisibility = (value) => {
      visibility = value
      document.dispatchEvent(new Event("visibilitychange"))
    }
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: mode === "missing" ? undefined : {
      async request(type) {
        window.wakeEvents.push(type)
        if (mode === "rejecting") throw new Error("Wake lock denied by fixture")
        return { released: false, async release() {
          this.released = true
          window.wakeEvents.push("release")
        } }
      },
    } })
  }, wake)
  return context
}

async function load(page, path = "/", title = "Autumn Leaves") {
  await page.goto(origin + path)
  await page.getByRole("img", { name: `Chord chart: ${title}`, exact: true }).waitFor()
  await page.evaluate(() => document.fonts.ready)
}

async function toggle(page, mode) {
  await button(page, mode).click()
  await page.waitForFunction((compact) =>
    document.querySelector("#chart-area")?.classList.contains("chart--compact") === compact, mode === "Compact")
}

async function loadFixture(page, chart) {
  const menu = button(page, "Editor menu")
  const mobile = await menu.isVisible()
  if (mobile) await menu.click()
  const choose = page.waitForEvent("filechooser")
  await button(page, "Import").click()
  await (await choose).setFiles({
    name: "fixture.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(chart)),
  })
  await page.getByRole("img", { name: `Chord chart: ${chart.meta.title}`, exact: true }).waitFor()
  if (mobile) await menu.click()
}

async function exportedJson(page) {
  await button(page, "Editor menu").click()
  const event = page.waitForEvent("download")
  await button(page, "Export JSON").click()
  const path = await (await event).path()
  const chart = JSON.parse(await readFile(path, "utf8"))
  const canUndo = await button(page, "Undo").isEnabled()
  await button(page, "Editor menu").click()
  return { chart, canUndo }
}

async function exportedPdf(page, file, mobileFull) {
  if (mobileFull) await button(page, "Editor menu").click()
  await button(page, "Export PDF").click()
  const dialog = page.getByRole("dialog", { name: "Export PDF" })
  await dialog.locator(".preview-page-badge").first().waitFor()
  const event = page.waitForEvent("download")
  await button(dialog, "Download PDF").click()
  await (await event).saveAs(file)
  return readFile(file)
}

async function textInkHeight(locator) {
  return locator.evaluate((el) => {
    return el.getBBox().height * el.getScreenCTM().d
  })
}

async function chordGaps(page) {
  return page.locator(".bar-compact").evaluateAll((bars) => {
    const ctx = document.createElement("canvas").getContext("2d")
    const textInk = (node) => {
      const style = getComputedStyle(node)
      ctx.font = `${style.fontSize} ${style.fontFamily}`
      const m = ctx.measureText(node.textContent)
      return { x: +node.getAttribute("x") - m.actualBoundingBoxLeft,
        right: +node.getAttribute("x") + m.actualBoundingBoxRight,
        top: +node.getAttribute("y") - m.actualBoundingBoxAscent,
        bottom: +node.getAttribute("y") + m.actualBoundingBoxDescent }
    }
    return bars.flatMap((bar) => [...bar.querySelectorAll(".chord-symbol-compact")].map((chord) => {
      const parts = [...chord.querySelectorAll("text")]
      const suffix = parts.filter((part) => part.classList.contains("chord-suffix-compact"))
      const accidental = parts.find((part) => part.classList.contains("chord-accidental-compact"))
      const digits = suffix.flatMap((part, i) => {
        if (i === 0 || !/^\d/.test(part.textContent)) return []
        return [textInk(part).x - textInk(suffix[i - 1]).right]
      })
      const box = chord.getBBox()
      const x = chord.transform.baseVal.getItem(0).matrix.e
      const next = chord.nextElementSibling?.classList.contains("chord-symbol-compact") ? chord.nextElementSibling : null
      return {
        chord: chord.getAttribute("data-chord"), digits,
        accidental: accidental && suffix.length ? Math.min(...suffix.map((part) => textInk(part).top)) - textInk(accidental).bottom : null,
        start: x + box.x,
        right: x + box.x + box.width,
        nextX: next && next.transform.baseVal.getItem(0).matrix.e + next.getBBox().x,
        barEnd: +bar.querySelectorAll(":scope > .barline text")[1].getAttribute("x"),
      }
    }))
  })
}

async function accidentalInk(page) {
  return page.locator(".chord-symbol-compact").evaluateAll((chords) => {
    const ctx = document.createElement("canvas").getContext("2d")
    // Accept the staff forms here so the old build reaches the ink assertions.
    const isAccidental = (el) => /[\uE260-\uE262\uED60-\uED62]/.test(el.textContent)
    const measure = (part) => {
      const { fontSize, fontFamily } = getComputedStyle(part)
      ctx.font = `${fontSize} ${fontFamily}`
      const ink = ctx.measureText(part.textContent)
      const { d, f } = part.getScreenCTM()
      const baseline = +part.getAttribute("y") * d + f
      return { baseline, top: baseline - ink.actualBoundingBoxAscent * d,
        bottom: baseline + ink.actualBoundingBoxDescent * d, size: parseFloat(fontSize), fontFamily }
    }
    return chords.flatMap((chord) => {
      const parts = [...chord.querySelectorAll("text")]
      const label = chord.getAttribute("data-chord")
      const suffix = parts.filter((el) => el.classList.contains("chord-suffix-compact"))
      return parts.flatMap((part, i) => {
        if (!isAccidental(part)) return []
        const ink = measure(part)
        let target, neighbour, role, stackGap = null
        if (part.classList.contains("chord-accidental-compact")) {
          // The root accidental is on the raised tier above the suffix, not on the inline baseline.
          neighbour = measure(parts[0])
          const suffixTop = Math.min(...suffix.map((el) => measure(el).top))
          target = Math.min(neighbour.baseline - 0.35 * (neighbour.baseline - neighbour.top), suffixTop - 2.25)
          stackGap = Number.isFinite(suffixTop) ? suffixTop - ink.bottom : null
          role = "root"
        } else if (part.classList.contains("chord-bass-compact")) {
          neighbour = measure(parts[i - 1])
          target = neighbour.baseline
          role = label.startsWith("/") ? "bass-only" : "bass"
        } else {
          neighbour = measure(parts[i + 1])
          target = neighbour.baseline
          role = "extension"
        }
        return [{ label, role, glyph: part.textContent.codePointAt(0).toString(16), fontFamily: ink.fontFamily,
          size: ink.size, neighbourSize: neighbour.size, offset: ink.bottom - target, stackGap }]
      })
    })
  })
}

function assertAccidentalInk(samples) {
  assert.ok(samples.length, "No rendered accidentals measured")
  const root = samples.find(({ role }) => role === "root")
  const failures = samples.filter(({ role, offset, stackGap, size, neighbourSize }) =>
    Math.abs(offset) > 1 || (stackGap !== null && stackGap < 2) ||
    Math.abs(size - neighbourSize) >= 0.05 ||
    (root && (role === "bass" || role === "bass-only") && size !== root.size))
  assert.ok(!failures.length, `Accidental baseline or size: ${JSON.stringify(failures)}`)
}

async function checkAccidentalFixture(browser, fixture, font) {
  const context = await newContext(browser, 360, "present")
  try {
    const page = await context.newPage()
    await load(page)
    await loadFixture(page, fixture)
    await toggle(page, "Compact")
    const loaded = await page.evaluate(async (musicFont) => Promise.all(
      [`${musicFont}Text`, musicFont].map(async (family) => {
        try {
          const faces = await document.fonts.load(`29px ${family}`, "\uED60\uED61\uED62")
          return { family, status: faces[0]?.status }
        } catch {
          return { family, status: "rejected" }
        }
      })), font)
    await page.screenshot({ path: join(proof, `accidentals-${font.toLowerCase()}-360.png`) })
    const samples = await accidentalInk(page)
    assert.equal(samples.length, 12, JSON.stringify(samples))
    assert.ok(samples.every(({ fontFamily }) => fontFamily.startsWith(`${font}Text`)), JSON.stringify(samples))
    const session = await context.newCDPSession(page)
    await session.send("DOM.enable")
    await session.send("CSS.enable")
    const { root } = await session.send("DOM.getDocument")
    const { nodeId } = await session.send("DOM.querySelector", {
      nodeId: root.nodeId, selector: ".chord-accidental-compact",
    })
    const { fonts: platformFonts } = await session.send("CSS.getPlatformFontsForNode", { nodeId })
    return { loaded, samples, platformFonts }
  } finally {
    await context.close()
  }
}

async function checkReviewRhythm(browser, fixture) {
  const context = await newContext(browser, 360, "present")
  try {
    const page = await context.newPage()
    await load(page)
    await loadFixture(page, fixture)
    await toggle(page, "Compact")
    await page.screenshot({ path: join(proof, "review-rhythm-360.png") })
    return await page.locator(".bar-compact").evaluateAll((bars) => {
      const canvas = document.createElement("canvas").getContext("2d")
      const edges = (node) => {
        const { a, d, e, f } = node.getScreenCTM()
        const style = getComputedStyle(node)
        if (node.tagName === "text") {
          canvas.font = `${style.fontSize} ${style.fontFamily}`
          canvas.textAlign = style.textAnchor === "middle" ? "center" : "left"
          const ink = canvas.measureText(node.textContent)
          const y = Number(node.getAttribute("y"))
          const x = Number(node.getAttribute("x"))
          return { top: (y - ink.actualBoundingBoxAscent) * d + f, bottom: (y + ink.actualBoundingBoxDescent) * d + f,
            left: (x - ink.actualBoundingBoxLeft) * a + e, right: (x + ink.actualBoundingBoxRight) * a + e }
        }
        const { x, y, width, height } = node.getBBox()
        const stroke = style.stroke === "none" ? 0 : parseFloat(style.strokeWidth) / 2
        return { top: (y - stroke) * d + f, bottom: (y + height + stroke) * d + f,
          left: (x - stroke) * a + e, right: (x + width + stroke) * a + e }
      }
      const union = (nodes) => {
        const bounds = [...nodes].map(edges)
        return { top: Math.min(...bounds.map(({ top }) => top)), bottom: Math.max(...bounds.map(({ bottom }) => bottom)) }
      }
      const gap = (mark, music, down) => down ? mark.top - music.bottom : music.top - mark.bottom
      return bars.map((bar, index) => {
        const down = [1, 3, 4, 5].includes(index)
        const music = bar.querySelectorAll(".beamed-slash-stem, .beamed-slash-beam, .slash-stem")
        const wedge = bar.querySelector(".beamed-slash-articulation--marcato")
        const number = bar.querySelector(".triplet-compact")
        const bracket = bar.querySelectorAll(".tuplet-bracket-compact")
        const bounds = union(music)
        const numberInk = number ? edges(number) : null
        const [leftArm, rightArm] = [...bracket].map(edges)
        const bracketNumber = numberInk && leftArm && rightArm
          ? Math.min(numberInk.left - leftArm.right, rightArm.left - numberInk.right) : null
        return { index, direction: down ? "down" : "up", beams: bar.querySelectorAll(".beamed-slash-beam").length,
          marcato: wedge ? gap(edges(wedge), bounds, down) : null,
          tuplet: numberInk ? gap(numberInk, bounds, down) : null,
          bracket: bracket.length ? gap(union(bracket), bounds, down) : null, bracketNumber }
      })
    })
  } finally {
    await context.close()
  }
}

async function rhythmGaps(page) {
  return page.locator(".bar-compact").evaluateAll((bars) => {
    const ctx = document.createElement("canvas").getContext("2d")
    const bounds = (nodes) => {
      const xs = [], ys = []
      for (const node of nodes) {
        const matrix = node.getScreenCTM()
        const style = getComputedStyle(node)
        let { x, y, width, height } = node.getBBox()
        if (node.tagName === "text") {
          ctx.font = `${style.fontSize} ${style.fontFamily}`
          ctx.textAlign = style.textAnchor === "middle" ? "center" : "left"
          const ink = ctx.measureText(node.textContent)
          x = +node.getAttribute("x") - ink.actualBoundingBoxLeft
          y = +node.getAttribute("y") - ink.actualBoundingBoxAscent
          width = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight
          height = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent
        } else if (style.stroke !== "none") {
          const half = parseFloat(style.strokeWidth) / 2
          x -= half
          y -= half
          width += 2 * half
          height += 2 * half
        }
        xs.push(x * matrix.a + matrix.e, (x + width) * matrix.a + matrix.e)
        ys.push(y * matrix.d + matrix.f, (y + height) * matrix.d + matrix.f)
      }
      return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
    }
    return bars.map((bar) => {
      const events = [...bar.querySelectorAll(".rhythm-event-compact, .beamed-slash-note")]
        .map((event) => ({ kind: event.querySelector(".slash-flag") ? "flag" : event.querySelector(".slot-rest-symbol") ? "rest" : "note",
          ...bounds(event.querySelectorAll("line,path,text,circle")) }))
        .sort((a, b) => a.left - b.left)
      const stems = bar.querySelectorAll(".slash-stem, .beamed-slash-stem, .slash-flag, .beamed-slash-beam")
      const chords = bar.querySelectorAll(".chord-symbol-compact text")
      return { events: events.map(({ kind }) => kind), gaps: events.slice(1).map((item, i) => item.left - events[i].right),
        vertical: stems.length && chords.length ? bounds(stems).top - bounds(chords).bottom : null,
        lyricClear: bar.querySelector(".lyric-compact") && events.length
          ? bounds(bar.querySelectorAll(".lyric-compact")).top - Math.max(...events.map(({ bottom }) => bottom))
          : null }
    })
  })
}

async function sizeMetrics(page) {
  return score(page).evaluate((svg) => {
    const context = document.createElement("canvas").getContext("2d")
    const frame = svg.closest(".chart-container")
    const sectionRows = new Map()
    let minGap = Infinity
    let chartOverrun = 0
    let smallestRowScale = 1
    const svgBox = svg.getBoundingClientRect()
    const position = (node, x) => node.getScreenCTM().a * x + node.getScreenCTM().e
    for (const row of svg.querySelectorAll(".system-compact")) {
      const bars = Array.from(row.querySelectorAll(".bar-compact"))
      const section = bars[0].dataset.sectionId
      const counts = sectionRows.get(section) ?? []
      counts.push(bars.length)
      sectionRows.set(section, counts)
      smallestRowScale = Math.min(smallestRowScale, row.getCTM().a)
      for (const bar of bars) {
        const barlines = bar.querySelectorAll(":scope > .barline text")
        const start = position(barlines[0], Number(barlines[0].getAttribute("x")))
        const end = position(barlines[1], Number(barlines[1].getAttribute("x")))
        const chords = Array.from(bar.querySelectorAll(".chord-symbol-compact"), (chord) => {
          let left = Infinity
          let right = -Infinity
          for (const node of chord.querySelectorAll("text")) {
            const style = getComputedStyle(node)
            context.font = `${style.fontSize} ${style.fontFamily}`
            const ink = context.measureText(node.textContent)
            const x = Number(node.getAttribute("x"))
            left = Math.min(left, position(node, x - ink.actualBoundingBoxLeft))
            right = Math.max(right, position(node, x + ink.actualBoundingBoxRight))
          }
          return { left, right }
        }).sort((a, b) => a.left - b.left)
        let previousEdge = start
        for (const chord of chords) {
          minGap = Math.min(minGap, chord.left - previousEdge, end - chord.right)
          chartOverrun = Math.max(chartOverrun, chord.right - svgBox.right, svgBox.left - chord.left)
          previousEdge = chord.right
        }
      }
    }
    return {
      rows: [...sectionRows.values()],
      rootSize: parseFloat(getComputedStyle(svg.querySelector(".chord-root-compact")).fontSize),
      minGap, chartOverrun, smallestRowScale,
      scrollOverrun: Math.max(document.documentElement.scrollWidth - window.innerWidth, frame.scrollWidth - frame.clientWidth),
    }
  })
}

function assertInkFits(result) {
  assert.ok(result.minGap > 0 && result.chartOverrun < 0.1 && result.scrollOverrun <= 0, JSON.stringify(result))
}

async function timing(page) {
  return page.evaluate(async () => {
    const { computeSizedCompactLayout, compactLayoutConfig } = await import("/src/components/chord-chart/useCompactLayout.ts")
    const { useChartStore } = await import("/src/lib/store.ts")
    const { chart, ui } = useChartStore.getState()
    const layouts = Array.from({ length: 22 }, (_, index) =>
      compactLayoutConfig(chart.meta, ui, 389 + (index % 4) * 8))
    const times = layouts.map((config) => {
      const start = performance.now()
      computeSizedCompactLayout(chart, config, "auto")
      return performance.now() - start
    })
    const warm = times.slice(2).sort((a, b) => a - b)
    return { medianMs: (warm[9] + warm[10]) / 2, maxMs: warm.at(-1), firstTwoMs: times.slice(0, 2) }
  })
}

function geometry(page) {
  return score(page).evaluate((svg) => ({
    width: svg.getAttribute("width"), height: svg.getAttribute("height"),
    body: svg.querySelector(".chart-body").innerHTML
      .replace(/ data-(measure|section|slot|beat)-id="[^"]+"/g, "")
      .replace(/ chart-line--section-[\w-]+/g, ""),
  })).then((value) => hash(JSON.stringify(value)))
}

async function checkSize(browser, results) {
  const baseline = process.argv.includes("--baseline")
  const baselineFile = process.env.CHORDEE_COMPACT_SIZE_BASELINE
  const before = !baseline && baselineFile ? JSON.parse(await readFile(baselineFile, "utf8")) : null
  const fixture = JSON.parse(await readFile(new URL("./fixtures/aint-misbehavin.json", import.meta.url), "utf8"))
  const [sectionA, sectionB, sectionC] = fixture.sections
  const remainingBars = [...sectionB.measures, ...sectionC.measures]
  const mixedSections = [sectionA, { ...sectionB, measures: remainingBars.slice(0, 6) },
    { ...sectionC, measures: remainingBars.slice(6) }]
  const expectedRows = [[4, 4, 4, 4], [4, 4], [4, 4]]
  results.auto = []
  results.mixedSections = []
  results.parity = {}
  const open = async (width) => {
    const context = await newContext(browser, width, "present")
    const page = await context.newPage()
    await load(page)
    return page
  }
  for (const width of [390, 412]) {
    const page = await open(width)
    if (width === 390) {
      results.parity.full = await geometry(page)
      await toggle(page, "Compact")
      await page.clock.setFixedTime(new Date("2026-12-12T00:00:00Z"))
      results.parity.pdf = hash(await exportedPdf(page, join(proof, "autumn.pdf"), false))
      await page.emulateMedia({ media: "print" })
      assert.ok(await page.locator(".chart-zoom-wrapper .chart-svg").isVisible())
      assert.ok(await score(page).isHidden())
      await page.emulateMedia({ media: "screen" })
      if (!baseline) results.timing = { autumn: await timing(page) }
      await toggle(page, "Full")
    }
    await toggle(page, "Compact")
    results.parity[`autumn${width}`] = { geometry: await geometry(page), ...await sizeMetrics(page) }
    await toggle(page, "Full")
    await loadFixture(page, fixture)
    await toggle(page, "Compact")
    const style = page.getByRole("combobox", { name: "Chord symbols" })
    for (const value of ["compact", "stock"]) {
      await style.selectOption(value)
      const result = await sizeMetrics(page)
      results.auto.push({ width, style: value, ...result })
      if (!baseline) {
        assert.deepEqual(result.rows, expectedRows, `${width}px ${value}`)
        assertInkFits(result)
      }
    }
    if (!baseline) {
      if (width === 390) results.timing.aintMisbehavin = await timing(page)
      await style.selectOption("compact")
      await toggle(page, "Full")
      await loadFixture(page, { ...fixture, meta: { ...fixture.meta, title: "Ain’t Misbehavin’ — section A" }, sections: [sectionA] })
      await toggle(page, "Compact")
      const longSectionRoot = (await sizeMetrics(page)).rootSize
      await toggle(page, "Full")
      await loadFixture(page, { ...fixture, meta: { ...fixture.meta, title: "Ain’t Misbehavin’ — mixed sections" }, sections: mixedSections })
      await toggle(page, "Compact")
      const mixed = await sizeMetrics(page)
      results.mixedSections.push({ width, longSectionRoot, ...mixed })
      assert.deepEqual(mixed.rows.map((section) => section.length), [4, 2, 3], `${width}px mixed sections`)
      assert.equal(mixed.rootSize, longSectionRoot, `${width}px mixed sections should keep the 16-bar size`)
      assertInkFits(mixed)
    }
    await page.context().close()
  }
  if (baseline) {
    for (const result of results.auto) {
      assert.throws(() => assert.deepEqual(result.rows, expectedRows), assert.AssertionError)
    }
  } else {
    assert.deepEqual(results.parity.autumn390.rows, [[4, 4], [4, 4]])
    assert.equal(results.parity.autumn412.rootSize, 29)
    if (before) {
      assert.equal(results.parity.full, before.parity.full, "Full SVG parity")
      assert.equal(results.parity.pdf, before.parity.pdf, "Fixed-clock PDF parity")
      assert.deepEqual(results.parity.autumn412, before.parity.autumn412, "Autumn Leaves Compact Auto cap parity at 412px")
    }
    const page = await open(320)
    await loadFixture(page, fixture)
    await toggle(page, "Compact")
    const initial = await sizeMetrics(page)
    assert.equal(await slider(page).getAttribute("aria-valuetext"), "Auto")
    await slider(page).press("End")
    assert.equal(await slider(page).getAttribute("aria-valuetext"), "140%")
    const large = await sizeMetrics(page)
    assertInkFits(large)
    await page.reload()
    await slider(page).waitFor()
    await score(page).locator(".bar-compact").first().waitFor()
    assert.equal(await slider(page).getAttribute("aria-valuetext"), "140%")
    await toggle(page, "Full")
    await loadFixture(page, fixture)
    await toggle(page, "Compact")
    assert.deepEqual(await sizeMetrics(page), large)
    await slider(page).press("Home")
    assert.equal(await slider(page).getAttribute("aria-valuetext"), "60%")
    const small = await sizeMetrics(page)
    assertInkFits(small)
    assert.ok(small.rows.flat().length < large.rows.flat().length)
    await slider(page).press("Tab")
    const reset = button(page, "Auto")
    assert.ok(await reset.evaluate((element) => document.activeElement === element))
    await reset.press("Enter")
    assert.equal(await slider(page).getAttribute("aria-valuetext"), "Auto")
    assert.deepEqual(await sizeMetrics(page), initial)
    const box = await slider(page).boundingBox()
    await page.touchscreen.tap(box.x + box.width - 2, box.y + box.height / 2)
    assert.equal(await slider(page).getAttribute("aria-valuetext"), "140%")
    await reset.tap()
    await page.reload()
    await slider(page).waitFor()
    await score(page).locator(".bar-compact").first().waitFor()
    assert.equal(await slider(page).getAttribute("aria-valuetext"), "Auto")
    await toggle(page, "Full")
    await loadFixture(page, fixture)
    await toggle(page, "Compact")
    assert.deepEqual(await sizeMetrics(page), initial)
    await page.setViewportSize({ width: 412, height: 844 })
    await page.waitForFunction(() => document.querySelector("#chart-area")?.width.baseVal.value === 412)
    const resized = await sizeMetrics(page)
    assert.deepEqual(resized.rows, expectedRows)
    assert.notEqual(resized.rootSize, initial.rootSize)
    assertInkFits(resized)
    results.manual = { initial, large, small, resized, keyboardReset: true, touch: true, reload: ["140%", "Auto"] }
    await page.context().close()
  }

  const page = await open(320)
  const dense = structuredClone(fixture)
  dense.meta.title = "Compact oversized bar"
  for (const beat of dense.sections[0].measures[0].beats) {
    beat.slots[0].chord = { root: "Bb", quality: "dom7", bass: "Eb", extensions: ["b9", "#11", "b13"] }
  }
  await loadFixture(page, dense)
  await toggle(page, "Compact")
  if (!baseline) await slider(page).press("End")
  const oversized = results.oversized = await sizeMetrics(page)
  assert.equal(oversized.rows[0][0], 1)
  if (baseline) assert.ok(oversized.scrollOverrun > 0)
  else {
    assert.ok(oversized.smallestRowScale < 1)
    assertInkFits(oversized)
  }
  await page.context().close()
}

async function checkCompactView(browser, results) {
  const source = await newContext(browser, 390, "present")
  const sourcePage = await source.newPage()
  await load(sourcePage)
  await sourcePage.addScriptTag({ content: code })
  const fixtures = await sourcePage.evaluate(() => Object.fromEntries(
    ["fineRomanceFixture", "longCompactChordsFixture", "compactRhythmFixture", "timeChangeFixture", "reviewRhythmFixture"]
      .map((name) => [name, window.compactProof[name]()])))
  const accidentalFixtures = await sourcePage.evaluate(() => Object.fromEntries(
    ["Petaluma", "Bravura"].map((font) => [font, window.compactProof.reviewAccidentalFixture(font)])))
  results.reviewAccidentals = Object.fromEntries(await Promise.all(Object.entries(accidentalFixtures)
    .map(async ([font, fixture]) => [font, await checkAccidentalFixture(browser, fixture, font)])))
  for (const [font, { loaded, samples, platformFonts }] of Object.entries(results.reviewAccidentals)) {
    assert.ok(loaded.some(({ status }) => status === "loaded"))
    assertAccidentalInk(samples)
    assert.ok(samples.every(({ glyph }) => /^ed6[012]$/.test(glyph)), JSON.stringify(samples))
    assert.ok(platformFonts.some(({ familyName, isCustomFont, glyphCount }) =>
      isCustomFont && glyphCount > 0 && familyName.replaceAll(" ", "").startsWith(font)), JSON.stringify(platformFonts))
  }
  results.reviewRhythm = await checkReviewRhythm(browser, fixtures.reviewRhythmFixture)
  const checks = [
    [results.reviewRhythm.slice(0, 4).every(({ marcato, beams }) => beams && marcato >= 4), "marcato-to-beam clearance"],
    [results.reviewRhythm.slice(4).every(({ tuplet }) => tuplet >= 4), "tuplet-to-stem or beam clearance"],
    [results.reviewRhythm[6].bracket >= 4 && results.reviewRhythm[6].bracketNumber >= 4, "unbeamed tuplet bracket clearance"],
  ]
  const failed = checks.flatMap(([pass, label]) => pass ? [] : [label])
  assert.deepEqual(failed, [], JSON.stringify(results.reviewRhythm))
  const session = await source.newCDPSession(sourcePage)
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 })
  const durations = await sourcePage.evaluate(() => window.compactProof.timing(12))
  const sorted = [...durations].sort((a, b) => a - b)
  const median = (sorted[5] + sorted[6]) / 2
  results.timing = { rate: 4, bars: 64, durations, median }
  assert.ok(median < 100, `64-bar median: ${median} ms`)
  await source.close()

  for (const width of [360, 390, 430]) {
    const context = await newContext(browser, width, "present")
    const page = await context.newPage()
    await load(page)
    assert.equal(await button(page, "Full").getAttribute("aria-pressed"), "true")
    await loadFixture(page, fixtures.fineRomanceFixture)
    const full = await textInkHeight(page.locator('#chart-area .chord-symbol[data-chord="Eb6"]').first())
    await page.screenshot({ path: join(proof, `romance-full-${width}.png`) })
    await toggle(page, "Compact")
    await page.screenshot({ path: join(proof, `romance-compact-${width}.png`) })
    const bars = await page.locator(".system-compact").evaluateAll((lines) =>
      lines.map((line) => line.querySelectorAll(".bar-compact").length))
    assert.deepEqual(bars, Array(8).fill(4))
    assert.equal(await page.locator(".chart--compact .rhythm-lane-compact").count(), 0)
    assert.equal(await page.locator(".chart--compact .key-stub-compact .key-sig-accidental").count(), 3)
    assert.equal(await page.locator(".chart--compact .key-stub-compact .clef-glyph").count(), 1)
    assert.equal(await page.locator(".chart--compact .clef-staff-line").count(), 5)
    assert.equal(await button(page, "Lyrics").count(), 0)
    const compact = await textInkHeight(page.locator('.chord-symbol-compact[data-chord="Eb6"] .chord-root-compact').first())
    assert.ok(compact / full >= 1.5)
    results.viewports.push({ width, bars, rootHeight: { full, compact, ratio: compact / full } })
    await context.close()
  }

  const desktop = await newContext(browser, 1280, "missing")
  const desktopPage = await desktop.newPage()
  await load(desktopPage)
  assert.equal(await button(desktopPage, "Full").getAttribute("aria-pressed"), "true")
  await desktop.close()
  results.freshDesktop = 1280

  const context = await newContext(browser, 360, "present")
  // These glyph size and gap checks use the original 100% Compact size.
  await context.addInitScript(() => {
    const key = "chordee.view-preferences"
    const prefs = JSON.parse(localStorage.getItem(key) ?? "{}")
    localStorage.setItem(key, JSON.stringify({ ...prefs, compactSize: 1 }))
  })
  const page = await context.newPage()
  await load(page)
  await loadFixture(page, fixtures.longCompactChordsFixture)
  await toggle(page, "Compact")
  const longLines = await page.locator(".system-compact").evaluateAll((lines) =>
    lines.map((line) => line.querySelectorAll(".bar-compact").length))
  assert.deepEqual(longLines, [2, 2])
  const longGaps = await chordGaps(page)
  await page.screenshot({ path: join(proof, "long-chords-360.png") })
  assert.ok(longGaps.every(({ start, right, nextX, barEnd }) => start >= 0 && right < barEnd && (nextX === null || right < nextX)), JSON.stringify(longGaps))
  const altered = page.locator('.chord-symbol-compact[data-chord="Bb7(#9b13)"]')
  assert.equal(await altered.locator("text").allTextContents().then((parts) => parts.join("")), "B7(\uED629\uED6013)\uED60")
  assert.equal(await page.locator(".chord-root-compact").first().evaluate((el) => getComputedStyle(el).fontSize), "29px")
  const longAccidentals = await accidentalInk(page)
  assert.equal(longAccidentals.length, 8)
  assertAccidentalInk(longAccidentals)
  results.long = { longLines, longGaps, accidentals: longAccidentals }

  await toggle(page, "Full")
  await loadFixture(page, fixtures.timeChangeFixture)
  await toggle(page, "Compact")
  const changed = fixtures.timeChangeFixture.sections[1].measures[2].id
  assert.equal(await page.locator(`.bar-compact[data-measure-id="${changed}"] [data-time-sig="3/4"]`).count(), 1)
  assert.equal(await page.locator(".key-stub-compact").count(), 1)
  results.timeChange = { measureId: changed, signature: "3/4" }

  await toggle(page, "Full")
  await loadFixture(page, fixtures.compactRhythmFixture)
  await toggle(page, "Compact")
  await page.screenshot({ path: join(proof, "rhythm-360.png") })
  const rhythm = await rhythmGaps(page)
  assert.ok(rhythm[0].events.includes("flag") && rhythm[0].vertical >= 4, JSON.stringify(rhythm[0]))
  assert.ok(rhythm[0].gaps.every((gap) => gap >= 4), JSON.stringify(rhythm[0]))
  assert.ok(rhythm[1].gaps.every((gap) => gap >= 4) && rhythm[1].vertical >= 4, JSON.stringify(rhythm[1]))
  assert.ok(rhythm[2].vertical >= 4, JSON.stringify(rhythm[2]))
  const anticipation = page.locator(".bar-compact").nth(2)
  assert.equal(await anticipation.locator(".slash-articulation--marcato").count(), 1)
  assert.equal(await anticipation.locator(".beamed-slash-articulation--accent").count(), 1)
  assert.equal(await anticipation.locator("text.slash-notehead").count(), 1)
  assert.ok(await anticipation.locator(".beamed-slash-beam").count() > 0)
  assert.ok(await page.locator(".chart--compact .slash-tie-arc").count() > 0)
  assert.equal(await page.locator(".bar-compact").nth(3).locator(".slash-notehead").count(), 4)
  assert.equal(await page.locator(".bar-compact").last().locator(".rhythm-lane-compact").count(), 0)
  results.rhythm = rhythm

  assert.equal(await page.locator(".lyric-compact").count(), 0)
  await button(page, "Lyrics").click()
  const lyric = page.locator(".lyric-compact", { hasText: "Cold and clear" })
  await lyric.waitFor()
  const lyricClear = (await rhythmGaps(page))[0].lyricClear
  assert.ok(lyricClear >= 0, `lyric gap ${lyricClear}`)
  await page.screenshot({ path: join(proof, "lyrics-360.png") })
  await page.reload()
  await page.locator(".chart--compact").waitFor()
  results.reloadMode = "compact"
  await toggle(page, "Full")
  await loadFixture(page, fixtures.compactRhythmFixture)
  await toggle(page, "Compact")
  assert.equal(await button(page, "Lyrics").getAttribute("aria-pressed"), "true")
  await lyric.waitFor()
  results.lyrics = { afterReload: true, gap: lyricClear }

  await toggle(page, "Full")
  const romance = fixtures.fineRomanceFixture
  const beforeStyle = structuredClone(romance)
  beforeStyle.sections[0].measures[2].beats[0].slots[0].chord.quality = "min7"
  await loadFixture(page, beforeStyle)
  await page.clock.setFixedTime(new Date("2026-12-11T00:00:00Z"))
  const before = await exportedJson(page)
  const fullSpelling = () => page.locator("#chart-area .chord-symbol").evaluateAll((symbols) =>
    symbols.map((symbol) => symbol.getAttribute("data-chord")))
  const fullBefore = await fullSpelling()
  await toggle(page, "Compact")
  const compactLabels = ["Fm7", "E°7", "AbΔ7", "Aø7"]
  const stockLabels = ["Fm7", "Edim7", "Abmaj7", "Am7b5"]
  const style = page.getByRole("combobox", { name: "Chord symbols" })
  await style.selectOption("stock")
  for (const name of stockLabels) assert.ok(await page.locator(`.chord-symbol-compact[data-chord="${name}"]`).count() > 0)
  const stockRender = await page.locator(".chord-symbol-compact").evaluateAll((chords) =>
    chords.map((el) => ({ label: el.getAttribute("data-chord"), drawn: el.textContent })))
  assert.ok(stockRender.every(({ label, drawn }) => label === drawn && !/[\uED60-\uED62]/.test(drawn)))
  assert.equal(stockRender.flatMap(({ drawn }) => drawn.match(/[b#]/g) ?? []).length, 16)
  await page.screenshot({ path: join(proof, "chord-style-stock-360.png") })
  await style.selectOption("compact")
  for (const name of compactLabels) assert.ok(await page.locator(`.chord-symbol-compact[data-chord="${name}"]`).count() > 0)
  await page.screenshot({ path: join(proof, "chord-style-compact-360.png"), fullPage: true })
  const styleAccidentals = await accidentalInk(page)
  assert.equal(styleAccidentals.length, 15)
  assertAccidentalInk(styleAccidentals)
  const gaps = (await chordGaps(page)).filter(({ chord }) => compactLabels.includes(chord))
  assert.ok(gaps.every(({ digits, accidental }) => digits.length && digits.every((gap) => gap >= 1.9) &&
    (accidental === null || accidental >= 2)), JSON.stringify(gaps))
  assert.equal(await page.locator(".chart--compact .slot-hit-area, .section-bar-actions, .mobile-keyboard").count(), 0)
  await page.locator(".chord-symbol-compact").first().tap()
  await page.keyboard.press("k")
  assert.equal(await page.locator(".chart--compact .slot-group--selected, .mobile-keyboard, .chord-input, .key-sig-picker").count(), 0)
  await toggle(page, "Full")
  const after = await exportedJson(page)
  assert.deepEqual(after, before)
  assert.deepEqual(await fullSpelling(), fullBefore)
  results.controls = { chartAndUndoUnchanged: true, labels: { compactLabels, stockLabels }, gaps, accidentals: styleAccidentals }

  const anchored = beforeStyle.sections[2].measures[0].id
  const fullBar = page.locator(`#chart-area .bar-group[data-measure-id="${anchored}"]`)
  await fullBar.evaluate((el) => {
    const frame = el.closest(".chart-container")
    frame.scrollTop = el.closest(".chart-line").getCTM().f + 2
  })
  await fullBar.locator(".slot-hit-area").first().tap()
  const field = page.getByRole("textbox", { name: "Type chord", exact: true })
  await field.fill("G7")
  await field.press("Enter")
  await fullBar.locator('[data-chord="G7"]').waitFor()
  const beforeAnchor = await fullBar.evaluate((el) => {
    const frame = el.closest(".chart-container")
    const top = el.closest(".chart-line").getCTM().f
    frame.scrollTop = top + 2
    return { top, scrollTop: frame.scrollTop, height: frame.clientHeight, scrollHeight: frame.scrollHeight }
  })
  await toggle(page, "Compact")
  const newBar = page.locator(`.chart--compact [data-measure-id="${anchored}"]`)
  await newBar.locator('[data-chord="G7"]').waitFor()
  const afterAnchor = await newBar.evaluate((el) => {
    const frame = el.closest(".chart-container")
    const top = el.closest(".chart-line").getCTM().f
    return { top, scrollTop: frame.scrollTop, height: frame.clientHeight, scrollHeight: frame.scrollHeight,
      spacer: frame.querySelector(".chart-scroll-spacer").style.height }
  })
  const anchorOffset = afterAnchor.scrollTop - afterAnchor.top
  results.edit = { measureId: anchored, chord: "G7", beforeAnchor, afterAnchor, anchorOffset }
  assert.ok(anchorOffset >= 0 && anchorOffset < 4, `Anchor offset: ${JSON.stringify(results.edit)}`)
  await page.screenshot({ path: join(proof, "anchored-edit-360.png") })
  await toggle(page, "Full")
  const returnedOffset = await fullBar.evaluate((el) => el.closest(".chart-container").scrollTop - el.closest(".chart-line").getCTM().f)
  assert.ok(returnedOffset >= 0 && returnedOffset < 4, `Full return anchor offset: ${returnedOffset}`)
  results.edit.returnedOffset = returnedOffset
  assert.ok(await fullBar.locator('[data-chord="G7"]').count() > 0)
  await context.close()

  const pdfContext = await newContext(browser, 390, "present")
  const pdfPage = await pdfContext.newPage()
  await load(pdfPage)
  await pdfPage.clock.setFixedTime(new Date("2026-12-11T00:00:00Z"))
  const fullPdf = await exportedPdf(pdfPage, join(proof, "full.pdf"), true)
  await toggle(pdfPage, "Compact")
  await pdfPage.emulateMedia({ media: "print" })
  assert.equal(await pdfPage.locator(".chart--compact").isVisible(), false)
  assert.equal(await pdfPage.locator(".chart-zoom-wrapper .chart-svg").isVisible(), true)
  await pdfPage.emulateMedia({ media: "screen" })
  const compactPdf = await exportedPdf(pdfPage, join(proof, "compact.pdf"), false)
  assert.deepEqual(compactPdf, fullPdf)
  results.pdf = { bytes: fullPdf.length, sha256: hash(fullPdf), identical: true, fixedClock: true }
  await pdfContext.close()

  for (const mode of ["present", "missing", "rejecting"]) {
    const wakeContext = await newContext(browser, 390, mode, fixtures.fineRomanceFixture)
    const wakePage = await wakeContext.newPage()
    const errors = []
    wakePage.on("pageerror", (error) => errors.push(error.message))
    wakePage.on("console", (message) => { if (message.type() === "error" && message.text().includes("Wake lock")) errors.push(message.text()) })
    await load(wakePage, "/c/readonly", "A Fine Romance")
    assert.equal(await button(wakePage, "Full").getAttribute("aria-pressed"), "true")
    await toggle(wakePage, "Compact")
    assert.ok(await wakePage.getByRole("status").filter({ hasText: "Viewing a shared chart" }).isVisible())
    assert.equal(await wakePage.locator(".bar-compact").count(), 32)
    results.shared = { initialView: "full", compactBars: 32, readOnlyBanner: true }
    await wakePage.evaluate(() => { window.setTestVisibility("hidden"); window.setTestVisibility("visible") })
    await toggle(wakePage, "Full")
    const events = await wakePage.evaluate(() => window.wakeEvents)
    assert.deepEqual(events, mode === "present" ? ["screen", "release", "screen", "release"] :
      mode === "rejecting" ? ["screen", "screen"] : [])
    assert.deepEqual(errors, [])
    ;(results.wake ??= {})[mode] = events
    await wakeContext.close()
  }
}

await mkdir(proof, { recursive: true })
const server = process.argv.includes("--serve") ? await startServer() : undefined
const browser = await chromium.launch()
const results = { chromium: browser.version(), viewports: [] }
try {
  if (process.argv.includes("--size")) await checkSize(browser, results)
  else await checkCompactView(browser, results)
} finally {
  await writeFile(join(proof, "evidence.json"), JSON.stringify(results, null, 2) + "\n")
  await browser.close()
  server?.kill()
}
console.log(JSON.stringify(results, null, 2))
