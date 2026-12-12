import type { CompactChordStyle } from "./chordCompact"
import type { FrameLineStyle } from "@pepperhorn/chordl-react"
import { create } from "zustand"
import { subscribeWithSelector } from "zustand/middleware"
import type {
  ChordChart,
  Selection,
  Section,
  Measure,
  Beat,
  BeatSlot,
  Chord,
  NashvilleChord,
  Division,
  SlashDuration,
  TimeSignature,
  ChartMeta,
  GuitarFrameSelection,
  GuitarFrameMode,
} from "./schema"
import { ChordChartSchema, guitarFrameMode } from "./schema"
import { harmonyKey, slotChord } from "./plugins/playback/harmony"
import { optionalAfterEndpoint, optionalEditContext, optionalPastMeter, validOptionalGroups } from "./optionalGroups"
import { pruneOrphanedVoltas, reallocateEndings, generateRepeatRegionId } from "./voltaState"
import { validBarlineStylesAt, cycleBarlineStyle } from "./barlineValidation"
import type { Barline as BarlineStyle } from "./schema"
import { buildUserStyle, UserStyleSchema, type UserStyle } from "./userStyle"
import type { GlyphMetricOverrides } from "./glyphs/registry"
import {
  createBeat,
  createBeatSlot,
  createEmptyChart,
  createMeasure,
  createSection,
  deepClone,
  generateId,
} from "./utils"
import { DIVISIONS } from "./constants"
import { DEFAULT_FONT_CONFIG, type FontConfig } from "./fonts"
import { SAMPLE_CHART } from "./sampleChart"
import {
  resolveChordEntry,
  type ChordEntryResolution,
} from "./chordParser"
import { findEffectiveChord } from "./utils"
import {
  hasAuthoredDuration,
  hasExplicitSlotContent,
  invalidSlashDurations,
  measureMeter,
  measureRhythm,
} from "./slashRhythm"

const NOTE_DURATION_CONFLICT = "This edit conflicts with a written note duration"

// ── UI State ───────────────────────────────────────────────────────────

/** Editable chart-level meta fields that can be focused by clicking the
 *  corresponding rendered text item. Matches the meta input ids in
 *  PropertiesPanel (`meta-field-<name>`). */
export type MetaField =
  | "title"
  | "subtitle"
  | "composer"
  | "arranger"
  | "copyright"
  | "footerText"
  | "style"

export type ChartViewMode = "full" | "compact"
export type CompactSize = "auto" | number
export const COMPACT_SIZE_MIN = 0.6
export const COMPACT_SIZE_MAX = 1.4
export const GUITAR_FRAME_SIZE_MIN = 0.6
export const GUITAR_FRAME_SIZE_MAX = 1.6

interface ViewPreferences {
  viewMode: ChartViewMode
  compactChordStyle: CompactChordStyle
  compactLyrics: boolean
}

const VIEW_PREFERENCES_KEY = "chordee.view-preferences"

interface DeviceViewPreferences extends ViewPreferences {
  compactSize: CompactSize
  guitarFrameSize: number
  guitarFrameStyle: FrameLineStyle
}

function loadChartViewPreferences(): DeviceViewPreferences {
  try {
    const stored = JSON.parse(localStorage.getItem(VIEW_PREFERENCES_KEY) ?? "null")
    const size = stored?.compactSize
    const frameSize = stored?.guitarFrameSize
    return {
      viewMode: stored?.viewMode === "compact" ? "compact" : "full",
      compactChordStyle: stored?.compactChordStyle === "stock" ? "stock" : "compact",
      compactLyrics: stored?.compactLyrics === true,
      compactSize: typeof size === "number" && size >= COMPACT_SIZE_MIN && size <= COMPACT_SIZE_MAX ? size : "auto",
      guitarFrameSize: typeof frameSize === "number" && frameSize >= GUITAR_FRAME_SIZE_MIN && frameSize <= GUITAR_FRAME_SIZE_MAX ? frameSize : 1,
      guitarFrameStyle: stored?.guitarFrameStyle === "handdrawn" ? "handdrawn" : "clean",
    }
  } catch {
    return { viewMode: "full", compactChordStyle: "compact", compactLyrics: false, compactSize: "auto", guitarFrameSize: 1, guitarFrameStyle: "clean" }
  }
}

export function loadViewPreferences(): ViewPreferences {
  const { viewMode, compactChordStyle, compactLyrics } = loadChartViewPreferences()
  return { viewMode, compactChordStyle, compactLyrics }
}

function saveViewPreferences({
  viewMode, compactChordStyle, compactLyrics, compactSize, guitarFrameSize, guitarFrameStyle,
}: DeviceViewPreferences) {
  try {
    localStorage.setItem(VIEW_PREFERENCES_KEY, JSON.stringify({
      viewMode, compactChordStyle, compactLyrics, compactSize, guitarFrameSize, guitarFrameStyle,
    }))
  } catch {
    // Storage may be unavailable. The view still works for this session.
  }
}

