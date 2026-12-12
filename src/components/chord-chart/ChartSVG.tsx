import { lazy, Suspense, useMemo, type ReactNode } from "react"
import type { LayoutResult, LayoutElement, LayoutLine } from "@/lib/layout/types"
import { BarGroup, CompactBarGroup } from "./BarGroup"
import { SectionHeader } from "./SectionHeader"
import { SlashTies } from "./SlashTie"
import { OptionalChordRow } from "./OptionalChordRow"
import { useChartStore } from "@/lib/store"
import { RELATIVE_SIZE_SCALE, type FontConfig } from "@/lib/fonts"
import { FontConfigOverrideProvider } from "@/lib/fontConfigContext"
import {
  computeVoltaSlices,
  computeRegionMap,
  VoltaSlicesContext,
  RegionMapContext,
} from "@/lib/voltaState"

const InlineGuitarFrames = lazy(() => import("./InlineGuitarFrames"))

interface ChartSVGProps {
  layout: LayoutResult
  containerWidth: number
  keyboardTarget?: boolean
  print?: boolean
  /** Per-instance overrides merged with the store fontConfig. Used for preview/export. */
  fontConfigOverride?: Partial<FontConfig>
}

function renderElement(el: LayoutElement, lineY: number, print: boolean, compact: boolean) {
  switch (el.type) {
    case "bar":
      return compact ? <CompactBarGroup key={el.measureId} bar={el} /> : <BarGroup key={el.measureId} bar={el} lineY={lineY} print={print} />
    case "section-header":
      return <SectionHeader key={`header-${el.sectionId}`} header={el} print={print} compact={compact} />
    case "barline":
      return null
  }
}

export function chartHeaderMetrics(meta: { title?: string; subtitle?: string }, fc: FontConfig) {
  const globalMul = RELATIVE_SIZE_SCALE[fc.globalScale] ?? 1
  const bodyScale = (RELATIVE_SIZE_SCALE[fc.bodySize] ?? 1) * globalMul
  const titleFontSize = Math.round(24 * (RELATIVE_SIZE_SCALE[fc.headingSize] ?? 1) * globalMul)
  const subtitleFontSize = Math.round(14 * (RELATIVE_SIZE_SCALE[fc.subtitleSize] ?? 1) * globalMul)
  const infoFontSize = Math.round(13 * bodyScale)
  const headerH = meta.title
    ? 40 + titleFontSize + (meta.subtitle ? subtitleFontSize + 4 : 0) + infoFontSize
    : 0
  return { headerH, titleFontSize, subtitleFontSize, infoFontSize, bodyScale }
}

