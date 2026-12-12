import { formatChordCompact } from "../chordCompact"
import { chordToNashville, formatNashville } from "../nashville"
import { optionalGroups, validOptionalGroups, type OptionalOnset } from "../optionalGroups"
import type { ChordChart } from "../schema"
import { formatChord } from "../utils"
import { computeVoltaSlices } from "../voltaState"
import { measureRich, measureSlashChord, measurementCache, slashChordFont } from "./cache"
import { DEFAULT_SPACING, getStaveMetrics } from "./constants"
import type { LayoutBar, LayoutConfig, LayoutOptionalChord, LayoutResult } from "./types"

const ATTACHMENT_GAP = 1.5
const CHORD_GAP = 4
const GROUP_GAP = 2
const ROW_PAD = 4
const TIER_GAP = 4
const GUIDE_HEIGHT = 4
const MIN_BEAT_SCALE = 0.75
type Glyph = LayoutOptionalChord["glyphs"][number]
type MeasuredChord = Omit<LayoutOptionalChord, "x" | "y" | "tier" | "scaleX" | "edgeGuide"> & {
  anchor: number
  centerLeft: number
  centerRight: number
  chordCenter: number
}

function optionalFonts(config: LayoutConfig) {
  const [, rawSize = "18", family = "PetalumaScript"] = /([\d.]+)px (.*)/.exec(config.fonts.chord) ?? []
  const chordScale = config.spacing.lineHeight / DEFAULT_SPACING.lineHeight
  const chordSize = Number(rawSize) * (config.print ? 1 : chordScale)
  const nashvilleSize = 22 * chordScale
  const font = `${chordSize}px ${family}, serif`
  return { font, family, chordScale, chordSize, nashvilleSize }
}

function measureItem(chord: OptionalOnset["optional"]["chord"], leading: string, trailing: string, config: LayoutConfig,
  fonts: ReturnType<typeof optionalFonts>) {
  const compact = config.compact
  const nashville = config.notationDisplay === "nashville"
  const size = Math.round((compact?.chordSize ?? (compact ? 29 : nashville ? fonts.nashvilleSize : fonts.chordSize)) * 0.8)
  const chordFamily = nashville ? "sans-serif" : compact?.chordFont ?? fonts.family
  const font = `${size}px ${chordFamily}, serif`
  const text = nashville ? formatNashville(chordToNashville(chord, config.chartKey)) : formatChord(chord)
  const shape = formatChordCompact(nashville ? text : chord, compact?.chordStyle ?? "stock", {
    family: chordFamily,
    text: compact?.musicFont === "Bravura" ? "BravuraText, Bravura, PetalumaText, serif" : "PetalumaText, serif",
    size,
    measure: (value, itemFont) => measurementCache.measureInk(value, itemFont),
    runWidth: measureRich,
  })
  const chordGlyphs = shape.segments.map((segment) => ({
    ...segment, ...measurementCache.measureInk(segment.text, segment.font), part: "chord" as const,
  }))
  const left = Math.min(...chordGlyphs.map((glyph) => glyph.x + glyph.left))
  const right = Math.max(...chordGlyphs.map((glyph) => glyph.x + glyph.right))
  const chordWidth = right - left
  let edge = 0
  let ascent = 0
  let descent = 0
  const glyphs: Glyph[] = []
  function append(glyph: Glyph, top: number, bottom: number) {
    glyphs.push(glyph)
    ascent = Math.max(ascent, top - glyph.y)
    descent = Math.max(descent, bottom + glyph.y)
  }
  function mark(value: string, part: Glyph["part"]) {
    const ink = measurementCache.measureInk(value, font)
    append({ text: value, font, x: edge - ink.left, y: 0, part }, ink.ascent, ink.descent)
    edge += ink.right - ink.left
  }
  if (leading) {
    mark(leading, leading === "(" ? "open" : "continuation")
    edge += ATTACHMENT_GAP
  }
  const chordCenter = edge + chordWidth / 2
  for (const glyph of chordGlyphs) {
    append({ text: glyph.text, font: glyph.font, x: glyph.x + edge - left, y: glyph.y, part: "chord" }, glyph.ascent, glyph.descent)
  }
  edge += chordWidth
  if (trailing) {
    edge += ATTACHMENT_GAP
    mark(trailing, trailing === ")" ? "close" : "continuation")
  }
  const advance = measureRich(glyphs.map(({ text, font, x }, i) => ({
    text, font, break: "never",
    extraWidth: (glyphs[i + 1]?.x ?? edge) - x - measurementCache.measureInk(text, font).advance,
  }))) + glyphs[0].x
  return { text, glyphs, width: Math.max(edge, advance), ascent, descent, chordCenter }
}

