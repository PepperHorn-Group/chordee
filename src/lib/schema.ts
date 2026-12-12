import { z } from "zod"
import { createChartId } from "./chartId"

// ── Beat Slot ──────────────────────────────────────────────────────────

export const ChordSchema = z.object({
  root: z.string(),
  quality: z.string(),
  bass: z.string().optional(),
  extensions: z.array(z.string()).optional(),
  /**
   * When true, the chord is rendered as just its slash-bass ("/Bb") — the
   * root/quality are carried over from the preceding chord for a bass-walk
   * (e.g. Ebm7  /Bb  /Db) but kept on the object so playback stays correct.
   */
  bassOnly: z.boolean().optional(),
})

export const NashvilleChordSchema = z.object({
  degree: z.string(),
  quality: z.string().optional(),
  extensions: z.array(z.string()).optional(),
})

export const SlashDurationSchema = z.enum(["quarter", "eighth", "sixteenth"])

export const SlashSchema = z.object({
  articulation: z.string().default("none"),
  tied: z.boolean().default(false),
  rest: z.boolean().default(false),
  stem: z.boolean().default(false),
  stemDirection: z.enum(["up", "down"]).default("up"),
  duration: SlashDurationSchema.optional(),
})

export const BeatSlotSchema = z.object({
  id: z.string(),
  chord: ChordSchema.nullable().default(null),
  optional: z.object({ chord: ChordSchema, groupId: z.string() }).optional(),
  nashvilleChord: NashvilleChordSchema.nullable().default(null),
  noChord: z.boolean().default(false),
  slash: SlashSchema.default({}),
})

// ── Beat ───────────────────────────────────────────────────────────────

export const DivisionSchema = z.enum([
  "quarter",
  "eighth",
  "eighthTriplet",
  "sixteenth",
  "sixteenthTriplet",
  "thirtySecond",
  "half",
  "whole",
  "quarterTriplet",
])

export const BeatSchema = z.object({
  id: z.string(),
  division: DivisionSchema.default("quarter"),
  dynamics: z.string().optional(),
  lyrics: z.string().optional(),
  slots: z.array(BeatSlotSchema),
})

// ── Time Signature ─────────────────────────────────────────────────────

export const TimeSignatureSchema = z.object({
  beats: z.number().min(1).max(16),
  beatUnit: z.union([z.literal(2), z.literal(4), z.literal(8), z.literal(16)]),
})

// ── Measure ────────────────────────────────────────────────────────────

export const BarlineSchema = z.enum([
  "single",
  "double",
  "final",
  "repeatStart",
  "repeatEnd",
])

export const VoltaSchema = z.object({
  /** Stable id of the repeat region this volta belongs to. Set on the
   *  `repeatStart` measure as `repeatRegionId`. */
  regionId: z.string(),
  /** Display label — preset (e.g. "1.", "Last X.") or user-edited free text. */
  label: z.string(),
  /** The preset key the label was last derived from, used for uniqueness
   *  checks within a region. Free-text overrides keep the original key
   *  so they don't collide with the preset they sprouted from. */
  presetKey: z.string().optional(),
})

export const MeasureSchema = z.object({
  id: z.string(),
  instruction: z.string().optional(),
  /** Optional in-section time-signature change. When set, the meter
   *  changes at this measure and propagates forward until the next
   *  override or the end of the section. */
  timeSignature: TimeSignatureSchema.optional(),
  /** Staff key signature from this measure onward, including later sections. */
  keySignature: z.string().optional(),
  barlineStart: BarlineSchema.default("single"),
  barlineEnd: BarlineSchema.default("single"),
  repeatStart: z.boolean().default(false),
  repeatEnd: z.boolean().default(false),
  repeatCount: z.number().default(2),
  ending: z.number().optional(),
  wholeRest: z.boolean().default(false),
  beats: z.array(BeatSchema),
  /** Stable id of the repeat region opened on this measure. Only set when
   *  `barlineStart === "repeatStart"`. Identifies a region across edits. */
  repeatRegionId: z.string().optional(),
  /** Volta bracket starting at this measure (extends right until the next
   *  bar that has a volta in the same region, or until the region ends). */
  volta: VoltaSchema.optional(),
})

// ── Section ────────────────────────────────────────────────────────────

export const NavigationTypeSchema = z.enum([
  "segno",
  "coda",
  "dsSegno",
  "dsCoda",
  "dcCoda",
  "dcFine",
  "fine",
  "toCoda",
])

export const NavigationSchema = z.object({
  type: NavigationTypeSchema,
})

export const ShowTimeSignatureSchema = z.enum(["auto", "always", "never"])