export interface EditorUIState extends DeviceViewPreferences {
  selection: Selection | null
  guitarFrameOverrides: Record<string, GuitarFrameSelection>
  guitarSlotOverrides: Record<string, GuitarFrameSelection | null>
  isPlaying: boolean
  zoom: number
  showSlashes: boolean
  showDynamics: boolean
  showLyrics: boolean
  showInstructions: boolean
  theme: "light" | "dark" | "high-contrast"
  articulationSize: "sm" | "md" | "lg" | "xl"
  showKeyboardShortcuts: boolean
  fontConfig: FontConfig
  /** User edits to glyph/stave geometry. Empty means "use the font's own
   *  SMuFL engraving defaults" — see lib/glyphs/registry.ts. */
  glyphOverrides: GlyphMetricOverrides
  justificationStrategy: "proportional" | "equal"
  measuresPerLineMode: "auto" | "fixed"
  editMode: "chord" | "rhythm"
  activeInput: "none" | "chord" | "dynamic" | "timesig" | "keysig"
  /** Transient signal: when set, the Properties panel opens its Chart tab and
   *  focuses the matching meta field. Cleared back to null once focused.
   *  Set by clicking a chart-level text item (title, composer, …). */
  focusField: MetaField | null
  paperTexture: "none" | "subtle" | "crumpled"
  bgColor: string
  toast: { message: string; type: "info" | "warning" | "error"; id: number } | null
  activePluginPanel: string | null
  enabledPlugins: string[]
  /** When set, the chart-level Ending picker is rendered anchored at
   *  `anchorRect`. Stored centrally so only one picker exists at a time
   *  (instead of every BarGroup carrying its own open-state). */
  endingPicker: {
    sectionId: string
    measureId: string
    anchorRect: { left: number; top: number; width: number; height: number }
  } | null
  /** Read-only viewing mode (e.g. opened a shared chart you don't own and
   *  can't edit). Disables Save and edit affordances. */
  readOnly: boolean
  /** When read-only, indicates the user can fork a copy into their own
   *  account. Drives the "Fork to my account" CTA. */
  canFork: boolean
  /** Active share metadata when the editor was opened via /c/<code>. */
  activeShare: {
    code: string
    visibility: "private" | "link_view" | "link_edit" | "public"
    ownerId: string | null
    source: "owned" | "anonymous"
  } | null
}

// ── History ────────────────────────────────────────────────────────────

interface HistoryEntry {
  chart: ChordChart
  description: string
}

const MAX_HISTORY = 50

// ── Store Interface ────────────────────────────────────────────────────

export interface ChartState {
  chart: ChordChart
  ui: EditorUIState
  history: HistoryEntry[]
  historyIndex: number

  // Chart mutations
  /** Replace the current document with an editable local document. */
  openLocalDocument: (chart: ChordChart) => void
  /** Replace the current document with a shared document and its access state. */
  openSharedDocument: (
    chart: ChordChart,
    state: {
      readOnly: boolean
      canFork: boolean
      activeShare: EditorUIState["activeShare"]
    }
  ) => void
  /** @deprecated Prefer an explicit document transition API. */
  setChart: (chart: ChordChart) => void
  updateMeta: (meta: Partial<ChartMeta>) => void
  setGuitarFrameMode: (mode: GuitarFrameMode) => void
  setGuitarFrameSelection: (key: string, selection: GuitarFrameSelection) => void
  setGuitarSlotSelection: (slotId: string, selection: GuitarFrameSelection | null) => void

  // Section operations
  addSection: (name?: string) => void
  updateSection: (id: string, updates: Partial<Section>) => void
  setSectionTimeSignature: (id: string, beats: number, beatUnit: 2 | 4 | 8 | 16) => void
  setMeasureTimeSignature: (
    sectionId: string,
    measureId: string,
    beats: number,
    beatUnit: 2 | 4 | 8 | 16
  ) => void
  clearMeasureTimeSignature: (sectionId: string, measureId: string) => void
  setMeasureKeySignature: (sectionId: string, measureId: string, key?: string) => void
  deleteSection: (id: string) => void
  reorderSections: (fromIndex: number, toIndex: number) => void

  // Measure operations
  addMeasure: (sectionId: string) => void
  updateMeasure: (sectionId: string, measureId: string, updates: Partial<Measure>) => void
  /** Apply multiple measure updates as a single mutation (one undo entry). */
  updateMeasures: (
    description: string,
    edits: Array<{ sectionId: string; measureId: string; updates: Partial<Measure> }>,
  ) => void
  /** Cycle a barline style and reflow endings as a single atomic
   *  mutation. Encapsulates the no-nested-repeats validation, the
   *  repeatRegionId stamping/clearing on repeatStart transitions, and
   *  the post-edit `reallocateEndings` pass that keeps multi-ending
   *  cascades in sync with the close-repeat layout. */
  cycleBarline: (sectionId: string, measureId: string, side: "start" | "end") => void
  deleteMeasure: (sectionId: string, measureId: string) => void

  // Ending picker
  openEndingPicker: (
    sectionId: string,
    measureId: string,
    anchorRect: { left: number; top: number; width: number; height: number },
  ) => void
  closeEndingPicker: () => void

  // Beat operations
  updateBeat: (sectionId: string, measureId: string, beatId: string, updates: Partial<Beat>) => void
  setBeatDivision: (sectionId: string, measureId: string, beatId: string, division: Division) => boolean

  // Slot operations
  setSlashDuration: (sectionId: string, measureId: string, beatId: string, slotId: string, duration?: SlashDuration) => void
  updateSlot: (sectionId: string, measureId: string, beatId: string, slotId: string, updates: Partial<BeatSlot>) => boolean
  setSlotChord: (sectionId: string, measureId: string, beatId: string, slotId: string, chord: Chord | null) => boolean
  setOptionalChord: (sectionId: string, slotId: string, value: string, extend: boolean) => string | null
  endOptionalGroup: (sectionId: string, slotId: string) => boolean
  removeOptionalChord: (sectionId: string, slotId: string) => boolean
  setSlotNashville: (sectionId: string, measureId: string, beatId: string, slotId: string, nashvilleChord: NashvilleChord | null) => void
  applyRawChordEntry: (
    sectionId: string,
    measureId: string,
    beatId: string,
    slotId: string,
    rawValue: string,
    isNashville: boolean
  ) => ChordEntryResolution

  // Selection
  setSelection: (selection: Selection | null) => void