export function ChartSVG({ layout, containerWidth, keyboardTarget, fontConfigOverride, print = false }: ChartSVGProps) {
  const compact = !print && !!layout.compact
  const chart = useChartStore((s) => s.chart)
  const meta = chart.meta
  const storeFc = useChartStore((s) => s.ui.fontConfig)
  const fc: FontConfig = fontConfigOverride
    ? { ...storeFc, ...fontConfigOverride }
    : storeFc
  const showSlashes = useChartStore((s) => s.ui.showSlashes)
  const readOnly = useChartStore((s) => s.ui.readOnly)
  const setSelection = useChartStore((s) => s.setSelection)
  const setFocusField = useChartStore((s) => s.setFocusField)

  // Precompute ending slices and the measure→region lookup once per
  // chart change — cheaper than each BarGroup walking the chart on every
  // render (the per-render walk used to be O(bars²)).
  const voltaSlices = useMemo(() => computeVoltaSlices(chart), [chart])
  const regionMap = useMemo(() => computeRegionMap(chart), [chart])

  const { headerH, titleFontSize, subtitleFontSize, infoFontSize, bodyScale } = chartHeaderMetrics(meta, fc)

  const TEMPO_GLYPHS: Record<string, string> = {
    whole: "\uD834\uDD5D",
    half: "\uD834\uDD5E",
    quarter: "\u2669",
    eighth: "\u266A",
    sixteenth: "\uD834\uDD61",
  }

  // Build tempo string
  const tempoString = meta.showTempo !== false
    ? `${TEMPO_GLYPHS[meta.tempoDivisor ?? "quarter"] ?? "\u2669"} = ${meta.tempo}`
    : ""

  // Chart-level copyright + footer-text rendered 20px below the last line of music.
  const COPYRIGHT_OFFSET = 20
  const copyrightFontSize = Math.max(10, Math.round(11 * bodyScale))
  const footerLineGap = 3
  const hasCopyright = !!meta.copyright?.trim()
  const hasFooterText = !!meta.footerText?.trim()
  const footerLineCount = (hasCopyright ? 1 : 0) + (hasFooterText ? 1 : 0)
  const copyrightBlockH =
    footerLineCount > 0
      ? COPYRIGHT_OFFSET +
        footerLineCount * copyrightFontSize +
        (footerLineCount - 1) * footerLineGap +
        8
      : 0
  const totalH = layout.totalHeight + headerH + copyrightBlockH
  const scale = print ? 1 : layout.scale ?? 1
  const drawingWidth = compact ? containerWidth : layout.contentWidth ?? containerWidth
  const hasFrames = layout.lines.some((line) => line.frameBand)

  function renderLines(renderBand?: (line: LayoutLine) => ReactNode) {
    return layout.lines.map((line, i) => {
      const system = line.transform
      const frameHeight = line.frameBand?.height ?? 0
      const optionalHeight = line.optionalRow?.height ?? 0
      const primaryOffset = frameHeight + optionalHeight
      const primaryY = line.y + primaryOffset * (system?.scale ?? 1)
      const notation = <>
        {line.elements.map((el) => renderElement(el, primaryY, print, compact))}
        {(compact || showSlashes) && line.ties && <SlashTies ties={line.ties} compactY={line.compactRhythmY} />}
      </>
      const score = line.optionalRow ? <>
        <g transform={`translate(0, ${optionalHeight})`}>{notation}</g>
        <OptionalChordRow row={line.optionalRow} interactive={!print && !compact && !readOnly} />
      </> : notation
      const contents = <>
        {frameHeight ? <g transform={`translate(0, ${frameHeight})`}>{score}</g> : score}
        {renderBand?.(line)}
      </>
      const systemTransform = system && `translate(${system.originX * (1 - system.scale)}, 0) scale(${system.scale})`
      return (
        <g key={i}
          className={`chart-line ${compact && line.elements[0]?.type === "bar" ? "system-compact " : ""}${line.sectionId ? `chart-line--section-${line.sectionId.slice(0, 6)}` : ""}`}
          data-line-index={i}
          transform={system && !print
            ? `translate(${system.originX * (1 - system.scale)}, ${line.y}) scale(${system.scale})`
            : `translate(0, ${line.y})`}>
          {system && print ? <g transform={systemTransform}>{contents}</g> : contents}
        </g>
      )
    })
  }

  return (
    <FontConfigOverrideProvider value={fontConfigOverride ?? null}>
    <RegionMapContext.Provider value={regionMap}>
    <VoltaSlicesContext.Provider value={voltaSlices}>
    <svg
      id={keyboardTarget || compact ? "chart-area" : undefined}
      className={compact ? "chart-svg chart--compact" : "chart-svg"}
      role={hasFrames && !print ? "group" : "img"}
      tabIndex={keyboardTarget ? 0 : undefined}
      onPointerDownCapture={keyboardTarget ? (event) => {
        if (!(event.target as Element).closest(".inline-guitar-frame")) event.currentTarget.focus({ preventScroll: true })
      } : undefined}
      aria-label={`Chord chart: ${meta.title || "Untitled"}`}
      data-header-height={headerH}
      data-total-height={totalH}
      data-layout-scale={print ? undefined : scale}
      width={(layout.contentWidth ?? containerWidth) * scale}
      height={totalH * scale}
      viewBox={scale < 1 ? `0 0 ${drawingWidth} ${totalH}` : undefined}
      style={{ display: "block" }}
      onClick={compact ? undefined : (e) => {
        if ((e.target as SVGElement).tagName === "svg") {
          setSelection(null)
        }
      }}
    >
      {/* Chart title header */}
      {meta.title && (
        <g className="chart-header">
          {/* Title — centered */}
          <text
            className="chart-title"
            x={drawingWidth / 2}
            y={titleFontSize + 10}
            textAnchor="middle"
            fontSize={titleFontSize}
            fontWeight={700}
            fontFamily={`${fc.heading}, serif`}
            fill={fc.headingColor ?? "currentColor"}
            style={compact ? undefined : { cursor: "pointer" }}
            onClick={compact ? undefined : (e) => {
              e.stopPropagation()
              setFocusField("title")
            }}
          >
            {meta.title}
          </text>

          {/* Subtitle — centered, below title */}
          {meta.subtitle && (
            <text
              className="chart-subtitle"
              x={drawingWidth / 2}
              y={titleFontSize + subtitleFontSize + 14}
              textAnchor="middle"
              fontSize={subtitleFontSize}
              fontFamily={`${fc.subtitle}, serif`}
              fill={fc.subtitleColor ?? "currentColor"}
              opacity={0.6}
              style={compact ? undefined : { cursor: "pointer" }}
              onClick={compact ? undefined : (e) => {
                e.stopPropagation()
                setFocusField("subtitle")
              }}
            >
              {meta.subtitle}
            </text>
          )}

          {/* Composer / Arranger — right aligned */}
          {(meta.composer || meta.arranger) && (
            <text
              className="chart-composer"
              x={drawingWidth - 40}
              y={titleFontSize + (meta.subtitle ? subtitleFontSize + 4 : 0) + infoFontSize + 14}
              textAnchor="end"
              fontSize={infoFontSize}
              fontFamily={`${fc.body}, sans-serif`}
              fill={fc.bodyColor ?? "currentColor"}
              opacity={0.6}
              style={compact ? undefined : { cursor: "pointer" }}
              onClick={compact ? undefined : (e) => {
                e.stopPropagation()
                setFocusField("composer")
              }}
            >
              {[meta.composer, meta.arranger && `arr. ${meta.arranger}`].filter(Boolean).join(" — ")}
            </text>
          )}

          {/* Tempo + Style — left aligned */}
          {(tempoString || meta.style) && (
            <text
              className="chart-tempo-style"
              x={40}
              y={titleFontSize + (meta.subtitle ? subtitleFontSize + 4 : 0) + infoFontSize + 14}
              textAnchor="start"
              fontSize={infoFontSize}
              fontFamily={`${fc.body}, sans-serif`}
              fill={fc.bodyColor ?? "currentColor"}
              opacity={0.6}
              style={compact ? undefined : { cursor: "pointer" }}
              onClick={compact ? undefined : (e) => {
                e.stopPropagation()
                setFocusField("style")
              }}
            >
              {[tempoString, meta.style].filter(Boolean).join("  ")}
            </text>
          )}
        </g>
      )}

      {/* Chart body — offset by header height */}
      <g className="chart-body" transform={`translate(0, ${headerH})`}>
        {hasFrames ? (
          <Suspense fallback={renderLines()}>
            <InlineGuitarFrames layout={layout} print={print} renderLines={renderLines} />
          </Suspense>
        ) : renderLines()}
      </g>

      {/* Chart-level copyright + footer text — 20px below the bottom of the chord chart */}
      {hasCopyright && (
        <text
          className="chart-copyright"
          x={drawingWidth / 2}
          y={headerH + layout.totalHeight + COPYRIGHT_OFFSET + copyrightFontSize}
          textAnchor="middle"
          fontSize={copyrightFontSize}
          fontFamily={`${fc.body}, sans-serif`}
          fill={fc.bodyColor ?? "currentColor"}
          opacity={0.55}
          style={compact ? undefined : { cursor: "pointer" }}
          onClick={compact ? undefined : (e) => {
            e.stopPropagation()
            setFocusField("copyright")
          }}
        >
          {meta.copyright}
        </text>
      )}
      {hasFooterText && (
        <text
          className="chart-footer-text"
          x={drawingWidth / 2}
          y={
            headerH +
            layout.totalHeight +
            COPYRIGHT_OFFSET +
            (hasCopyright ? copyrightFontSize + footerLineGap + copyrightFontSize : copyrightFontSize)
          }
          textAnchor="middle"
          fontSize={copyrightFontSize}
          fontFamily={`${fc.body}, sans-serif`}
          fill={fc.bodyColor ?? "currentColor"}
          opacity={0.55}
          fontStyle="italic"
          style={compact ? undefined : { cursor: "pointer" }}
          onClick={compact ? undefined : (e) => {
            e.stopPropagation()
            setFocusField("footerText")
          }}
        >
          {meta.footerText}
        </text>
      )}
    </svg>
    </VoltaSlicesContext.Provider>
    </RegionMapContext.Provider>
    </FontConfigOverrideProvider>
  )
}
