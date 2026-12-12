import { INSTRUMENTS, lookupGuitarChord, positionToMidi, type GuitarChordResult } from "@pepperhorn/chordl-guitar"
import { harmonyKey, slotChord, type Harmony } from "./plugins/playback/harmony"
import type { ChartMeta, Chord, ChordChart, GuitarFrameSelection } from "./schema"
import { formatChord } from "./utils"

const guitar = INSTRUMENTS.guitar
const lookupAliases: Record<string, string> = { "m(maj7)": "mmaj7" }

export interface GuitarFrames extends Harmony {
  label: string
  bassMarker?: string
  result: GuitarChordResult | null
}

export function resolveGuitarFrames(chord: Chord, key = harmonyKey(chord)): GuitarFrames {
  const label = formatChord({ ...chord, bassOnly: false })
  const extensions = [...new Set(chord.extensions)].sort((a, b) =>
    a.localeCompare(b, "en", { numeric: true, ignorePunctuation: true }))
  const symbol = formatChord({ ...chord, bass: undefined, bassOnly: false, extensions })
  const suffix = symbol.slice(chord.root.length)
  const lookupLabel = chord.root + (lookupAliases[suffix] ?? suffix)
  if (chord.bass) {
    const slash = lookupGuitarChord(`${lookupLabel}/${chord.bass}`, "guitar")
    if (slash) return { chord, key, label, result: slash }
  }
  const result = lookupGuitarChord(lookupLabel, "guitar")
  return { chord, key, label, result, bassMarker: result && chord.bass ? `/${chord.bass}` : undefined }
}

export function collectGuitarFrames({ sections, meta }: {
  sections: ChordChart["sections"]
  meta: Pick<ChordChart["meta"], "key" | "notationDisplay">
}) {
  const chords = new Map<string, Chord>()
  for (const section of sections) {
    for (const measure of section.measures) {
      for (const beat of measure.beats) {
        for (const slot of beat.slots) {
          for (const chord of [slotChord(slot, meta), slot.optional?.chord]) {
            if (!chord) continue
            const key = harmonyKey(chord)
            if (!chords.has(key)) chords.set(key, chord)
          }
        }
      }
    }
  }
  return Array.from(chords, ([key, chord]) => resolveGuitarFrames(chord, key))
}

function framePositionIndex({ result }: GuitarFrames, selection?: GuitarFrameSelection | null) {
  if (!selection || !result) return -1
  return result.positions.findIndex(({ baseFret, frets }) =>
    selection.baseFret === baseFret && frets.every((fret, i) => fret === selection.frets[i]))
}

function guitarFrameAt(frames: GuitarFrames, match: number, advance: boolean) {
  const { result } = frames
  if (!result?.positions.length) return null
  const index = (Math.max(0, match) + Number(advance)) % result.positions.length
  const position = result.positions[index]
  return {
    position,
    diagram: { ...result.shapes[index], title: frames.bassMarker ? frames.label.slice(0, -frames.bassMarker.length) : frames.label },
    fretWindow: Math.max(4, ...position.frets),
    indicator: `${index + 1}/${result.positions.length}`,
    count: result.positions.length,
    midiNotes: positionToMidi(position, guitar.openMidi),
  }
}

export function selectedGuitarFrame(frames: GuitarFrames, selection?: GuitarFrameSelection, advance = false) {
  return guitarFrameAt(frames, framePositionIndex(frames, selection), advance)
}

export function resolvedSlotFrame(
  frames: GuitarFrames,
  slotId: string,
  settings: ChartMeta["guitarFrames"],
  defaults: Record<string, GuitarFrameSelection>,
  overrides: Record<string, GuitarFrameSelection | null>,
  advance = false,
) {
  const local = overrides[slotId]
  const override = local === undefined ? settings?.slotSelections?.[slotId] : local
  const match = framePositionIndex(frames, override)
  if (match >= 0) return { frame: guitarFrameAt(frames, match, advance), overridden: true }
  return { frame: selectedGuitarFrame(frames, defaults[frames.key] ?? settings?.selections[frames.key], advance), overridden: false }
}