  // UI
  setViewMode: (viewMode: ChartViewMode) => void
  setCompactChordStyle: (compactChordStyle: CompactChordStyle) => void
  setCompactLyrics: (compactLyrics: boolean) => void
  setCompactSize: (compactSize: CompactSize) => void
  setGuitarFrameSize: (guitarFrameSize: number) => void
  setGuitarFrameStyle: (guitarFrameStyle: FrameLineStyle) => void
  setZoom: (zoom: number) => void
  toggleShowSlashes: () => void
  toggleShowDynamics: () => void
  toggleShowLyrics: () => void
  toggleShowInstructions: () => void
  setTheme: (theme: EditorUIState["theme"]) => void
  setArticulationSize: (size: EditorUIState["articulationSize"]) => void
  /** Configure read-only viewing (e.g. shared link). */
  setShareState: (state: {
    readOnly: boolean
    canFork: boolean
    activeShare: EditorUIState["activeShare"]
  }) => void
  /** Reset share state to a normal owned-editor session. */
  clearShareState: () => void
  toggleShowKeyboardShortcuts: () => void
  setFontConfig: (config: Partial<FontConfig>) => void
  setGlyphOverrides: (overrides: GlyphMetricOverrides) => void
  resetGlyphOverrides: () => void
  setJustificationStrategy: (s: "proportional" | "equal") => void
  setMeasuresPerLineMode: (mode: "auto" | "fixed") => void
  toggleEditMode: () => void
  setEditMode: (mode: "chord" | "rhythm") => void
  setActiveInput: (input: "none" | "chord" | "dynamic" | "timesig" | "keysig") => void
  setFocusField: (field: MetaField | null) => void
  setPaperTexture: (texture: "none" | "subtle" | "crumpled") => void
  setBgColor: (color: string) => void
  showToast: (message: string, type?: "info" | "warning" | "error") => void
  clearToast: () => void
  togglePluginPanel: (id: string) => void
  setPluginEnabled: (id: string, enabled: boolean) => void

  // History
  canEditDocument: () => boolean
  undo: () => void
  redo: () => void
  canUndo: () => boolean
  canRedo: () => boolean

  // I/O
  exportJSON: () => string
  importJSON: (json: string) => boolean
}

// ── Helpers ────────────────────────────────────────────────────────────

function findSection(chart: ChordChart, sectionId: string): Section | undefined {
  return chart.sections.find((s) => s.id === sectionId)
}

function findMeasure(section: Section, measureId: string): Measure | undefined {
  return section.measures.find((m) => m.id === measureId)
}

function findBeat(measure: Measure, beatId: string): Beat | undefined {
  return measure.beats.find((b) => b.id === beatId)
}

function findSlot(beat: Beat, slotId: string): BeatSlot | undefined {
  return beat.slots.find((s) => s.id === slotId)
}

function frameSlotKeys(chart: ChordChart, ids: Set<string>) {
  const keys = new Map<string, string>()
  for (const section of chart.sections) for (const measure of section.measures) {
    for (const beat of measure.beats) for (const slot of beat.slots) {
      if (!ids.has(slot.id)) continue
      const chord = slotChord(slot, chart.meta)
      if (chord) keys.set(slot.id, harmonyKey(chord))
    }
  }
  return keys
}

function pruneGuitarSlotSelections(previous: ChordChart, chart: ChordChart) {
  const selections = chart.meta.guitarFrames?.slotSelections
  if (!selections) return
  const ids = new Set(Object.keys(selections))
  if (!ids.size) return
  const before = frameSlotKeys(previous, ids)
  const after = frameSlotKeys(chart, ids)
  for (const id of ids) {
    if (!after.has(id) || after.get(id) !== before.get(id)) delete selections[id]
  }
}

function sameFrame(a: GuitarFrameSelection | null | undefined, { frets, baseFret }: GuitarFrameSelection) {
  return a?.baseFret === baseFret && frets.every((fret, i) => a.frets[i] === fret)
}

/** Regroup `section.measures` from index `startIdx` (inclusive) to the end
 *  of the section into bars of `target` meter. Bars before `startIdx` stay
 *  unchanged. Beats from the regrouped range are flattened (preserving
 *  beat data and IDs), padded to a multiple of `target.beats` with empty
 *  rests, then split into new measures. The first new measure inherits
 *  the original measure[startIdx].barlineStart; the last new measure
 *  inherits the original section's final barlineEnd. Interior repeats,
 *  endings, voltas, and wholeRest flags within the regrouped range are
 *  reset. */
function regroupRange(
  section: Section,
  startIdx: number,
  target: TimeSignature
): void {
  const tail = section.measures.slice(startIdx)
  if (tail.length === 0) return
  // Rebar the existing primary timeline as before, but drop alternatives
  // beyond the new bar end instead of carrying them into a different bar.
  for (const slot of optionalPastMeter(tail, target.beats)) delete slot.optional
  const firstStart = tail[0].barlineStart
  const lastEnd = tail[tail.length - 1].barlineEnd
  const allBeats: Beat[] = tail.flatMap((m) => m.beats)

  const { beats, beatUnit } = target
  const remainder = allBeats.length % beats
  if (remainder !== 0) {
    const pad = beats - remainder
    for (let i = 0; i < pad; i++) allBeats.push(createBeat())
  }
  if (allBeats.length === 0) {
    for (let i = 0; i < beats; i++) allBeats.push(createBeat())
  }

  const newTail: Measure[] = []
  for (let i = 0; i < allBeats.length; i += beats) {
    const measure = createMeasure({ beats, beatUnit })
    measure.beats = allBeats.slice(i, i + beats)
    newTail.push(measure)
  }
  newTail[0].barlineStart = firstStart
  newTail[newTail.length - 1].barlineEnd = lastEnd
  // A meter edit replaces bar IDs. Keep signatures at their original opening beats.
  let offset = 0
  for (const measure of tail) {
    if (measure.keySignature !== undefined) {
      newTail[Math.min(Math.floor(offset / beats), newTail.length - 1)].keySignature = measure.keySignature
    }
    offset += measure.beats.length
  }

  section.measures = [...section.measures.slice(0, startIdx), ...newTail]
}

// ── Store ──────────────────────────────────────────────────────────────

