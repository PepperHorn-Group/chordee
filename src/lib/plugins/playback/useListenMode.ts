import { useEffect } from "react"
import type { selectedGuitarFrame } from "../../guitarFrames"
import { guitarFrameMode, hasInlineGuitarFrames } from "../../schema"
import { useChartStore, type ChartState } from "../../store"
import { ensureLoaded, playChord, playGuitarFrame, stopAll } from "./audio-engine"
import { selectedHarmony, type Harmony } from "./harmony"
import { usePlaybackStore } from "./playback-store"

type AuditionSource = "listen" | "replay" | "frame"
type Frame = NonNullable<ReturnType<typeof selectedGuitarFrame>>
let active: { source: AuditionSource } | null = null
let lastPlayed: { key: string; slotId?: string; index: number; kind: "frame" | "voicing" } | null = null

function cancelAudition() {
  active = null
  stopAll()
}

function loadSounds() {
  const { setLoading } = usePlaybackStore.getState()
  void ensureLoaded(() => setLoading(true), () => setLoading(false)).catch(() => setLoading(false))
}

function canPlayFrames(state: ChartState) {
  return guitarFrameMode(state.chart.meta.guitarFrames) !== "off" && usePlaybackStore.getState().instrument === "guitar"
}

function usesSlotFrames({ chart, ui }: ChartState) {
  return ui.viewMode === "full" && hasInlineGuitarFrames(guitarFrameMode(chart.meta.guitarFrames))
}

function audition(harmony: Harmony & { slotId?: string }, source: AuditionSource, tappedFrame?: Frame) {
  cancelAudition()
  const request = { source }
  active = request
  const isCurrent = () => active === request
  const { instrument, useBass, setVoicingLabel } = usePlaybackStore.getState()
  const previous = lastPlayed?.key === harmony.key ? lastPlayed : null
  const index = previous?.kind === "voicing" ? previous.index + 1 : 0

  loadSounds()
  async function play() {
    let frame = tappedFrame ?? null
    let slotId = harmony.slotId
    if (!frame && canPlayFrames(useChartStore.getState())) {
      const { resolveGuitarFrames, resolvedSlotFrame, selectedGuitarFrame } = await import("../../guitarFrames")
      const state = useChartStore.getState()
      if (!isCurrent() || !canPlayFrames(state)) return
      const { chart, ui, setGuitarFrameSelection, setGuitarSlotSelection } = state
      const settings = chart.meta.guitarFrames
      slotId = usesSlotFrames(state) ? harmony.slotId : undefined
      const advance = source === "replay" && previous?.kind === "frame" && (!slotId || previous.slotId === slotId)
      const frames = resolveGuitarFrames(harmony.chord, harmony.key)
      frame = slotId
        ? resolvedSlotFrame(frames, slotId, settings, ui.guitarFrameOverrides, ui.guitarSlotOverrides, advance).frame
        : selectedGuitarFrame(frames, ui.guitarFrameOverrides[harmony.key] ?? settings?.selections[harmony.key], advance)
      if (advance && frame && frame.count > 1) {
        if (slotId) setGuitarSlotSelection(slotId, frame.position)
        else setGuitarFrameSelection(harmony.key, frame.position)
      }
    }

    const result = frame
      ? await playGuitarFrame(harmony.chord, frame.midiNotes, `Guitar frame ${frame.indicator}`, useBass, isCurrent)
      : await playChord(harmony.chord, index, instrument, useBass, isCurrent)
    if (!result || !isCurrent()) return
    lastPlayed = { key: harmony.key, slotId, index, kind: frame ? "frame" : "voicing" }
    setVoicingLabel(result.voicingLabel)
  }
  void play().catch(() => {
    if (isCurrent()) setVoicingLabel(null)
  })
}

export function auditionGuitarFrame(harmony: Harmony & { slotId?: string }, frame: Frame) {
  audition(harmony, "frame", frame)
}

export function replaySelectedChord() {
  const state = useChartStore.getState()
  const harmony = selectedHarmony(state, canPlayFrames(state))
  if (harmony) audition(harmony, "replay")
}

export function useListenMode() {
  useEffect(() => {
    if (usePlaybackStore.getState().listenMode) loadSounds()

    const unsubscribeChart = useChartStore.subscribe((state, previous) => {
      const selectionChanged = state.ui.selection !== previous.ui.selection
      if (!selectionChanged && state.chart === previous.chart && state.ui.viewMode === previous.ui.viewMode) return
      const { listenMode, setVoicingLabel } = usePlaybackStore.getState()
      const framesEnabled = canPlayFrames(state)
      const previouslyEnabled = canPlayFrames(previous)
      const slotFrames = framesEnabled && usesSlotFrames(state)
      if (framesEnabled !== previouslyEnabled || slotFrames !== (previouslyEnabled && usesSlotFrames(previous))) {
        cancelAudition()
        lastPlayed = null
        setVoicingLabel(null)
      }
      const harmony = selectedHarmony(state, framesEnabled)
      const previousHarmony = selectedHarmony(previous, previouslyEnabled)
      const harmonyChanged = harmony?.key !== previousHarmony?.key || (slotFrames && harmony?.slotId !== previousHarmony?.slotId)
      if (!selectionChanged && !harmonyChanged) return

      if (harmonyChanged || !harmony) {
        lastPlayed = null
        setVoicingLabel(null)
      }

      // Switching notation can change the source without editing the chord.
      const displayChanged = state.chart.meta.notationDisplay !== previous.chart.meta.notationDisplay
      if (listenMode && harmony && (selectionChanged || !displayChanged)) audition(harmony, "listen")
      else cancelAudition()
    })

    const unsubscribePlayback = usePlaybackStore.subscribe((state, previous) => {
      if (state.instrument !== previous.instrument || state.useBass !== previous.useBass) {
        cancelAudition()
        lastPlayed = null
        state.setVoicingLabel(null)
      }
      if (state.listenMode !== previous.listenMode) {
        if (state.listenMode) loadSounds()
        else if (active?.source === "listen") cancelAudition()
      }
    })

    return () => {
      unsubscribeChart()
      unsubscribePlayback()
      cancelAudition()
      lastPlayed = null
    }
  }, [])
}