export const SectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  timeSignature: TimeSignatureSchema.default({ beats: 4, beatUnit: 4 }),
  /** How the time signature renders at the section's first bar.
   *  "auto" (default) — show only on transition from prior section's meter.
   *  "always" — always show. "never" — never show. */
  showTimeSignature: ShowTimeSignatureSchema.default("auto"),
  rehearsalMark: z.string().optional(),
  navigation: NavigationSchema.optional(),
  measures: z.array(MeasureSchema),
})

// ── Chart ──────────────────────────────────────────────────────────────

export const ClefSchema = z.enum([
  "none",
  "treble",
  "alto",
  "tenor",
  "bass",
  "percussion",
])

export const NotationDisplaySchema = z.enum(["chords", "both", "nashville"])

const GuitarFrameSelectionSchema = z.object({
  frets: z.array(z.number().int().min(-1)).length(6),
  baseFret: z.number().int().positive(),
})

const GuitarFrameModeSchema = z.enum(["off", "strip", "inline", "both"])
const GuitarFrameSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  mode: GuitarFrameModeSchema.optional(),
  selections: z.record(GuitarFrameSelectionSchema),
  slotSelections: z.record(GuitarFrameSelectionSchema).optional(),
}).transform((settings): typeof settings & { enabled: boolean } => {
  const mode = guitarFrameMode(settings)
  return { ...settings, enabled: mode !== "off", mode }
})

export function guitarFrameMode(settings?: { enabled?: boolean; mode?: GuitarFrameMode }): GuitarFrameMode {
  return settings?.mode ?? (settings?.enabled ? "strip" : "off")
}

export function hasInlineGuitarFrames(mode: GuitarFrameMode) {
  return mode === "inline" || mode === "both"
}

export const ChartMetaSchema = z.preprocess(
  (raw) => {
    // Migrate legacy `notationType` → `notationDisplay`
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const m = raw as Record<string, unknown>
      if (m.notationDisplay === undefined && typeof m.notationType === "string") {
        const next = { ...m }
        next.notationDisplay = m.notationType === "nashville" ? "nashville" : "chords"
        delete next.notationType
        return next
      }
    }
    return raw
  },
  z.object({
    /** Stable client-side id, used as `external_id` for cloud saves. */
    id: z.string().uuid().default(createChartId),
    title: z.string().default("Untitled"),
    subtitle: z.string().default(""),
    composer: z.string().default(""),
    arranger: z.string().default(""),
    style: z.string().default(""),
    key: z.string().default("C"),
    tempo: z.number().default(120),
    tempoDivisor: z.enum(["whole", "half", "quarter", "eighth", "sixteenth"]).default("quarter"),
    tempoText: z.string().default(""),
    showTempo: z.boolean().default(true),
    notationDisplay: NotationDisplaySchema.default("chords"),
    measuresPerLine: z.number().default(4),
    clef: ClefSchema.default("treble"),
    clefDisplay: z.enum(["start", "section", "eachLine"]).default("start"),
    showClef: z.boolean().default(false),
    showKeySignature: z.boolean().default(true),
    guitarFrames: GuitarFrameSettingsSchema.optional(),
    copyright: z.string().default(""),
    footerText: z.string().default(""),
  })
)

export const ChordChartSchema = z.object({
  version: z.literal("1.0"),
  meta: ChartMetaSchema,
  sections: z.array(SectionSchema),
})

// ── Derived Types ──────────────────────────────────────────────────────

export type Chord = z.infer<typeof ChordSchema>
export type NashvilleChord = z.infer<typeof NashvilleChordSchema>
export type Slash = z.infer<typeof SlashSchema>
export type BeatSlot = z.infer<typeof BeatSlotSchema>
export type SlashDuration = z.infer<typeof SlashDurationSchema>
export type Division = z.infer<typeof DivisionSchema>
export type Beat = z.infer<typeof BeatSchema>
export type Barline = z.infer<typeof BarlineSchema>
export type Volta = z.infer<typeof VoltaSchema>
export type Measure = z.infer<typeof MeasureSchema>
export type TimeSignature = z.infer<typeof TimeSignatureSchema>
export type Navigation = z.infer<typeof NavigationSchema>
export type NavigationType = z.infer<typeof NavigationTypeSchema>
export type Section = z.infer<typeof SectionSchema>
export type Clef = z.infer<typeof ClefSchema>
export type ChartMeta = z.infer<typeof ChartMetaSchema>
export type GuitarFrameSelection = z.infer<typeof GuitarFrameSelectionSchema>
export type GuitarFrameMode = z.infer<typeof GuitarFrameModeSchema>
export type ChordChart = z.infer<typeof ChordChartSchema>

// ── Selection ──────────────────────────────────────────────────────────

export interface Selection {
  type: "section" | "measure" | "beat" | "slot"
  sectionId: string
  measureId?: string
  beatId?: string
  slotId?: string
}