export const useChartStore = create<ChartState>()(
  subscribeWithSelector((set, get) => {
    function canEditDocument() {
      const { readOnly, viewMode } = get().ui
      return !readOnly && viewMode !== "compact"
    }

    // Commit `newChart` as the new current state. Invariant:
    // history[historyIndex] always deep-equals the live chart, so redo has a
    // post-mutation snapshot to return to. (The previous design saved the
    // chart *before* each mutation and never stored the latest state, which
    // silently broke redo: change → undo → redo landed back on the
    // pre-change snapshot.)
    function pushHistory(description: string, newChart: ChordChart) {
      const { history, historyIndex } = get()
      let newHistory = history.slice(0, historyIndex + 1)
      newHistory.push({ chart: deepClone(newChart), description })
      if (newHistory.length > MAX_HISTORY) {
        newHistory = newHistory.slice(newHistory.length - MAX_HISTORY)
      }
      set({ chart: newChart, history: newHistory, historyIndex: newHistory.length - 1 })
    }

    function openDocument(
      chart: ChordChart,
      shareState: Pick<EditorUIState, "readOnly" | "canFork" | "activeShare">
    ) {
      const nextChart = deepClone(chart)
      set((state) => ({
        chart: nextChart,
        history: [{ chart: deepClone(nextChart), description: "Open document" }],
        historyIndex: 0,
        ui: {
          ...state.ui,
          ...shareState,
          selection: null,
          guitarFrameOverrides: {},
          guitarSlotOverrides: {},
          endingPicker: null,
          activeInput: "none",
          focusField: null,
        },
      }))
    }

    function mutateChart(
      description: string,
      mutator: (chart: ChordChart) => void | false
    ): boolean {
      if (!canEditDocument()) return false
      const previous = get().chart
      const chart = deepClone(previous)
      if (mutator(chart) === false) return false
      const invalid = invalidSlashDurations(chart)
      if (invalid.size) {
        const alreadyInvalid = invalidSlashDurations(previous)
        if ([...invalid].some((id) => !alreadyInvalid.has(id))) {
          get().showToast(NOTE_DURATION_CONFLICT, "warning")
          return false
        }
      }
      // After every mutation, sweep endings whose region was deleted,
      // unpaired, or had its repeatRegionId cleared. Cheap (one chart
      // walk) and means callers never have to think about orphans.
      pruneOrphanedVoltas(chart)
      pruneGuitarSlotSelections(previous, chart)
      pushHistory(description, chart)
      return true
    }

    // After an operation that rebars a section (replacing measure/beat IDs),
    // point the selection at the first beat of the bar now sitting at
    // `barIdx`, so selection-driven panels stay anchored instead of dangling.
    function reanchorSelectionToBar(sectionId: string, barIdx: number) {
      if (barIdx < 0) return
      const section = findSection(get().chart, sectionId)
      const measure = section?.measures[barIdx]
      if (!section || !measure) return
      set((s) => ({
        ui: {
          ...s.ui,
          selection: {
            type: "beat",
            sectionId: section.id,
            measureId: measure.id,
            beatId: measure.beats[0]?.id,
          },
        },
      }))
    }

    return {
      chart: SAMPLE_CHART,
      ui: {
        ...loadChartViewPreferences(),
        selection: null,
        guitarFrameOverrides: {},
        guitarSlotOverrides: {},
        isPlaying: false,
        zoom: 100,
        showSlashes: true,
        showDynamics: true,
        showLyrics: true,
        showInstructions: true,
        theme: "light",
        articulationSize: "md",
        showKeyboardShortcuts: false,
        fontConfig: { ...DEFAULT_FONT_CONFIG },
        glyphOverrides: {},
        justificationStrategy: "proportional",
        measuresPerLineMode: "auto",
        editMode: "chord",
        activeInput: "none",
        focusField: null,
        paperTexture: "subtle",
        bgColor: "#ffffff",
        toast: null,
        activePluginPanel: null,
        enabledPlugins: ["playback"],
        endingPicker: null,
        readOnly: false,
        canFork: false,
        activeShare: null,
      },
      history: [{ chart: deepClone(SAMPLE_CHART), description: "Initial" }],
      historyIndex: 0,

      // ── Chart mutations ──────────────────────────────────────

      openLocalDocument: (chart) => {
        openDocument(chart, {
          readOnly: false,
          canFork: false,
          activeShare: null,
        })
      },

      openSharedDocument: (chart, shareState) => {
        openDocument(chart, shareState)
      },

      setChart: (chart) => {
        pushHistory("Set chart", deepClone(chart))
      },

      updateMeta: (meta) => {
        mutateChart("Update metadata", (chart) => {
          Object.assign(chart.meta, meta)
        })
      },

      setGuitarFrameMode: (mode) => {
        const { chart, ui } = get()
        const current = chart.meta.guitarFrames
        if (ui.readOnly || guitarFrameMode(current) === mode) return
        const guitarFrames = { ...current, mode, enabled: mode !== "off", selections: current?.selections ?? {} }
        pushHistory("Change guitar frame mode", { ...chart, meta: { ...chart.meta, guitarFrames } })
      },

      setGuitarFrameSelection: (key, selection) => {
        const { chart, ui } = get()
        const current = chart.meta.guitarFrames
        if (!current || guitarFrameMode(current) === "off") return
        const { frets, baseFret } = selection
        const previous = ui.guitarFrameOverrides[key] ?? current.selections[key]
        if (sameFrame(previous, selection)) return
        const identity = { frets: [...frets], baseFret }
        if (ui.readOnly) {
          set({ ui: { ...ui, guitarFrameOverrides: { ...ui.guitarFrameOverrides, [key]: identity } } })
          return
        }
        const guitarFrames = { ...current, selections: { ...current.selections, [key]: identity } }
        pushHistory("Change guitar frame", { ...chart, meta: { ...chart.meta, guitarFrames } })
      },

      setGuitarSlotSelection: (slotId, selection) => {
        const { chart, ui } = get()
        const current = chart.meta.guitarFrames
        if (!current || guitarFrameMode(current) === "off" || !frameSlotKeys(chart, new Set([slotId])).has(slotId)) return
        const local = ui.guitarSlotOverrides[slotId]
        const previous = local === undefined ? current.slotSelections?.[slotId] : local
        if (selection ? sameFrame(previous, selection) : !previous) return
        const identity = selection && { frets: [...selection.frets], baseFret: selection.baseFret }
        if (ui.readOnly) {
          set({ ui: { ...ui, guitarSlotOverrides: { ...ui.guitarSlotOverrides, [slotId]: identity } } })
          return
        }
        const slotSelections = { ...current.slotSelections }
        if (identity) slotSelections[slotId] = identity
        else delete slotSelections[slotId]
        const guitarFrames = { ...current, slotSelections }
        pushHistory(identity ? "Change slot guitar frame" : "Clear slot guitar frame", { ...chart, meta: { ...chart.meta, guitarFrames } })
      },

      // ── Section operations ───────────────────────────────────

      addSection: (name) => {
        mutateChart("Add section", (chart) => {
          chart.sections.push(createSection(name))
        })
      },

      updateSection: (id, updates) => {
        mutateChart("Update section", (chart) => {
          const section = findSection(chart, id)
          if (section) Object.assign(section, updates)
        })
      },

      setSectionTimeSignature: (id, beats, beatUnit) => {
        mutateChart("Change time signature", (chart) => {
          const section = findSection(chart, id)
          if (!section) return
          section.timeSignature = { beats, beatUnit }
          regroupRange(section, 0, { beats, beatUnit })
          // Section-wide change clears all in-section meter overrides.
          for (const m of section.measures) delete m.timeSignature
        })
      },

      setMeasureTimeSignature: (sectionId, measureId, beats, beatUnit) => {
        let targetIdx = -1
        const changed = mutateChart("Change time signature", (chart) => {
          const section = findSection(chart, sectionId)
          if (!section) return
          const idx = section.measures.findIndex((m) => m.id === measureId)
          if (idx < 0) return

          if (idx === 0) {
            // First bar of section — change the section's starting meter.
            section.timeSignature = { beats, beatUnit }
            regroupRange(section, 0, { beats, beatUnit })
            for (const m of section.measures) delete m.timeSignature
            targetIdx = 0
            return
          }

          // Mid-section override: bars before idx stay; bars from idx
          // forward get regrouped into the new meter, with the override
          // recorded on the first new measure.
          regroupRange(section, idx, { beats, beatUnit })
          const firstNew = section.measures[idx]
          if (firstNew) firstNew.timeSignature = { beats, beatUnit }
          targetIdx = idx
        })
        // Regrouping replaces the bar's measures/beats with fresh IDs, so the
        // old selection is now dangling. Re-anchor to the first beat of the
        // rebarred bar so the panel keeps showing the bar the user just edited.
        if (changed) reanchorSelectionToBar(sectionId, targetIdx)
      },

      clearMeasureTimeSignature: (sectionId, measureId) => {
        let targetIdx = -1
        const changed = mutateChart("Clear time signature change", (chart) => {
          const section = findSection(chart, sectionId)
          if (!section) return
          const idx = section.measures.findIndex((m) => m.id === measureId)
          if (idx <= 0) return
          // Effective meter at this bar reverts to whatever the prior bar's
          // meter was (walk backward).
          let effective: TimeSignature = section.timeSignature
          for (let i = 0; i < idx; i++) {
            const ts = section.measures[i].timeSignature
            if (ts) effective = ts
          }
          regroupRange(section, idx, effective)
          // Override on this bar is no longer needed.
          delete section.measures[idx].timeSignature
          targetIdx = idx
        })
        // Re-anchor selection to the rebarred bar (see setMeasureTimeSignature).
        if (changed) reanchorSelectionToBar(sectionId, targetIdx)
      },

      deleteSection: (id) => {
        mutateChart("Delete section", (chart) => {
          chart.sections = chart.sections.filter((s) => s.id !== id)
        })
      },

      reorderSections: (fromIndex, toIndex) => {
        mutateChart("Reorder sections", (chart) => {
          const [section] = chart.sections.splice(fromIndex, 1)
          chart.sections.splice(toIndex, 0, section)
        })
      },

      // ── Measure operations ───────────────────────────────────

      addMeasure: (sectionId) => {
        mutateChart("Add measure", (chart) => {
          const section = findSection(chart, sectionId)
          if (section) {
            section.measures.push(createMeasure(section.timeSignature))
          }
        })
      },

      setMeasureKeySignature: (sectionId, measureId, key) => {
        mutateChart(key === undefined ? "Remove key change" : "Set key change", (chart) => {
          const section = findSection(chart, sectionId)
          const measure = section && findMeasure(section, measureId)
          if (!measure || measure.keySignature === key) return false
          if (key === undefined) delete measure.keySignature
          else measure.keySignature = key
        })
      },

      updateMeasure: (sectionId, measureId, updates) => {
        mutateChart("Update measure", (chart) => {
          const section = findSection(chart, sectionId)
          if (!section) return
          const measure = findMeasure(section, measureId)
          if (measure) Object.assign(measure, updates)
        })
      },

      updateMeasures: (description, edits) => {
        if (edits.length === 0) return
        mutateChart(description, (chart) => {
          for (const edit of edits) {
            const section = findSection(chart, edit.sectionId)
            if (!section) continue
            const measure = findMeasure(section, edit.measureId)
            if (measure) Object.assign(measure, edit.updates)
          }
        })
      },

      cycleBarline: (sectionId, measureId, side) => {
        // Snapshot live state to compute the next style + validation.
        const chart = get().chart
        const valid = validBarlineStylesAt(chart, sectionId, measureId, side)
        const liveSection = chart.sections.find((s) => s.id === sectionId)
        const liveMeasure = liveSection?.measures.find((m) => m.id === measureId)
        if (!liveMeasure) return
        const field = side === "start" ? "barlineStart" : "barlineEnd"
        const current = (liveMeasure[field] ?? "single") as BarlineStyle
        const next = cycleBarlineStyle(current, valid)
        if (next === current) return // nothing to do

        mutateChart("Cycle barline", (chart) => {
          const section = findSection(chart, sectionId)
          if (!section) return
          const measure = findMeasure(section, measureId)
          if (!measure) return
          if (side === "start") {
            measure.barlineStart = next
          } else {
            measure.barlineEnd = next
          }
          // Stamp / clear repeatRegionId on repeatStart transitions so
          // findRepeatRegions can identify the new region.
          if (next === "repeatStart" && current !== "repeatStart") {
            measure.repeatRegionId = generateRepeatRegionId()
          } else if (current === "repeatStart" && next !== "repeatStart") {
            delete (measure as Measure).repeatRegionId
          }
          // Reflow endings inside the same mutation so the cascade
          // (snap existing 1st ending, shift 2nd, pop new 3rd) lands as
          // a single undoable step.
          reallocateEndings(chart)
        })
      },

      openEndingPicker: (sectionId, measureId, anchorRect) => {
        set((state) => ({
          ui: { ...state.ui, endingPicker: { sectionId, measureId, anchorRect } },
        }))
      },

      closeEndingPicker: () => {
        set((state) => ({ ui: { ...state.ui, endingPicker: null } }))
      },

      deleteMeasure: (sectionId, measureId) => {
        mutateChart("Delete measure", (chart) => {
          const section = findSection(chart, sectionId)
          if (section) {
            section.measures = section.measures.filter((m) => m.id !== measureId)
          }
        })
      },

      // ── Beat operations ──────────────────────────────────────

      updateBeat: (sectionId, measureId, beatId, updates) => {
        mutateChart("Update beat", (chart) => {
          const section = findSection(chart, sectionId)
          if (!section) return
          const measure = findMeasure(section, measureId)
          if (!measure) return
          const beat = findBeat(measure, beatId)
          if (beat) Object.assign(beat, updates)
        })
      },

      setBeatDivision: (sectionId, measureId, beatId, division) => {
        return mutateChart("Change division", (chart) => {
          const section = findSection(chart, sectionId)
          if (!section) return false
          const measure = findMeasure(section, measureId)
          if (!measure) return false
          const beat = findBeat(measure, beatId)
          if (!beat) return false

          const newSlotCount = DIVISIONS[division].slots
          const alternatives = new Map<number, NonNullable<BeatSlot["optional"]>>()
          for (const [index, slot] of beat.slots.entries()) {
            if (!slot.optional) continue
            const nextIndex = index * newSlotCount / beat.slots.length
            if (!Number.isInteger(nextIndex)) {
              get().showToast("This grid would move an optional chord", "warning")
              return false
            }
            alternatives.set(nextIndex, slot.optional)
          }
          if (hasAuthoredDuration(measure)) {
            // Keep content at its exact onset, or leave the old grid intact.
            const mapped = new Map<number, BeatSlot>()
            for (const [i, slot] of beat.slots.entries()) {
              const index = i * newSlotCount / beat.slots.length
              if (Number.isInteger(index)) mapped.set(index, slot)
              else if (hasExplicitSlotContent(slot)) {
                get().showToast("This grid would move a written note, rest or chord", "warning")
                return false
              }
            }
            beat.slots = Array.from({ length: newSlotCount }, (_, i) => mapped.get(i) ?? createBeatSlot())
            beat.division = division
            return
          }
          beat.division = division

          // Adjust slot count
          while (beat.slots.length < newSlotCount) {
            beat.slots.push(createBeatSlot())
          }
          beat.slots = beat.slots.slice(0, newSlotCount)
          if (alternatives.size) {
            beat.slots.forEach((slot, index) => {
              const optional = alternatives.get(index)
              if (optional) slot.optional = optional
              else delete slot.optional
            })
          }
        })
      },

      // ── Slot operations ──────────────────────────────────────

      setSlashDuration: (sectionId, measureId, beatId, slotId, duration) => {
        mutateChart("Set note duration", (chart) => {
          const section = findSection(chart, sectionId)
          const measure = section && findMeasure(section, measureId)
          const beat = measure && findBeat(measure, beatId)
          const slot = beat && findSlot(beat, slotId)
          if (!section || !measure || !slot || slot.slash.duration === duration) return false
          if (duration === undefined) delete slot.slash.duration
          else {
            if (!measureRhythm(measure, measureMeter(section, measure)).canSet(slotId, duration)) return false
            slot.slash.duration = duration
          }
        })
      },

      updateSlot: (sectionId, measureId, beatId, slotId, updates) => {
        return mutateChart("Update slot", (chart) => {
          const section = findSection(chart, sectionId)
          if (!section) return false
          const measure = findMeasure(section, measureId)
          if (!measure) return false
          const beat = findBeat(measure, beatId)
          if (!beat) return false
          const slot = findSlot(beat, slotId)
          if (!slot) return false
          Object.assign(slot, updates)
        })
      },

      setSlotChord: (sectionId, measureId, beatId, slotId, chord) => {
        return mutateChart("Set chord", (chart) => {
          const section = findSection(chart, sectionId)
          if (!section) return false
          const measure = findMeasure(section, measureId)
          if (!measure) return false
          const beat = findBeat(measure, beatId)
          if (!beat) return false
          const slot = findSlot(beat, slotId)
          if (!slot) return false
          slot.chord = chord
        })
      },

      setOptionalChord: (sectionId, slotId, value, extend) => {
        if (!canEditDocument()) return "Chart is read-only"
        const section = findSection(get().chart, sectionId)
        const context = section && optionalEditContext(section, slotId)
        if (!context) return "Select a chord position"
        const current = context.slot.optional
        const result = resolveChordEntry(value, current?.chord, false)
        if (result.kind === "invalid") return result.error
        if (result.kind !== "chord") return "Enter an optional chord"
        if (!current && context.insideGroup && !extend) return "This position is inside an optional group"
        if (!current && extend && !context.previous) return "No previous optional group"
        const groupId = current?.groupId ?? (extend ? context.previous?.groupId : undefined) ?? generateId()
        const chord = result.chord
        // A slash-only edit changes the bass without hiding the alternate's root.
        if (value.trim().startsWith("/")) delete chord.bassOnly
        if (JSON.stringify(current?.chord) === JSON.stringify(chord)) return null
        const changed = mutateChart(current ? "Edit optional chord" : "Add optional chord", (chart) => {
          const target = findSection(chart, sectionId)
          const edit = target && optionalEditContext(target, slotId)
          if (!target || !edit) return false
          edit.slot.optional = { chord, groupId }
          if (!validOptionalGroups(target)) return false
        })
        return changed ? null : "Optional chord could not be saved"
      },

      endOptionalGroup: (sectionId, slotId) => mutateChart("End optional group", (chart) => {
        const section = findSection(chart, sectionId)
        const context = section && optionalEditContext(section, slotId)
        if (!section || !context?.canEnd) return false
        const groupId = generateId()
        for (const { optional } of optionalAfterEndpoint(section, context.slot)) optional.groupId = groupId
      }),

      removeOptionalChord: (sectionId, slotId) => mutateChart("Remove optional chord", (chart) => {
        const section = findSection(chart, sectionId)
        const context = section && optionalEditContext(section, slotId)
        if (!context?.slot.optional) return false
        delete context.slot.optional
      }),

      setSlotNashville: (sectionId, measureId, beatId, slotId, nashvilleChord) => {
        mutateChart("Set Nashville chord", (chart) => {
          const section = findSection(chart, sectionId)
          if (!section) return
          const measure = findMeasure(section, measureId)
          if (!measure) return
          const beat = findBeat(measure, beatId)
          if (!beat) return
          const slot = findSlot(beat, slotId)
          if (slot) slot.nashvilleChord = nashvilleChord
        })
      },

      applyRawChordEntry: (
        sectionId,
        measureId,
        beatId,
        slotId,
        rawValue,
        isNashville
      ) => {
        if (!canEditDocument()) {
          return { kind: "invalid", error: "Document is read-only" }
        }

        const currentChart = get().chart
        const section = findSection(currentChart, sectionId)
        const measure = section && findMeasure(section, measureId)
        const beat = measure && findBeat(measure, beatId)
        const slot = beat && findSlot(beat, slotId)
        if (!slot) {
          return { kind: "invalid", error: "Chord slot not found" }
        }

        const resolution = resolveChordEntry(
          rawValue,
          findEffectiveChord(currentChart, slotId),
          isNashville
        )
        if (resolution.kind === "invalid") return resolution

        const changed = mutateChart(
          resolution.kind === "clear" ? "Clear chord" : "Set chord",
          (chart) => {
            const targetSection = findSection(chart, sectionId)
            const targetMeasure =
              targetSection && findMeasure(targetSection, measureId)
            const targetBeat =
              targetMeasure && findBeat(targetMeasure, beatId)
            const targetSlot = targetBeat && findSlot(targetBeat, slotId)
            if (!targetSlot) return

            targetSlot.noChord = false
            if (resolution.kind === "clear") {
              targetSlot.chord = null
              targetSlot.nashvilleChord = null
            } else if (resolution.kind === "chord") {
              targetSlot.chord = resolution.chord
              targetSlot.nashvilleChord = null
            } else {
              targetSlot.chord = null
              targetSlot.nashvilleChord = resolution.nashvilleChord
            }
          }
        )
        return changed ? resolution : { kind: "invalid", error: NOTE_DURATION_CONFLICT }
      },

      // ── Selection ────────────────────────────────────────────

      setSelection: (selection) => {
        set((state) => ({ ui: { ...state.ui, selection } }))
      },

      // ── UI ───────────────────────────────────────────────────

      setViewMode: (viewMode) => {
        const state = get()
        if (viewMode === state.ui.viewMode) return
        const ui: EditorUIState = {
          ...state.ui, viewMode, selection: null, activeInput: "none",
          focusField: null, endingPicker: null, activePluginPanel: null,
        }
        set({ ui })
        saveViewPreferences(ui)
      },
      setCompactChordStyle: (compactChordStyle) => {
        const ui = { ...get().ui, compactChordStyle }
        set({ ui })
        saveViewPreferences(ui)
      },
      setCompactLyrics: (compactLyrics) => {
        const ui = { ...get().ui, compactLyrics }
        set({ ui })
        saveViewPreferences(ui)
      },
      setCompactSize: (compactSize) => {
        const ui = { ...get().ui, compactSize }
        set({ ui })
        saveViewPreferences(ui)
      },
      setGuitarFrameSize: (guitarFrameSize) => {
        const ui = { ...get().ui, guitarFrameSize }
        set({ ui })
        saveViewPreferences(ui)
      },
      setGuitarFrameStyle: (guitarFrameStyle) => {
        const ui = { ...get().ui, guitarFrameStyle }
        set({ ui })
        saveViewPreferences(ui)
      },
      setZoom: (zoom) => set((s) => ({ ui: { ...s.ui, zoom: Math.max(50, Math.min(200, zoom)) } })),
      toggleShowSlashes: () => set((s) => ({ ui: { ...s.ui, showSlashes: !s.ui.showSlashes } })),
      toggleShowDynamics: () => set((s) => ({ ui: { ...s.ui, showDynamics: !s.ui.showDynamics } })),
      toggleShowLyrics: () => set((s) => ({ ui: { ...s.ui, showLyrics: !s.ui.showLyrics } })),
      toggleShowInstructions: () => set((s) => ({ ui: { ...s.ui, showInstructions: !s.ui.showInstructions } })),
      setTheme: (theme) => set((s) => ({ ui: { ...s.ui, theme } })),
      setArticulationSize: (articulationSize) => set((s) => ({ ui: { ...s.ui, articulationSize } })),
      setShareState: ({ readOnly, canFork, activeShare }) =>
        set((s) => ({ ui: { ...s.ui, readOnly, canFork, activeShare } })),
      clearShareState: () =>
        set((s) => ({ ui: { ...s.ui, readOnly: false, canFork: false, activeShare: null } })),
      toggleShowKeyboardShortcuts: () => set((s) => ({ ui: { ...s.ui, showKeyboardShortcuts: !s.ui.showKeyboardShortcuts } })),
      setFontConfig: (config) => set((s) => ({ ui: { ...s.ui, fontConfig: { ...s.ui.fontConfig, ...config } } })),
      setGlyphOverrides: (overrides) => set((s) => ({ ui: { ...s.ui, glyphOverrides: { ...s.ui.glyphOverrides, ...overrides } } })),
      resetGlyphOverrides: () => set((s) => ({ ui: { ...s.ui, glyphOverrides: {} } })),
      setJustificationStrategy: (justificationStrategy) => set((s) => ({ ui: { ...s.ui, justificationStrategy } })),
      setMeasuresPerLineMode: (measuresPerLineMode) => set((s) => ({ ui: { ...s.ui, measuresPerLineMode } })),
      toggleEditMode: () => set((s) => ({ ui: { ...s.ui, editMode: s.ui.editMode === "chord" ? "rhythm" : "chord" } })),
      setEditMode: (editMode) => set((s) => ({ ui: { ...s.ui, editMode } })),
      setActiveInput: (activeInput) => set((s) => ({ ui: { ...s.ui, activeInput } })),
      setFocusField: (focusField) => set((s) => ({ ui: { ...s.ui, focusField } })),
      setPaperTexture: (paperTexture) => set((s) => ({ ui: { ...s.ui, paperTexture } })),
      setBgColor: (bgColor) => set((s) => ({ ui: { ...s.ui, bgColor } })),
      showToast: (message, type = "info") => {
        const id = Date.now()
        set((s) => ({ ui: { ...s.ui, toast: { message, type, id } } }))
        setTimeout(() => {
          const current = useChartStore.getState().ui.toast
          if (current?.id === id) {
            set((s) => ({ ui: { ...s.ui, toast: null } }))
          }
        }, 3000)
      },
      clearToast: () => set((s) => ({ ui: { ...s.ui, toast: null } })),
      togglePluginPanel: (id) => set((s) => ({
        ui: { ...s.ui, activePluginPanel: s.ui.activePluginPanel === id ? null : id }
      })),
      setPluginEnabled: (id, enabled) => set((s) => ({
        ui: {
          ...s.ui,
          enabledPlugins: enabled
            ? [...s.ui.enabledPlugins.filter((p) => p !== id), id]
            : s.ui.enabledPlugins.filter((p) => p !== id),
        }
      })),

      // ── History ──────────────────────────────────────────────

      canEditDocument,

      undo: () => {
        if (!canEditDocument()) return
        const { history, historyIndex } = get()
        if (historyIndex <= 0) return
        const newIndex = historyIndex - 1
        set({
          chart: deepClone(history[newIndex].chart),
          historyIndex: newIndex,
        })
      },

      redo: () => {
        if (!canEditDocument()) return
        const { history, historyIndex } = get()
        if (historyIndex >= history.length - 1) return
        const newIndex = historyIndex + 1
        set({
          chart: deepClone(history[newIndex].chart),
          historyIndex: newIndex,
        })
      },

      canUndo: () => canEditDocument() && get().historyIndex > 0,
      canRedo: () =>
        canEditDocument() && get().historyIndex < get().history.length - 1,

      // ── I/O ──────────────────────────────────────────────────

      exportJSON: () => {
        const state = get()
        const { fontConfig, measuresPerLineMode, justificationStrategy, paperTexture, bgColor } = state.ui
        const style = buildUserStyle(
          fontConfig,
          measuresPerLineMode,
          state.chart.meta.measuresPerLine,
          justificationStrategy,
          undefined,
          { texture: paperTexture, bgColor },
        )
        // Embed the full style block on the chart so reopening restores the view.
        const bundle = { ...state.chart, style }
        return JSON.stringify(bundle, null, 2)
      },

      importJSON: (json) => {
        if (!canEditDocument()) {
          get().showToast("This shared chart is read-only", "warning")
          return false
        }

        // Two failure modes worth distinguishing for the user:
        //   1. Malformed JSON         → "Couldn't read file (not valid JSON)"
        //   2. Wrong shape / Zod fail → "File isn't a valid chord chart"
        // Both surface via toast; the chart is left untouched on either path.
        let data: unknown
        try {
          data = JSON.parse(json)
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err)
          console.error("[importJSON] JSON parse failed:", msg)
          get().showToast("Couldn't read file — not valid JSON", "error")
          return false
        }

        // Strip the embedded style block before validating against
        // ChordChartSchema (which doesn't know about it) and apply it to
        // UI state after chart loads. Style failures are non-fatal — we
        // warn and fall back to the user's current style.
        let embeddedStyle: UserStyle | null = null
        if (data && typeof data === "object" && "style" in data && (data as { style: unknown }).style) {
          const styleParse = UserStyleSchema.safeParse((data as { style: unknown }).style)
          if (styleParse.success) {
            embeddedStyle = styleParse.data
          } else {
            console.warn("[importJSON] Embedded style block is invalid, ignoring:", styleParse.error.message)
            get().showToast("Style block in file was ignored (invalid format)", "warning")
          }
          delete (data as { style?: unknown }).style
        }

        const chartParse = ChordChartSchema.safeParse(data)
        if (!chartParse.success) {
          const issue = chartParse.error.issues[0]
          const where = issue?.path.join(".") || "<root>"
          const msg = `${issue?.message ?? "validation failed"} at ${where}`
          console.error("[importJSON] schema validation failed:", chartParse.error.issues)
          get().showToast(`File isn't a valid chord chart — ${msg}`, "error")
          return false
        }
        if (chartParse.data.sections.some((section) => !validOptionalGroups(section))) {
          get().showToast("Optional chord groups cannot overlap or nest", "warning")
          return false
        }

        const chart = chartParse.data
        set((s) => {
          const next: Partial<EditorUIState> = {
            fontConfig: s.ui.fontConfig,
            measuresPerLineMode: s.ui.measuresPerLineMode,
            justificationStrategy: s.ui.justificationStrategy,
            paperTexture: s.ui.paperTexture,
            bgColor: s.ui.bgColor,
          }
          if (embeddedStyle) {
            next.fontConfig = { ...s.ui.fontConfig, ...embeddedStyle.fonts } as FontConfig
            next.measuresPerLineMode = embeddedStyle.layout.measuresPerLineMode
            next.justificationStrategy = embeddedStyle.layout.justification
            if (embeddedStyle.page) {
              next.paperTexture = embeddedStyle.page.texture
              next.bgColor = embeddedStyle.page.bgColor
            }
          }
          return { ui: { ...s.ui, ...next } }
        })
        // Loading a file is a discrete, undoable step; commit the parsed
        // chart through the history stack so undo/redo stay consistent.
        pushHistory("Import chart", chart)
        return true
      },
    }
  })
)