export function primaryClearance(bars: LayoutBar[], config: LayoutConfig, hasVolta: boolean) {
  if (config.compact) return hasVolta ? 8 : 0
  const fonts = optionalFonts(config)
  const { chordBaseline, voltaBracketOffset, hintTextOffset } = getStaveMetrics(fonts.chordScale)
  const stackFont = slashChordFont(config)
  let clearance = hasVolta ? -voltaBracketOffset + 2 : 0
  for (const bar of bars) {
    if (!config.print && (bar.startBarline?.startsWith("repeat") || bar.endBarline?.startsWith("repeat"))) {
      clearance = Math.max(clearance, -hintTextOffset + 12)
    }
    for (const { slots } of bar.beats) for (const { chord, nashville } of slots) {
      if (chord) {
        const stacked = measureSlashChord(chord.text, stackFont)
        const ascent = stacked?.ascent ?? measurementCache.measureInk(chord.text, fonts.font).ascent
        clearance = Math.max(clearance, ascent - chordBaseline)
      }
      if (nashville) {
        const font = nashville.primary ? `600 ${fonts.nashvilleSize}px sans-serif` : "500 14px sans-serif"
        clearance = Math.max(clearance, measurementCache.measureInk(nashville.text, font).ascent - chordBaseline - nashville.y)
      }
    }
  }
  return clearance
}

function clamp(value: number, left: number, right: number) {
  return Math.max(left, Math.min(value, right))
}

function fitTier(items: MeasuredChord[], left: number, right: number, scale: number) {
  const gapAfter = (index: number) => items[index].groupId === items[index + 1]?.groupId ? GROUP_GAP : CHORD_GAP
  const windows = items.map(({ centerLeft, centerRight, chordCenter, width }) => {
    // At the legibility floor the system edges win if the beat cannot hold the ink.
    // Larger scales can use that same window only if their ink still fits.
    const centerMin = left + chordCenter * MIN_BEAT_SCALE
    const centerMax = right - (width - chordCenter) * MIN_BEAT_SCALE
    const centerOffset = chordCenter * scale
    return {
      min: Math.max(left, clamp(centerLeft, centerMin, centerMax) - centerOffset),
      max: Math.min(right - width * scale, clamp(centerRight, centerMin, centerMax) - centerOffset),
    }
  })

  // Sweep backward for the latest legal start, then forward toward the beat.
  const latest = Array<number>(items.length)
  let edge = right
  for (let i = items.length - 1; i >= 0; i--) {
    latest[i] = Math.min(edge - items[i].width * scale, windows[i].max)
    edge = latest[i] - (i ? gapAfter(i - 1) : 0)
  }
  const positions: number[] = []
  edge = left
  for (const [index, { anchor, chordCenter, width }] of items.entries()) {
    const earliest = Math.max(edge, windows[index].min)
    if (earliest > latest[index] + 1e-7) return
    const x = clamp(anchor - chordCenter * scale, earliest, latest[index])
    positions.push(x)
    edge = x + width * scale + gapAfter(index)
  }
  return positions
}

function placeTier(items: MeasuredChord[], left: number, right: number) {
  const full = fitTier(items, left, right, 1)
  if (full) return { scaleX: 1, positions: full }
  let scaleX = MIN_BEAT_SCALE
  let positions = fitTier(items, left, right, scaleX)!
  let high = 1
  for (let i = 0; i < 8; ++i) {
    const middle = (scaleX + high) / 2
    const fit = fitTier(items, left, right, middle)
    if (fit) {
      scaleX = middle
      positions = fit
    } else high = middle
  }
  return { scaleX, positions }
}

function placeRow(items: MeasuredChord[], left: number, right: number, clearance: number) {
  const tiers: MeasuredChord[][] = []
  const groups = new Map<string, MeasuredChord[]>()
  const unplaced: string[] = []
  for (const item of items) {
    if (item.width * MIN_BEAT_SCALE > right - left) {
      unplaced.push(item.text)
      continue
    }
    const group = groups.get(item.groupId) ?? []
    group.push(item)
    groups.set(item.groupId, group)
  }

  const fits = (items: MeasuredChord[]) => fitTier(items, left, right, MIN_BEAT_SCALE)
  let firstFreeTier = 0
  for (const group of groups.values()) {
    if (fits(group)) {
      const tier = tiers.find((row, index) => index >= firstFreeTier && fits([...row, ...group]))
      if (tier) tier.push(...group)
      else tiers.push(group)
      continue
    }
    // Split only this group, into contiguous fragments on successive tiers.
    // Leave those tiers to the split group so another bracket can't read as nested.
    let fragment: MeasuredChord[] = []
    for (const item of group) {
      if (fragment.length && !fits([...fragment, item])) {
        tiers.push(fragment)
        fragment = []
      }
      fragment.push(item)
    }
    tiers.push(fragment)
    firstFreeTier = tiers.length
  }

  const placed = new Map<MeasuredChord, LayoutOptionalChord>()
  let top = ROW_PAD
  for (const [tier, row] of tiers.entries()) {
    const ascent = Math.max(...row.map(({ ascent }) => ascent))
    const descent = Math.max(...row.map(({ descent }) => descent))
    const y = top + ascent
    const { scaleX, positions } = placeTier(row, left, right)
    let hasGuide = false
    row.forEach((item, i) => {
      const { anchor, centerLeft, centerRight, chordCenter, ...symbol } = item
      const x = positions[i]
      const center = x + chordCenter * scaleX
      const edgeGuide = center < centerLeft - 0.01 || center > centerRight + 0.01
        ? { center, anchor: clamp(anchor, left, right), y: y + descent + 1 }
        : undefined
      hasGuide ||= !!edgeGuide
      placed.set(item, { ...symbol, x, y, scaleX, tier, edgeGuide })
    })
    top += ascent + descent + (hasGuide ? GUIDE_HEIGHT + 1 : 0) + (tier + 1 < tiers.length ? TIER_GAP : 0)
  }
  return {
    items: items.flatMap((item) => placed.get(item) ?? []),
    height: tiers.length ? Math.ceil(top + ROW_PAD + clearance) : 0,
    ...(unplaced.length && { unplaced }),
  }
}

