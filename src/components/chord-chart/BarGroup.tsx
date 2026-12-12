import { Fragment } from "react"
import type { LayoutBar } from "@/lib/layout/types"
import { BeatSlotGroup } from "./BeatSlotGroup"
import { CompactRhythm } from "./CompactRhythm"
import { COMPACT_SIGNATURE_SCALE } from "@/lib/layout/compact"
import { ChordSymbol, CompactChordSymbol } from "./ChordSymbol"
import { getStaveMetrics } from "@/lib/layout/constants"
import { Barline } from "./Barline"
import { TimeSignatureDisplay } from "./TimeSignatureDisplay"
import { ClefKeySignature } from "./ClefKeySignature"
import { useChartStore } from "@/lib/store"
import {
  useEffectiveScale,
  useFontConfigField,
} from "@/lib/fontConfigContext"
import { estimateClefKeySigWidth } from "@/lib/keySignature"
import {
  isUnclosedRepeatStart,
  isOrphanedRepeatEnd,
} from "@/lib/barlineValidation"
import {
  useVoltaSlice,
  useRegionFor,
  type VoltaSlice,
} from "@/lib/voltaState"

interface BarGroupProps {
  bar: LayoutBar
  lineY: number
  print?: boolean
}

export function BarGroup({ bar, lineY, print = false }: BarGroupProps) {
  const selection = useChartStore((s) => print ? null : s.ui.selection)
  const cycleBarline = useChartStore((s) => s.cycleBarline)
  const openEndingPicker = useChartStore((s) => s.openEndingPicker)
  const isSelected = selection?.measureId === bar.measureId
  const showSlashes = useChartStore((s) => s.ui.showSlashes)
  const showDynamics = useChartStore((s) => s.ui.showDynamics)
  const showLyrics = useChartStore((s) => s.ui.showLyrics)
  const clef = useChartStore((s) => s.chart.meta.clef)
  const showClefSetting = useChartStore((s) => s.chart.meta.showClef ?? true)
  const chartKey = useChartStore((s) => s.chart.meta.key)

  // Region lookup comes from a precomputed Map threaded via context
  // (see ChartSVG → RegionMapContext) instead of walking the chart on
  // every render.
  const liveRegion = useRegionFor(bar.measureId)
  const voltaSlice = useVoltaSlice(bar.measureId)

  // "Don't forget to close this repeat" hint — only on the offending bar.
  // Pulled from live store state instead of subscribing to the whole chart.
  const startBarUnclosed = useChartStore((s) =>
    !print && bar.startBarline === "repeatStart"
      ? isUnclosedRepeatStart(s.chart, bar.sectionId, bar.measureId, "start")
      : false,
  )
  const endBarUnclosed = useChartStore((s) =>
    !print && bar.endBarline === "repeatStart"
      ? isUnclosedRepeatStart(s.chart, bar.sectionId, bar.measureId, "end")
      : false,
  )
  // "Add an ending OR new start repeat" hint — fires when a close-repeat
  // has no opener anywhere in the chart. Multi-close scenarios (each
  // close delimits an ending) are NOT orphans and don't trigger the hint.
  // Also suppressed when the bar is already part of an ending structure.
  const startBarOrphanEndRaw = useChartStore((s) =>
    !print && bar.startBarline === "repeatEnd"
      ? isOrphanedRepeatEnd(s.chart, bar.sectionId, bar.measureId, "start")
      : false,
  )
  const endBarOrphanEndRaw = useChartStore((s) =>
    !print && bar.endBarline === "repeatEnd"
      ? isOrphanedRepeatEnd(s.chart, bar.sectionId, bar.measureId, "end")
      : false,
  )
  const startBarOrphanEnd = startBarOrphanEndRaw && !voltaSlice
  const endBarOrphanEnd = endBarOrphanEndRaw && !voltaSlice

  /** Open the chart-level Ending picker anchored at the clicked element.
   *  Resolves the *owner* bar — for mid-slice clicks the picker still
   *  edits the volta on the absolute first bar of the slice. */
  const openPickerForOwner = (
    e: React.MouseEvent<SVGElement>,
    ownerSectionId: string,
    ownerMeasureId: string,
  ) => {
    const target = e.currentTarget as SVGGraphicsElement
    const r = target.getBoundingClientRect()
    openEndingPicker(ownerSectionId, ownerMeasureId, {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
    })
  }

  // Click handler for the start barline. The actual cycling logic
  // (validation, regionId stamping, ending reflow) lives in the store's
  // `cycleBarline` action so it runs as a single atomic mutation.
  // BarGroup just decides whether to cycle or open the ending picker.
  const cycleStartBarline = (e?: React.MouseEvent<SVGElement>) => {
    // Tapping inside a region opens the ending picker instead of cycling,
    // BUT only when the bar isn't already covered by an ending bracket.
    // Bars with an existing slice fall through to normal cycling so the
    // user can add close-repeats inside an existing ending (needed to
    // split a 2nd ending into 2nd + 3rd). To edit an existing ending,
    // click the bracket itself.
    if (
      liveRegion &&
      !voltaSlice &&
      bar.startBarline !== "repeatStart" &&
      bar.startBarline !== "repeatEnd" &&
      e
    ) {
      openPickerForOwner(e, bar.sectionId, bar.measureId)
      return
    }
    cycleBarline(bar.sectionId, bar.measureId, "start")
  }
  const cycleEndBarline = (e?: React.MouseEvent<SVGElement>) => {
    if (
      liveRegion &&
      !voltaSlice &&
      bar.endBarline !== "repeatStart" &&
      bar.endBarline !== "repeatEnd" &&
      e
    ) {
      openPickerForOwner(e, bar.sectionId, bar.measureId)
      return
    }
    cycleBarline(bar.sectionId, bar.measureId, "end")
  }

  const chordScale = useEffectiveScale("chordSize")
  const clefScale = useEffectiveScale("clefSize")
  const { chordBaseline, staveY } = getStaveMetrics(chordScale)

  const showKeySig = useChartStore((s) => s.chart.meta.showKeySignature ?? true)
  const shouldShowClef = !!bar.showClef && showClefSetting
  const opening = bar.openingSignature
  const shouldShowKeySig = showKeySig && (opening ? opening.x !== undefined : !!bar.showClef)
  const shouldShowAnything = shouldShowClef || shouldShowKeySig
  const keyName = bar.keyName ?? chartKey

  // Clef + key sig width for offset calculation
  const clefFontSize = Math.round(32 * clefScale)
  const clefKeySigWidth = shouldShowAnything
    ? bar.printClefKeySigWidth ?? (estimateClefKeySigWidth(print || showKeySig ? chartKey : "C", clef, clefFontSize) - (shouldShowClef ? 0 : clefFontSize))
    : 0

  const clefX = opening?.x ?? -(clefKeySigWidth + 4 + (bar.printTimeSignatureWidth ?? 0))

  return (
    <g
      className={`bar-group ${isSelected ? "bar-group--selected" : ""}`}
      data-measure-id={bar.measureId}
      data-section-id={bar.sectionId}
      transform={`translate(${bar.x}, 0)`}
    >
      {/* Measure selection highlight */}
      {isSelected && selection?.type === "measure" && (
        <rect
          className="bar-selection-highlight"
          x={0}
          y={0}
          width={bar.width}
          height={56}
          fill="hsl(var(--chart-primary))"
          opacity={0.08}
          rx={3}
        />
      )}

      {/* Clef + key signature — before time signature, at start of each line */}
      {shouldShowAnything && (
        <ClefKeySignature
          clef={clef}
          keyName={keyName}
          previousKey={opening?.previousKey}
          x={clefX}
          y={staveY}
          staffHeight={32}
          showClef={shouldShowClef}
          showKeySig={shouldShowKeySig}
        />
      )}

      {bar.keyChange && showKeySig && (
        <ClefKeySignature
          clef={clef}
          keyName={keyName}
          previousKey={bar.keyChange.previousKey}
          x={bar.keyChange.x}
          y={staveY}
          staffHeight={32}
          showClef={false}
          showKeySig
        />
      )}
      {bar.timeSignature && (
        <TimeSignatureDisplay
          beats={bar.timeSignature.beats}
          beatUnit={bar.timeSignature.beatUnit}
          x={opening?.timeX ?? bar.inlineTimeX ?? (print ? -(bar.printTimeSignatureWidth ?? 0) / 2 : -24)}
          y={staveY}
          height={32}
        />
      )}

      {/* Start barline */}
      {bar.startBarline && (
        <Barline
          style={bar.startBarline}
          x={0}
          height={32}
          yOffset={staveY}
          onCycle={print ? undefined : cycleStartBarline}
        />
      )}

      {/* Beats */}
      {bar.beats.map((beat) => (
        <Fragment key={beat.beatId}>
          <BeatSlotGroup
            beat={beat}
            barX={bar.x}
            lineY={lineY}
            sectionId={bar.sectionId}
            measureId={bar.measureId}
            showSlashes={showSlashes}
            showDynamics={showDynamics}
            showLyrics={showLyrics}
          />
          {/* The editor hides the active desktop chord behind its input. */}
          {print && (
            <g transform={`translate(${beat.x}, 0)`}>
              {beat.slots.map((slot) => slot.chord && (
                <ChordSymbol
                  key={slot.slotId}
                  text={slot.chord.displayText}
                  x={slot.x + slot.width / 2}
                  y={chordBaseline}
                  centered
                  transform={beat.chordScaleX
                    ? `translate(${(slot.x + slot.width / 2) * (1 - beat.chordScaleX)}, 0) scale(${beat.chordScaleX}, 1)`
                    : undefined}
                />
              ))}
            </g>
          )}
        </Fragment>
      ))}

      {/* End barline */}
      {bar.endBarline && (
        <Barline
          style={bar.endBarline}
          x={bar.width}
          height={32}
          yOffset={staveY}
          onCycle={print ? undefined : cycleEndBarline}
        />
      )}

      {/* Unclosed-repeat hint — sits above the chord row so it doesn't overlap. */}
      {(startBarUnclosed || endBarUnclosed) && (
        <g
          className="barline-unclosed-hint"
          pointerEvents="none"
          transform={`translate(${startBarUnclosed ? 0 : bar.width}, ${-Math.round(24 * chordScale)})`}
        >
          <text
            x={4}
            y={0}
            fontSize={10}
            fontStyle="italic"
            fill="hsl(var(--destructive))"
            opacity={0.9}
          >
            ↳ don&apos;t forget to close this repeat
          </text>
        </g>
      )}

      {/* Orphan close-repeat hint — fires when a close-repeat has no opener. */}
      {(startBarOrphanEnd || endBarOrphanEnd) && (
        <g
          className="barline-orphan-end-hint"
          pointerEvents="none"
          transform={`translate(${startBarOrphanEnd ? 0 : bar.width}, ${-Math.round(24 * chordScale)})`}
        >
          <text
            x={4}
            y={0}
            fontSize={10}
            fontStyle="italic"
            fill="hsl(var(--destructive))"
            opacity={0.9}
          >
            ↳ add an ending or new start repeat
          </text>
        </g>
      )}

      {/* Whole rest */}
      {bar.wholeRest && (
        <rect
          className="bar-whole-rest"
          x={bar.width / 2 - 6}
          y={staveY + 8}
          width={12}
          height={4}
          fill="currentColor"
        />
      )}

      {/* Repeat-ending bracket slice for this bar. Per-bar slices are
          computed once per chart in ChartSVG and threaded via
          VoltaSlicesContext, so multi-bar endings render seamlessly
          (middle bars draw only the top line; end bars get the closing
          tick) and multi-line endings "just work" because the slice
          follows the bar wherever line-breaking lands it. Clicking the
          bracket opens the picker for the bar that owns the ending —
          even when the click lands on a mid-slice bar. */}
      {voltaSlice && (
        <VoltaBracket
          slice={voltaSlice}
          width={bar.width}
          y={-Math.round(28 * chordScale)}
          onClick={(e) =>
            openPickerForOwner(
              e,
              voltaSlice.ownerSectionId,
              voltaSlice.ownerMeasureId,
            )
          }
        />
      )}
    </g>
  )
}

