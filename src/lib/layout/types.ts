import type { CompactChordShape, CompactChordStyle } from "../chordCompact"
import type { GlyphMetricsPx, SmuflFontName } from "../glyphs/registry"
import type { CompactEvent, CompactTuplet } from "./compactRhythm"

export interface CompactLayoutOptions {
  chordStyle: CompactChordStyle
  lyrics: boolean
  chordFont?: string
  chordSize?: number
  musicFont?: SmuflFontName
  glyphMetrics?: GlyphMetricsPx
  clefScale?: number
  barlineScale?: number
  barlineFont?: string
  timeFont?: string
  lyricFont?: string
}
import type { EngravedRhythm } from "../slashRhythm"

export interface PrintLayoutOptions {
  allowScaling: boolean
  showLyrics: boolean
  showDynamics: boolean
  nashville: string
  timeSignature: string
  barlineScale: number
}

export interface LayoutConfig {
  containerWidth: number
  guitarFrameSize?: number
  print?: PrintLayoutOptions
  compact?: CompactLayoutOptions
  signatureMetrics?: {
    clefSize: number
    accidentalAdvance: number
    barlineScale: number
    barlineFont?: string
    timeFont: string
  }
  fonts: {
    chord: string
    lyric: string
    section: string
    rehearsal: string
    dynamic: string
  }
  screenInkFonts?: {
    chord: string
    lyric: string
    nashville: string
  }
  screenLyricsVisible?: boolean
  spacing: {
    beatPaddingX: number
    barPaddingX: number
    barGap: number
    sectionGap: number
    lineHeight: number
    lyricLineHeight: number
    staveHeight: number
    headerHeight: number
    chartPaddingX: number
    chartPaddingY: number
    clefKeySigWidth: number
  }
  justification: "proportional" | "equal"
  measuresPerLine: number | "auto"
  clefDisplay: "start" | "section" | "eachLine"
  /** Display mode for chord vs Nashville. */
  notationDisplay: "chords" | "both" | "nashville"
  /** Chart tonic, used to derive Nashville from chord roots when no
   *  explicit nashvilleChord exists on a slot. */
  chartKey: string
}

export interface LayoutResult {
  lines: LayoutLine[]
  totalHeight: number
  positionMap: PositionMap
  compact?: boolean
  contentWidth?: number
  scale?: number
}

export interface LayoutLine {
  y: number
  height: number
  /** Screen height is already scaled. Elements retain their local coordinates. */
  transform?: { scale: number; originX: number }
  sectionId?: string
  elements: LayoutElement[]
  ties?: LayoutTie[]
  compactRhythmY?: number
  optionalRow?: { height: number; items: LayoutOptionalChord[]; unplaced?: string[] }
  frameBand?: { height: number; frames: LayoutGuitarFrame[] }
}

export interface LayoutGuitarFrame {
  slotId: string
  x: number
  y: number
  width: number
  height: number
}

export interface LayoutOptionalChord {
  target: PositionEntry["target"]
  groupId: string
  text: string
  x: number
  y: number
  tier: number
  width: number
  scaleX: number
  edgeGuide?: { center: number; anchor: number; y: number }
  ascent: number
  descent: number
  glyphs: { text: string; font: string; x: number; y: number; part: "chord" | "open" | "close" | "continuation" }[]
}

export interface TieAnchor {
  x: number
  division: string
}

export interface LayoutTie {
  kind: "connected" | "out" | "in"
  from: number | TieAnchor
  to: number | TieAnchor
}

export type LayoutElement = LayoutSectionHeader | LayoutBarline | LayoutBar

export interface LayoutSectionHeader {
  type: "section-header"
  x: number
  width: number
  text: string
  rehearsalMark?: string
  sectionId: string
  timeSignature?: string
  navigation?: string
}

export interface LayoutBarline {
  type: "barline"
  x: number
  style: string
  height: number
}

export interface LayoutBar {
  type: "bar"
  x: number
  width: number
  measureId: string
  sectionId: string
  beats: LayoutBeat[]
  startBarline?: string
  endBarline?: string
  wholeRest?: boolean
  timeSignature?: { beats: number; beatUnit: number }
  showClef?: boolean
  keyName?: string
  openingSignature?: { x?: number; previousKey?: string; timeX?: number }
  keyChange?: { x: number; previousKey: string }
  inlineTimeX?: number
  compact?: {
    rhythmY?: number
    signatureY: number
    signatureWidth: number
    timeWidth: number
    bottom: number
    events: { event: CompactEvent; x: number }[]
    tuplets: CompactTuplet[]
    lyric?: { text: string; x: number; y: number; font: string }
  }
  printClefKeySigWidth?: number
  printTimeSignatureWidth?: number
}

export interface LayoutBeat {
  x: number
  width: number
  beatId: string
  slots: LayoutSlot[]
  division: string
  dynamic?: string
  chordScaleX?: number
  lyric?: { text: string; x: number; width: number; y: number; wrap?: { lines: string[]; lineHeight: number } }
}

export interface LayoutSlot {
  x: number
  width: number
  slotId: string
  chord?: { text: string; displayText: string; x: number; y: number; compact?: CompactChordShape }
  /** Nashville number rendered above the chord symbol when display="both",
   *  or in place of the chord when display="nashville". */
  nashville?: { text: string; x: number; y: number; primary: boolean; compact?: CompactChordShape }
  slash?: {
    x: number
    y: number
    articulation: string
    tied: boolean
    rest: boolean
    stem: boolean
    stemDirection: "up" | "down"
    rhythm?: EngravedRhythm
    tiedFromPrevious?: boolean
    compactX?: number
  }
}

export interface PositionMap {
  entries: PositionEntry[]
}

export interface PositionEntry {
  rect: { x: number; y: number; width: number; height: number }
  /** rect includes this scale, before any chart-wide scale or zoom. */
  systemScale?: number
  target: {
    sectionId: string
    measureId: string
    beatId: string
    slotId: string
  }
}
