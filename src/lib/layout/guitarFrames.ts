import type { Beat, BeatSlot, ChordChart } from "../schema"
import { computeVoltaSlices } from "../voltaState"
import { primaryClearance } from "./optionalRow"
import type { LayoutBar, LayoutConfig, LayoutResult } from "./types"

export function inlineFrameSize(scale: number) {
  return { width: 52 * scale, height: 54 * scale }
}

export type InlineFrameSize = ReturnType<typeof inlineFrameSize>

export function hasFrameSymbol(slot: BeatSlot) {
  return !slot.noChord && !!(slot.chord || slot.nashvilleChord)
}

export function frameSlotWidth(beat: Beat, frame: InlineFrameSize | undefined) {
  return frame && beat.slots.some(hasFrameSymbol) ? frame.width + 4 : 0
}

export function addGuitarFrameBands(layout: LayoutResult, chart: ChordChart, config: LayoutConfig, size: InlineFrameSize): LayoutResult {
  const voltas = computeVoltaSlices(chart)
  const offsets = new Map<string, number>()
  let offset = 0
  const lines = layout.lines.map((line) => {
    const bars = line.elements.filter((element): element is LayoutBar => element.type === "bar")
    const frames = bars.flatMap((bar) => bar.beats.flatMap((beat) =>
      beat.slots.filter((slot) => slot.chord ? slot.chord.text !== "N.C." : slot.nashville && slot.nashville.text !== "N.C.")
        .map((slot) => ({
          slotId: slot.slotId,
          x: bar.x + beat.x + slot.x + (slot.width - size.width) / 2,
          y: 0,
          ...size,
        })),
    ))
    const y = line.y + offset
    if (!frames.length) {
      for (const bar of bars) offsets.set(bar.measureId, offset)
      return offset ? { ...line, y } : line
    }
    const clearance = line.optionalRow?.height ? 0 : primaryClearance(bars, config, bars.some((bar) => voltas.has(bar.measureId)))
    const height = size.height + clearance + 6
    const extra = height * (line.transform?.scale ?? 1)
    offset += extra
    for (const bar of bars) offsets.set(bar.measureId, offset)
    return { ...line, y, height: line.height + extra, frameBand: { height, frames } }
  })
  if (!offset) return layout
  const entries = layout.positionMap.entries.map((entry) => ({
    ...entry, rect: { ...entry.rect, y: entry.rect.y + (offsets.get(entry.target.measureId) ?? 0) },
  }))
  return { ...layout, lines, totalHeight: layout.totalHeight + offset, positionMap: { entries } }
}
