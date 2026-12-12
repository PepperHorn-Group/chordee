import { describe, expect, it } from "vitest"
import { INSTRUMENTS, lookupGuitarChord, positionToMidi } from "@pepperhorn/chordl-guitar"
import { aprilShowers } from "../../scripts/fixtures/april-showers"
import { z } from "zod"
import { collectGuitarFrames, resolveGuitarFrames, resolvedSlotFrame, selectedGuitarFrame } from "./guitarFrames"
import { harmonyKey, selectedHarmony } from "./plugins/playback/harmony"
import { ChordChartSchema, guitarFrameMode, type Chord } from "./schema"
import { useChartStore } from "./store"

const guitar = INSTRUMENTS.guitar

describe("guitar frames", () => {
  it("lists distinct harmonies in first-seen order, including optional and Nashville-only chords", () => {
    const chart = aprilShowers()
    const beats = chart.sections[0].measures[7].beats
    beats[1].slots[0].nashvilleChord = { degree: "1", quality: "6" }
    beats[2].slots[0].nashvilleChord = { degree: "5", quality: "min" }
    beats[3].slots[0].chord = { root: "C", quality: "maj" }
    beats[3].slots[0].noChord = true
    expect(collectGuitarFrames(chart).map(({ label }) => label)).toEqual([
      "G6", "F7", "F#dim", "Bm7b5/F", "Bbmaj7", "Bm7", "Cmaj7", "D7", "Em7", "Am7", "Dm",
    ])
    expect(harmonyKey({ root: "C", quality: "9", extensions: ["#11", "b9", "#11"] }))
      .toBe(harmonyKey({ root: "C", quality: "9", extensions: ["b9", "#11"] }))
  })

  it("resolves inherited harmonies and stops inheritance at N.C.", () => {
    const chart = aprilShowers()
    const [first, inherited, noChord, reset] = chart.sections[0].measures[0].beats
    noChord.slots[0].noChord = true
    const selected = (beat: typeof first) => {
      const state = useChartStore.getState()
      return {
        ...state, chart,
        ui: { ...state.ui, selection: {
          type: "slot" as const, sectionId: "april", measureId: "april-bar-1", beatId: beat.id, slotId: beat.slots[0].id,
        } },
      }
    }
    expect(selectedHarmony(selected(inherited), false)).toBeNull()
    expect(selectedHarmony(selected(inherited), true)).toEqual(selectedHarmony(selected(first), true))
    expect(selectedHarmony(selected(noChord), true)).toBeNull()
    expect(selectedHarmony(selected(reset), true)).toBeNull()
  })

  it.each<[Chord, string, string?]>([
    [{ root: "G", quality: "6" }, "G6"],
    [{ root: "F", quality: "dom7" }, "F7"],
    [{ root: "D", quality: "maj", bass: "F#", bassOnly: true }, "D/F#"],
    [{ root: "B", quality: "hdim7", bass: "F" }, "Bm7b5", "/F"],
    [{ root: "C", quality: "minmaj7" }, "Cmmaj7"],
    [{ root: "C", quality: "13" }, "C13"],
  ])("uses the chordl position and MIDI for %j", (chord, lookup, bassMarker) => {
    const result = lookupGuitarChord(lookup, "guitar")!
    expect(result).toBeTruthy()
    const frames = resolveGuitarFrames(chord)
    expect(frames.bassMarker).toBe(bassMarker)
    const frame = selectedGuitarFrame(frames, result.positions.at(-1))
    expect(frame?.position).toEqual(result.positions.at(-1))
    expect(frame?.midiNotes).toEqual(positionToMidi(result.positions.at(-1)!, guitar.openMidi))
    expect(selectedGuitarFrame(frames, frame?.position, true)?.position).toEqual(result.positions[0])
  })

  it("leaves unsupported harmony without a shape", () => {
    const frames = resolveGuitarFrames({ root: "C", quality: "dom7", extensions: ["#9", "b13"], bass: "Ab" })
    expect(frames.label).toBe("C7#9b13/Ab")
    expect(selectedGuitarFrame(frames)).toBeNull()
  })

  it("round-trips absent, present and stale selections", () => {
    const chart = aprilShowers()
    const [first] = collectGuitarFrames(chart)
    const roundTrip = () => ChordChartSchema.parse(JSON.parse(JSON.stringify(chart)))
    expect(roundTrip()).toEqual(chart)
    const { frets, baseFret } = selectedGuitarFrame(first, undefined, true)!.position
    chart.meta.guitarFrames = { enabled: true, mode: "strip", selections: { [first.key]: { frets, baseFret } } }
    expect(roundTrip()).toEqual(chart)
    expect(selectedGuitarFrame(first, roundTrip().meta.guitarFrames?.selections[first.key])?.indicator).toMatch(/^2\//)
    chart.meta.guitarFrames.selections[first.key].baseFret = 50
    expect(selectedGuitarFrame(first, roundTrip().meta.guitarFrames?.selections[first.key])?.indicator).toMatch(/^1\//)
  })

  it("undoes and redoes the frame choice and mode", () => {
    const chart = aprilShowers()
    const [first] = collectGuitarFrames(chart)
    const position = selectedGuitarFrame(first, undefined, true)!.position
    const { openLocalDocument, setGuitarFrameMode, setGuitarFrameSelection, undo, redo } = useChartStore.getState()
    const frames = () => useChartStore.getState().chart.meta.guitarFrames
    openLocalDocument(chart)
    setGuitarFrameMode("strip")
    setGuitarFrameSelection(first.key, position)
    expect(frames()?.selections[first.key]).toEqual({ frets: position.frets, baseFret: position.baseFret })
    undo()
    expect(frames()).toEqual({ enabled: true, mode: "strip", selections: {} })
    undo()
    expect(frames()).toBeUndefined()
    redo()
    redo()
    expect(selectedGuitarFrame(first, frames()?.selections[first.key])?.indicator).toMatch(/^2\//)
  })

  it.each([true, false])("migrates legacy enabled=%s and remains readable by 0036", (enabled) => {
    const oldSettings = z.object({
      enabled: z.boolean(),
      selections: z.record(z.object({
        frets: z.array(z.number().int().min(-1)).length(6),
        baseFret: z.number().int().positive(),
      })),
    })
    const chart = aprilShowers()
    chart.meta.guitarFrames = { enabled, selections: {} }
    const migrated = ChordChartSchema.parse(chart).meta.guitarFrames
    expect(guitarFrameMode(migrated)).toBe(enabled ? "strip" : "off")
    expect(migrated?.mode).toBe(enabled ? "strip" : "off")
    expect(oldSettings.parse({ ...migrated, slotSelections: {} })).toEqual({ enabled, selections: {} })
  })

  it("resolves the default and slot override to their exact string MIDI", () => {
    const chart = aprilShowers()
    const [harmony] = collectGuitarFrames(chart)
    const [first, second] = lookupGuitarChord("G6")!.positions
    const resolve = (slotId: string, advance = false) => resolvedSlotFrame(harmony, slotId,
      { enabled: true, mode: "both", selections: { [harmony.key]: first }, slotSelections: { bridge: second } },
      {}, {}, advance)
    expect(resolve("verse").frame?.midiNotes).toEqual(positionToMidi(first, guitar.openMidi))
    expect(resolve("bridge").frame?.midiNotes).toEqual(positionToMidi(second, guitar.openMidi))
    expect(resolve("verse", true).frame?.position).toEqual(second)
    expect(resolve("bridge", true).frame?.position).toEqual(lookupGuitarChord("G6")!.positions[2])
  })

  it("uses the shared default without a marker when a saved slot shape is unavailable", () => {
    const [harmony] = collectGuitarFrames(aprilShowers())
    const [, shared] = lookupGuitarChord("G6")!.positions
    const result = resolvedSlotFrame(harmony, "bridge", {
      enabled: true, mode: "both", selections: { [harmony.key]: shared },
      slotSelections: { bridge: { frets: shared.frets, baseFret: 50 } },
    }, {}, {})
    expect(result.overridden).toBe(false)
    expect(result.frame?.position).toEqual(shared)
  })

  it("saves and restores overrides, with pruning in the same history entry as the chord edit or deletion", () => {
    const chart = aprilShowers()
    const section = chart.sections[0]
    const [bar] = section.measures
    const [beat] = bar.beats
    const [slot] = beat.slots
    const [harmony] = collectGuitarFrames(chart)
    const position = selectedGuitarFrame(harmony, undefined, true)!.position
    const store = useChartStore.getState()
    const override = () => useChartStore.getState().chart.meta.guitarFrames?.slotSelections?.[slot.id]
    store.openLocalDocument(chart)
    store.setGuitarFrameMode("both")
    store.setGuitarSlotSelection(slot.id, position)
    const identity = { frets: position.frets, baseFret: position.baseFret }
    expect(override()).toEqual(identity)
    expect(ChordChartSchema.parse(JSON.parse(store.exportJSON())).meta.guitarFrames?.slotSelections?.[slot.id])
      .toEqual(identity)
    store.setGuitarSlotSelection(slot.id, null)
    expect(override()).toBeUndefined()
    store.undo()
    store.setSlotChord(section.id, bar.id, beat.id, slot.id, { root: "C", quality: "maj" })
    expect(override()).toBeUndefined()
    store.undo()
    expect(override()).toEqual(identity)
    store.deleteMeasure(section.id, bar.id)
    expect(override()).toBeUndefined()
    store.undo()
    expect(override()).toEqual(identity)
  })

  it("keeps shared chart choices local to the open document", () => {
    const chart = aprilShowers()
    chart.meta.guitarFrames = { enabled: true, selections: {} }
    const [first] = collectGuitarFrames(chart)
    const { openSharedDocument, openLocalDocument, setGuitarFrameSelection } = useChartStore.getState()
    openSharedDocument(chart, { readOnly: true, canFork: false, activeShare: null })
    setGuitarFrameSelection(first.key, selectedGuitarFrame(first, undefined, true)!.position)
    const { chart: shared, ui, history } = useChartStore.getState()
    expect(shared).toEqual(chart)
    expect(history).toHaveLength(1)
    expect(selectedGuitarFrame(first, ui.guitarFrameOverrides[first.key])?.indicator).toMatch(/^2\//)
    openLocalDocument(chart)
    expect(useChartStore.getState().ui.guitarFrameOverrides).toEqual({})
  })
})
