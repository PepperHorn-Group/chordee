import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { INSTRUMENTS, lookupGuitarChord, positionToMidi } from "@pepperhorn/chordl-guitar"
import { aprilShowers } from "../../../../scripts/fixtures/april-showers"
import { parseChord } from "../../chordParser"
import { resolveGuitarFrames, selectedGuitarFrame } from "../../guitarFrames"
import type { Chord } from "../../schema"
import { useChartStore } from "../../store"
import { ensureLoaded, playChord, playGuitarFrame } from "./audio-engine"
import { usePlaybackStore } from "./playback-store"
import { replaySelectedChord } from "./useListenMode"

const instruments = {
  piano: "acoustic_grand_piano",
  guitar: "electric_guitar_jazz",
  bass: "acoustic_bass",
} as const

const played: { instrument: string; note: number }[] = []

vi.mock("smplr", () => ({
  Soundfont: class {
    load = Promise.resolve(this)

    constructor(_context: AudioContext, private options: { instrument: string }) {}

    start({ note }: { note: number }) {
      played.push({ instrument: this.options.instrument, note })
    }

    stop() {}
  },
}))

beforeAll(async () => {
  vi.stubGlobal("AudioContext", class {
    state = "running"
    currentTime = 0
  })
  await ensureLoaded(() => {}, () => {})
})

beforeEach(() => {
  played.length = 0
})

afterAll(() => vi.unstubAllGlobals())

function chordFor(symbol: string): Chord {
  const { chord } = parseChord(symbol)
  if (!chord) throw new Error(`Invalid test chord: ${symbol}`)
  return chord
}

function notesOn(instrument: keyof typeof instruments): number[] {
  return played.filter((entry) => entry.instrument === instruments[instrument]).map((entry) => entry.note)
}