export function CompactBarGroup({ bar }: { bar: LayoutBar }) {
  const meta = useChartStore((s) => s.chart.meta)
  const lyricColor = useFontConfigField("lyricColor")
  const volta = useVoltaSlice(bar.measureId)
  const compact = bar.compact!
  const lyric = compact.lyric
  const opening = bar.openingSignature
  const barlineHeight = (compact.bottom - 4) / 1.35
  const barlineY = (compact.bottom - barlineHeight) / 2
  return (
    <g className="bar-group bar-compact" data-measure-id={bar.measureId} data-section-id={bar.sectionId}
      transform={`translate(${bar.x},0)`}>
      {(bar.showClef || ((opening || bar.keyChange) && meta.showKeySignature)) && (
        <g className="key-stub-compact"
          transform={`translate(${opening?.x ?? bar.keyChange?.x ?? -compact.signatureWidth - compact.timeWidth + 3}, ${compact.signatureY}) scale(${COMPACT_SIGNATURE_SCALE})`}>
          <ClefKeySignature clef={meta.clef} keyName={bar.keyName ?? meta.key} x={0} y={0} staffHeight={28}
            previousKey={opening?.previousKey ?? bar.keyChange?.previousKey}
            showClef={meta.showClef && !!bar.showClef} showKeySig={meta.showKeySignature} />
        </g>
      )}
      {bar.timeSignature && (
        <g className="time-stub-compact"
          transform={`translate(${opening?.timeX ?? bar.inlineTimeX ?? -compact.timeWidth / 2}, ${compact.signatureY}) scale(${COMPACT_SIGNATURE_SCALE})`}>
          <TimeSignatureDisplay {...bar.timeSignature} x={0} y={0} height={28} />
        </g>
      )}
      {bar.startBarline && <Barline style={bar.startBarline} x={0} height={barlineHeight} yOffset={barlineY} />}
      {bar.endBarline && <Barline style={bar.endBarline} x={bar.width} height={barlineHeight} yOffset={barlineY} />}
      {bar.beats.flatMap(({ slots }) => slots.map(({ slotId, chord, nashville }) => (
        <Fragment key={slotId}>
          {chord?.compact && <CompactChordSymbol shape={chord.compact} x={chord.x} y={chord.y} />}
          {nashville?.compact && <CompactChordSymbol shape={nashville.compact} x={nashville.x} y={nashville.y} nashville />}
        </Fragment>
      )))}
      <CompactRhythm compact={compact} wholeRest={bar.wholeRest} width={bar.width} />
      {lyric && (
        <text className="lyric-compact" x={lyric.x} y={lyric.y} style={{ font: lyric.font }} fill={lyricColor ?? "currentColor"}>
          {lyric.text}
        </text>
      )}
      {volta && <VoltaBracket slice={volta} width={bar.width} y={-6} />}
    </g>
  )
}