/** Decorate already-packed systems. Alternatives never enter width budgeting. */
export function addOptionalRows(layout: LayoutResult, chart: ChordChart, config: LayoutConfig): LayoutResult {
  const barLines = new Map<string, number>()
  layout.lines.forEach(({ elements }, index) => {
    for (const bar of elements) if (bar.type === "bar") barLines.set(bar.measureId, index)
  })
  const onsets = new Map<string, { onset: OptionalOnset; leading: string; trailing: string }[]>()
  for (const section of chart.sections) {
    if (!validOptionalGroups(section)) continue
    for (const group of optionalGroups(section).values()) {
      for (const [index, onset] of group.entries()) {
        const line = barLines.get(onset.measure.id)
        const leading = index === 0 ? "(" : barLines.get(group[index - 1].measure.id) !== line ? "…" : ""
        const trailing = index === group.length - 1 ? ")" : barLines.get(group[index + 1].measure.id) !== line ? "…" : ""
        const bar = onsets.get(onset.measure.id) ?? []
        bar.push({ onset, leading, trailing })
        onsets.set(onset.measure.id, bar)
      }
    }
  }
  if (!onsets.size) return layout

  const voltas = computeVoltaSlices(chart)
  const fonts = optionalFonts(config)
  const offsets = new Map<string, number>()
  let offset = 0
  const lines = layout.lines.map((line) => {
    const bars = line.elements.filter((el): el is LayoutBar => el.type === "bar")
    const measured = bars.flatMap((bar): MeasuredChord[] => {
      const source = onsets.get(bar.measureId)
      if (!source?.length) return []
      return source.map(({ onset, leading, trailing }) => {
        const beat = bar.beats[onset.beatIndex]
        const slot = beat.slots[onset.slotIndex]
        const symbol = measureItem(onset.optional.chord, leading, trailing, config, fonts)
        const beatLeft = bar.x + beat.x + slot.x
        const barRight = bar.x + bar.width
        const centerLeft = Math.min(barRight, Math.max(bar.x, beatLeft))
        const centerRight = Math.max(centerLeft, Math.min(barRight, beatLeft + slot.width))
        return {
          ...symbol, groupId: onset.optional.groupId, centerLeft, centerRight,
          anchor: Math.max(centerLeft, Math.min(centerRight, beatLeft + slot.width / 2)),
          target: { sectionId: bar.sectionId, measureId: bar.measureId, beatId: beat.beatId, slotId: slot.slotId },
        }
      })
    })
    const y = line.y + offset
    let optionalRow: LayoutResult["lines"][number]["optionalRow"]
    let extra = 0
    if (measured.length) {
      const last = bars[bars.length - 1]
      const canvasWidth = layout.contentWidth ?? config.containerWidth
      const systemWidth = config.print?.allowScaling ? Math.max(canvasWidth, last.x + last.width) : canvasWidth
      const { scale, originX } = line.transform ?? { scale: 1, originX: 0 }
      const left = originX + (ROW_PAD - originX) / scale
      const right = originX + (systemWidth - ROW_PAD - originX) / scale
      const clearance = primaryClearance(bars, config, bars.some((bar) => voltas.has(bar.measureId)))
      optionalRow = placeRow(measured, left, right, clearance)
      extra = optionalRow.height * scale
      offset += extra
    }
    for (const bar of bars) offsets.set(bar.measureId, offset)
    return optionalRow ? { ...line, y, height: line.height + extra, optionalRow } : { ...line, y }
  })
  const entries = layout.positionMap.entries.map((entry) => ({
    ...entry, rect: { ...entry.rect, y: entry.rect.y + (offsets.get(entry.target.measureId) ?? 0) },
  }))
  return { ...layout, lines, totalHeight: layout.totalHeight + offset, positionMap: { entries } }
}