describe("MIDI sent by playChord", () => {
  it("does not send notes for a superseded audition", async () => {
    await expect(playChord(chordFor("C9"), 0, "piano", true, () => false)).resolves.toBeNull()
    expect(played).toEqual([])
  })

  it.each(["piano", "guitar"] as const)("plays Ebmaj7b9 with Fb5 on %s", async (instrument) => {
    await playChord(chordFor("Ebmaj7b9"), 0, instrument)

    expect(notesOn(instrument)).toEqual([63, 67, 70, 74, 76])
    expect(notesOn("bass")).toEqual([39])
  })

  it.each([
    ["C11#11", [60, 64, 67, 70, 74, 78]],
    ["C9b9#9", [60, 64, 67, 70, 73, 75]],
    ["C9add2", [60, 62, 64, 67, 70, 74]],
    ["C13", [60, 64, 67, 70, 74, 81]],
    ["C13b13", [60, 64, 67, 70, 74, 80]],
    ["C13#13", [60, 64, 67, 70, 74, 82]],
    ["C11b11", [60, 64, 67, 70, 74, 76]],
    ["C9b13", [60, 64, 67, 70, 74, 80]],
    ["C7#9b13", [60, 64, 67, 70, 75, 80]],
    ["Cm7b5#5no3", [60, 68, 70]],
    ["Caug7b5no5", [60, 64, 70]],
    ["Cm7#9no3", [60, 67, 70, 75]],
    ["C7add4add11add13", [60, 64, 65, 67, 70, 77, 81]],
    ["Cadd2", [60, 62, 64, 67]],
    ["Cadd9", [60, 64, 67, 74]],
    ["C6/9", [60, 64, 67, 69, 74]],
    ["C7add2", [60, 62, 64, 67, 70]],
    ["C76/9", [60, 64, 67, 69, 70, 74]],
    ["Csus9", [60, 65, 67, 74]],
    ["C7sus#9", [60, 65, 67, 70, 75]],
    ["C9", [60, 64, 67, 70, 74]],
    ["Cmaj9", [60, 64, 67, 71, 74]],
    ["Cm9", [60, 63, 67, 70, 74]],
    ["C11", [60, 64, 67, 70, 74, 77]],
  ] as const)("plays %s in the written register on piano", async (symbol, midi) => {
    await playChord(chordFor(symbol), 0, "piano")

    expect(notesOn("piano")).toEqual(midi)
  })

  it.each(["piano", "guitar"] as const)("keeps exact suspended notes across repeats on %s", async (instrument) => {
    const seventh = [[60, 65, 67, 70], [53, 55, 58, 60], [55, 58, 60, 65], [58, 60, 65, 67]]
    const ninth = [[60, 65, 67, 70, 74], [53, 55, 58, 60, 74], [55, 58, 60, 65, 74], [58, 60, 65, 67, 74]]
    const legacy = [[60, 65, 67, 74], [53, 55, 60, 74], [55, 60, 65, 74]]
    const cases = [
      [chordFor("C7sus"), seventh],
      [chordFor("C9sus"), ninth],
      [{ root: "C", quality: "sus9" }, legacy],
      [chordFor("Csus4add9"), legacy],
    ] as const
    for (const [chord, cycle] of cases) {
      for (let index = 0; index <= cycle.length; index++) {
        played.length = 0
        await playChord(chord, index, instrument)
        expect(notesOn(instrument), chord.quality).toEqual(cycle[index % cycle.length])
        expect(notesOn("bass")).toEqual([36])
      }
    }
  })

  it.each(["piano", "guitar"] as const)("retains extensions across repeats on %s", async (instrument) => {
    const cases = [
      { symbol: "Ebmaj7b9", tensions: [1], forbidden: [2] },
      { symbol: "C11b9#9#11", tensions: [1, 3, 6], forbidden: [2, 5] },
      { symbol: "C13b13no5", tensions: [2, 8], forbidden: [7, 9] },
      { symbol: "C7no3no5", tensions: [], forbidden: [4, 7] },
      { symbol: "Cmaj9", tensions: [2], forbidden: [] },
      { symbol: "C13", tensions: [2, 9], forbidden: [] },
      { symbol: "C13add2add4add11b5#5", tensions: [2, 5, 6, 8], forbidden: [7] },
    ]
    for (const { symbol, tensions, forbidden } of cases) {
      const chord = chordFor(symbol)
      const root = chord.root === "Eb" ? 3 : 0
      const labels = new Set<string>()
      for (let index = 0; index < 12; index++) {
        played.length = 0
        const result = await playChord(chord, index, instrument)
        if (!result) throw new Error("Audition was unexpectedly cancelled")
        const { voicingLabel } = result
        expect(voicingLabel, symbol).toBeTruthy()
        labels.add(voicingLabel)
        const midi = notesOn(instrument)
        const intervals = midi.map((note) => (note - root) % 12)
        for (const tension of tensions) expect(intervals, symbol).toContain(tension)
        for (const extra of forbidden) expect(intervals, symbol).not.toContain(extra)
        if (symbol === "Ebmaj7b9") expect(midi, symbol).toContain(76)
        if (instrument === "guitar") {
          expect(midi.length).toBeLessThanOrEqual(5)
          expect(midi.every((note) => note >= 40 && note <= 76), symbol).toBe(true)
        }
      }
      expect(labels.size, symbol).toBeGreaterThan(1)
    }
  })

  it.each(["piano", "guitar"] as const)("keeps the compound ninth in a compatible %s preset", async (instrument) => {
    await expect(playChord(chordFor("Cmaj9"), 1, instrument))
      .resolves.toEqual({ voicingLabel: "Rootless Type A" })

    expect(notesOn(instrument)).toEqual([52, 55, 59, 62])
  })

  it("fits high compound tones in the guitar range by lowering the voicing", async () => {
    await playChord(chordFor("B13#13"), 0, "guitar")

    expect(notesOn("guitar")).toEqual([47, 51, 57, 61, 69])
  })

  it("trims the implied ninth before any explicit tension on guitar", async () => {
    await playChord(chordFor("C13add2add4add11b5"), 0, "guitar")

    expect(notesOn("guitar")).toEqual([50, 53, 54, 65, 69])
  })

  it("does not repeat the low C in a fitted C13 guitar chord with Bass off", async () => {
    await playChord(chordFor("C13"), 0, "guitar", false)

    expect(notesOn("guitar")).toEqual([48, 52, 58, 62, 69])
    expect(notesOn("bass")).toEqual([])
  })

  it.each([true, false])("keeps all four F7 pitch classes with Guitar and Bass %s", async (useBass) => {
    const signatures = []
    for (let index = 0; index <= 4; index++) {
      played.length = 0
      await playChord(chordFor("F7"), index, "guitar", useBass)
      const notes = notesOn("guitar")
      expect(notesOn("bass")).toEqual(useBass ? [41] : [])
      if (!useBass) expect(notes[0]).toBe(53)
      expect(new Set([...notes, ...notesOn("bass")].map((midi) => midi % 12))).toEqual(new Set([0, 3, 5, 9]))
      signatures.push([...notes].sort((a, b) => a - b).join(","))
    }
    expect(new Set(signatures.slice(0, 4)).size).toBe(4)
    expect(signatures[4]).toBe(signatures[0])
  })

  it("skips the Cm7b13 inversions that become identical after guitar fitting", async () => {
    const chord = chordFor("Cm7b13")
    const first = [48, 51, 55, 58, 68]
    const guitarCycle = [first, [43, 46, 48, 51, 68], [46, 48, 51, 55, 68], first]
    for (const [index, notes] of guitarCycle.entries()) {
      played.length = 0
      await playChord(chord, index, "guitar")
      expect(notesOn("guitar")).toEqual(notes)
      expect(notesOn("bass")).toEqual([36])
    }
  })

  it("replays the only available voicing without adding a tone", async () => {
    const chord = chordFor("Cno3no5")
    for (let index = 0; index < 3; index++) {
      played.length = 0
      await playChord(chord, index, "guitar", false)
      expect(notesOn("guitar")).toEqual([48, 60])
      expect(notesOn("bass")).toEqual([])
    }
  })

  it("resolves written B-sharp roots and bass notes at the sampler", async () => {
    await playChord({ root: "B#", quality: "dom7" }, 0, "piano")
    expect(notesOn("piano")).toEqual([60, 64, 67, 70])
    expect(notesOn("bass")).toEqual([36])

    played.length = 0
    await playChord({ ...chordFor("F7"), bass: "B#" }, 0, "piano", false)
    expect(notesOn("piano")[0]).toBe(48)
    expect(notesOn("bass")).toEqual([])
  })

  it("keeps basic default and compatible library voicings, including slash bass", async () => {
    await playChord(chordFor("C"), 0, "piano")
    expect(notesOn("piano")).toEqual([60, 64, 67])
    played.length = 0

    await playChord(chordFor("Dm7/A"), 0, "guitar")
    expect(notesOn("guitar")).toEqual([60, 62, 65, 69])
    expect(notesOn("bass")).toEqual([45])
    played.length = 0

    await expect(playChord(chordFor("Dm7/A"), 1, "piano", false))
      .resolves.toEqual({ voicingLabel: "Drop 2" })
    expect(notesOn("piano")).toEqual([57, 62, 65, 60])
    expect(notesOn("bass")).toEqual([])
  })
})