// ── Repeat-ending bracket ──────────────────────────────────────────────

interface VoltaBracketProps {
  slice: VoltaSlice
  width: number
  y: number
  onClick?: (e: React.MouseEvent<SVGElement>) => void
}

function VoltaBracket({ slice, width, y, onClick }: VoltaBracketProps) {
  const TICK_HEIGHT = 8
  const HIT_HEIGHT = 14
  // Left inset when this bracket's start bar abuts the previous
  // ending's end bar — prevents the two brackets from touching.
  const LEFT_GAP = slice.abutsPrevious ? 5 : 0
  // Right inset on secondary endings (2nd+ in the region) — pulls the
  // bracket's right edge back so it's visually separated from whatever
  // follows. Only applied on the absolute-end bar of the slice.
  const RIGHT_GAP = slice.isSecondary && slice.absoluteEnd ? 10 : 0
  const rightEdge = Math.max(LEFT_GAP, width - RIGHT_GAP)
  // Use the chord font so the ending label respects the chart's font
  // configuration (previously hardcoded to PetalumaScript).
  const chordFont = useFontConfigField("chord")
  const showLeftTick = slice.absoluteStart
  // Suppress the right-side tick on open-ended brackets — the "final"
  // ending of a multi-ending structure has no close-repeat at its edge
  // and should visually trail off rather than close.
  const showRightTick = slice.absoluteEnd && !slice.openEnd
  return (
    <g className="ending-bracket" onClick={onClick} cursor={onClick ? "pointer" : undefined}>
      {/* Invisible hit area covering the top line + label band so the
          whole bracket is clickable, not just the 1px stroke. */}
      <rect
        className="ending-bracket-hit"
        x={LEFT_GAP}
        y={y - HIT_HEIGHT / 2}
        width={Math.max(0, rightEdge - LEFT_GAP)}
        height={HIT_HEIGHT}
        fill="transparent"
        pointerEvents="all"
      />
      {/* Top horizontal line — always spans the full bar width so
          multi-bar endings appear continuous. Inset on the left when
          this bracket abuts the previous ending, and on the right when
          this is a secondary ending's end bar. */}
      <line
        className="ending-bracket-top"
        x1={LEFT_GAP}
        y1={y}
        x2={rightEdge}
        y2={y}
        stroke="currentColor"
        strokeWidth={1.2}
        pointerEvents="none"
      />
      {/* Left start tick — only on the first bar of the ending */}
      {showLeftTick && (
        <line
          className="ending-bracket-tick-left"
          x1={LEFT_GAP}
          y1={y}
          x2={LEFT_GAP}
          y2={y + TICK_HEIGHT}
          stroke="currentColor"
          strokeWidth={1.2}
          pointerEvents="none"
        />
      )}
      {/* Right end tick — only on the last bar of the ending, and only
          when the bar isn't closed by a repeatEnd barline (that barline
          already visually closes the bracket). */}
      {showRightTick && (
        <line
          className="ending-bracket-tick-right"
          x1={rightEdge}
          y1={y}
          x2={rightEdge}
          y2={y + TICK_HEIGHT}
          stroke="currentColor"
          strokeWidth={1.2}
          pointerEvents="none"
        />
      )}
      {/* Label — only on the first bar of the ending */}
      {slice.label && (
        <text
          className="ending-bracket-label"
          x={LEFT_GAP + 5}
          y={y + 11}
          fontSize={11}
          fontFamily={`${chordFont}, serif`}
          fontWeight={700}
          fill="currentColor"
          pointerEvents="none"
        >
          {slice.label}
        </text>
      )}
    </g>
  )
}