describe("MIDI sent by playGuitarFrame", () => {
  it.each([
    ["G6", 43, 55], ["F7", 41, 53], ["D/F#", 42, 54], ["Bm7b5/F", 41, 53],
  ] as const)("sends every sounding string and preserves the bass route for %s", async (symbol, bassOn, bassOff) => {
    const chord = chordFor(symbol)
    const frame = selectedGuitarFrame(resolveGuitarFrames(chord), undefined, true)!
    await playGuitarFrame(chord, frame.midiNotes, frame.indicator, true, () => true)
    expect(notesOn("bass")).toEqual([bassOn])
    expect(notesOn("guitar")).toEqual(frame.midiNotes)

    played.length = 0
    await playGuitarFrame(chord, frame.midiNotes, frame.indicator, false, () => true)
    expect(notesOn("bass")).toEqual([])
    expect(notesOn("guitar")).toEqual([bassOff, ...frame.midiNotes])
  })
})

describe("replay with the guitar frame strip", () => {
  it.each([
    { mode: "strip", view: "full", symbol: "G6", beatIndex: 0, savedOverride: false },
    { mode: "both", view: "compact", symbol: "F7", beatIndex: 2, savedOverride: true },
  ] as const)("advances the visible default in $mode on $view", async ({ mode, view, symbol, beatIndex, savedOverride }) => {
    const chart = aprilShowers()
    const [section] = chart.sections
    const [measure] = section.measures
    const beat = measure.beats[beatIndex]
    const [slot] = beat.slots
    const frames = resolveGuitarFrames(slot.chord!)
    const positions = lookupGuitarChord(symbol)!.positions
    const { frets, baseFret } = positions.at(-1)!
    const slotSelections = savedOverride ? { [slot.id]: { frets, baseFret } } : {}
    chart.meta.guitarFrames = { enabled: true, mode, selections: {}, slotSelections }
    const store = useChartStore.getState()
    store.openLocalDocument(chart)
    store.setViewMode(view)
    const selection = { type: "slot" as const, sectionId: section.id, measureId: measure.id, beatId: beat.id, slotId: slot.id }
    store.setSelection(selection)
    usePlaybackStore.setState({ instrument: "guitar", useBass: true })

    for (const index of [0, 1, 2]) {
      played.length = 0
      replaySelectedChord()
      await vi.waitFor(() => expect(played.length).toBeGreaterThan(0))

      const settings = useChartStore.getState().chart.meta.guitarFrames!
      const stripFrame = selectedGuitarFrame(frames, settings.selections[frames.key])
      expect(stripFrame?.position).toEqual(positions[index])
      expect(settings.slotSelections).toEqual(slotSelections)
      expect(notesOn("guitar")).toEqual(positionToMidi(positions[index], INSTRUMENTS.guitar.openMidi))
    }

    if (savedOverride) {
      store.setGuitarFrameMode("strip")
      expect(useChartStore.getState().chart.meta.guitarFrames?.slotSelections).toEqual(slotSelections)
      store.setGuitarFrameMode("both")
      store.setViewMode("full")
      store.setSelection(selection)
      played.length = 0
      replaySelectedChord()
      await vi.waitFor(() => expect(played.length).toBeGreaterThan(0))
      expect(notesOn("guitar")).toEqual(positionToMidi(positions.at(-1)!, INSTRUMENTS.guitar.openMidi))
      expect(useChartStore.getState().chart.meta.guitarFrames?.slotSelections).toEqual(slotSelections)
    }
  })
})
