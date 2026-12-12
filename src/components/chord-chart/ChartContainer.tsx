import { lazy, Suspense, useState, useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { useCompactLayout } from "./useCompactLayout"
import { useChartLayout } from "@/lib/useChartLayout"
import { useKeyboardNavigation } from "@/lib/useKeyboardNavigation"
import { ChartSVG, chartHeaderMetrics } from "./ChartSVG"
import { ChordInput } from "./ChordInput"
import { DynamicInput } from "./DynamicInput"
import { TimeSigPicker } from "./TimeSigPicker"
import { KeySigPicker } from "./KeySigPicker"
import { EndingPickerHost } from "./EndingPickerHost"
import { getPaperOverlayStyle } from "@/lib/paperTexture"
import { useChartStore } from "@/lib/store"
import { pickBrandTagline } from "@/lib/brandTaglines"
import { AboutDialog } from "@/components/about/AboutDialog"
import { Info, Minus, Plus } from "lucide-react"
import type { LayoutResult } from "@/lib/layout/types"
import { guitarFrameMode } from "@/lib/schema"

const GuitarFrameStrip = lazy(() => import("./GuitarFrameStrip"))

const BAR_ACTION_SIZE = 44
const BAR_ACTION_ROW = BAR_ACTION_SIZE + 8

function reserveBarActionRows(layout: LayoutResult, zoom: number) {
  const offsets = new Map<string, number>()
  const actionRows = new Map<string, number>()
  let offset = 0
  const lines = layout.lines.map((line, index) => {
    const moved = { ...line, y: line.y + offset }
    if (line.sectionId) {
      offsets.set(line.sectionId, offset)
      if (line.sectionId !== layout.lines[index + 1]?.sectionId) {
        actionRows.set(line.sectionId, moved.y + moved.height + 4 / zoom)
        offset += BAR_ACTION_ROW / zoom
      }
    }
    return moved
  })
  const entries = layout.positionMap.entries.map((entry) => ({
    ...entry,
    rect: { ...entry.rect, y: entry.rect.y + (offsets.get(entry.target.sectionId) ?? 0) },
  }))
  return {
    layout: { ...layout, lines, totalHeight: layout.totalHeight + offset, positionMap: { entries } },
    actionRows,
  }
}

function SectionBarActions({ name, top, zoom, count, onAdd, onRemove }: {
  name: string
  top: number
  zoom: number
  count: number
  onAdd: () => void
  onRemove: () => void
}) {
  const addButton = useRef<HTMLButtonElement>(null)
  const addLabel = `Add bar to ${name}`
  const removeLabel = `Remove last bar from ${name}`
  return (
    <div className="section-bar-actions" style={{ top, transform: `scale(${1 / zoom})` }}>
      <button type="button" ref={addButton} aria-label={addLabel} title={addLabel} onClick={onAdd}>
        <Plus aria-hidden="true" size={18} />
      </button>
      {count > 1 && (
        <button
          type="button"
          aria-label={removeLabel}
          title={removeLabel}
          onClick={() => {
            if (count === 2) addButton.current?.focus({ preventScroll: true })
            onRemove()
          }}
        >
          <Minus aria-hidden="true" size={18} />
        </button>
      )}
    </div>
  )
}

function KeyboardNavigation({ layout }: { layout: LayoutResult | null }) {
  useKeyboardNavigation(layout)
  return null
}

function useViewScrollAnchor(
  containerRef: React.RefObject<HTMLDivElement | null>,
  spacerRef: React.RefObject<HTMLDivElement | null>,
  layout: LayoutResult | null, zoom: number, headerH: number,
) {
  const pending = useRef<{ id: string; offset: number } | null>(null)
  const restored = useRef<{ id: string; offset: number; scrollTop: number } | null>(null)
  useLayoutEffect(() => useChartStore.subscribe((state, previous) => {
    const container = containerRef.current
    if (!container || !layout || state.ui.viewMode === previous.ui.viewMode) return
    const prior = restored.current
    if (prior && Math.abs(prior.scrollTop - container.scrollTop) < 1 &&
      layout.lines.some(({ elements }) => elements.some((el) => el.type === "bar" && el.measureId === prior.id))) {
      pending.current = prior
      return
    }
    const stripHeight = container.querySelector<HTMLElement>(".guitar-frame-strip")?.offsetHeight ?? 0
    const top = Math.max(0, container.scrollTop - stripHeight)
    const line = top > 0 && layout.lines.findLast(({ y, elements }) =>
      (headerH + y) * zoom <= top + 0.5 && elements.some((item) => item.type === "bar"))
    const bar = line && line.elements.find((item) => item.type === "bar")
    pending.current = line && bar ? { id: bar.measureId, offset: top - (headerH + line.y) * zoom } : null
  }), [containerRef, layout, zoom, headerH])

  useLayoutEffect(() => {
    const anchor = pending.current
    const container = containerRef.current
    const spacer = spacerRef.current
    if (!layout || !container || !spacer) return
    if (!anchor) {
      if (container.scrollTop === 0) spacer.style.height = "0px"
      return
    }
    const line = layout.lines.find(({ elements }) =>
      elements.some((bar) => bar.type === "bar" && bar.measureId === anchor.id))
    pending.current = null
    if (!line) return
    const stripHeight = container.querySelector<HTMLElement>(".guitar-frame-strip")?.offsetHeight ?? 0
    const top = stripHeight + (headerH + line.y) * zoom + Math.min(anchor.offset, line.height * zoom - 1)
    spacer.style.height = "0px"
    spacer.style.height = `${Math.ceil(Math.max(0, top + container.clientHeight - spacer.offsetTop))}px`
    container.scrollTop = top
    restored.current = { ...anchor, scrollTop: container.scrollTop }
  }, [containerRef, spacerRef, layout, zoom, headerH])
}

export function ChartContainer() {
  const [containerWidth, setContainerWidth] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const spacerRef = useRef<HTMLDivElement>(null)
  const [brandTagline] = useState(() => pickBrandTagline())
  const [aboutOpen, setAboutOpen] = useState(false)
  const compact = useChartStore((s) => s.ui.viewMode === "compact")
  const zoom = useChartStore((s) => s.ui.zoom)
  const fixedCount = useChartStore((s) => s.ui.measuresPerLineMode === "fixed")
  const theme = useChartStore((s) => s.ui.theme)
  const activeInput = useChartStore((s) => s.ui.activeInput)
  const paperTexture = useChartStore((s) => s.ui.paperTexture)
  const bgColor = useChartStore((s) => s.ui.bgColor)
  const selection = useChartStore((s) => s.ui.selection)
  const chart = useChartStore((s) => s.chart)
  const frameMode = guitarFrameMode(chart.meta.guitarFrames)
  const printStrip = frameMode === "strip" || frameMode === "both"
  const screenStrip = printStrip || (compact && frameMode !== "off")
  const readOnly = useChartStore((s) => s.ui.readOnly)
  const fontConfig = useChartStore((s) => s.ui.fontConfig)
  const addMeasure = useChartStore((s) => s.addMeasure)
  const deleteMeasure = useChartStore((s) => s.deleteMeasure)
  const setActiveInput = useChartStore((s) => s.setActiveInput)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0
      setContainerWidth(width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Fixed rows fit at 100% first. User zoom then magnifies or reduces that fit.
  const svgWidth = fixedCount ? containerWidth : containerWidth / (zoom / 100)
  // A transform keeps the unscaled width in the scroll area when zooming out.
  const fitZoomOut = !compact && !fixedCount && zoom < 100
  const scoreLayout = useChartLayout(svgWidth)
  const scale = scoreLayout?.scale ?? 1
  const screenZoom = scale * zoom / 100
  const editorLayout = useMemo(
    () => scoreLayout && !readOnly ? reserveBarActionRows(scoreLayout, screenZoom) : null,
    [scoreLayout, readOnly, screenZoom],
  )
  const fullLayout = editorLayout?.layout ?? scoreLayout
  const compactLayout = useCompactLayout(containerWidth, compact)
  const layout = compact ? compactLayout : fullLayout
  const { headerH } = chartHeaderMetrics(chart.meta, fontConfig)
  useViewScrollAnchor(containerRef, spacerRef, layout, compact ? 1 : screenZoom, headerH)

  // The dock can resize the score after selection (auto-open, disclosures, menu).
  useLayoutEffect(() => {
    const container = containerRef.current
    if (compact || !container || !selection?.slotId) return
    const revealSelection = () => {
      if (!window.matchMedia("(width < 48rem)").matches) return
      const selected = container.querySelector(".slot-group--selected .slot-hit-area")
      if (!selected) return
      const hit = selected.getBoundingClientRect()
      const frame = container.getBoundingClientRect()
      if (hit.top < frame.top) container.scrollTop += hit.top - frame.top
      else if (hit.bottom > frame.bottom) container.scrollTop += hit.bottom - frame.bottom
    }
    revealSelection()
    const observer = new ResizeObserver(revealSelection)
    observer.observe(container)
    return () => observer.disconnect()
  }, [compact, layout, selection?.slotId])

  // Find anchor position for time sig picker
  const pickerAnchor = (() => {
    if (activeInput !== "timesig" || !selection?.slotId || !layout) return null
    const entry = layout.positionMap.entries.find((e) => e.target.slotId === selection.slotId)
    if (!entry) return null
    return { x: entry.rect.x * scale, y: entry.rect.y * scale - 40 }
  })()

  return (
    <div
      className={`chart-container-wrap chart-container-wrap--${theme} relative flex min-w-0 flex-1 flex-col text-slate-900`}
      style={{ backgroundColor: bgColor || "#ffffff", minHeight: 0 }}
    >
      <div
        ref={containerRef}
        className="chart-container relative flex-1 overflow-auto"
        data-zoom={compact ? 100 : zoom}
        style={{ minHeight: 0, overflowAnchor: compact ? "none" : undefined }}
      >
        {(screenStrip || printStrip) && (
          <Suspense fallback={null}>
            {screenStrip && <GuitarFrameStrip className="grid print:hidden" />}
            {printStrip && <GuitarFrameStrip className="hidden print:grid" print />}
          </Suspense>
        )}
        <div
          className={`chart-zoom-wrapper relative origin-top-left ${compact ? "hidden print:block" : ""}`}
          style={fitZoomOut ? { width: svgWidth, zoom: zoom / 100 }
            : { width: svgWidth, transform: `scale(${zoom / 100})` }}
        >
          {fullLayout && svgWidth > 0 && (
            <>
              <ChartSVG layout={fullLayout} containerWidth={svgWidth} keyboardTarget={!compact} />
              {!compact && <KeyboardNavigation layout={fullLayout} />}
              {!compact && editorLayout && chart.sections.map((section, index) => {
                const y = editorLayout.actionRows.get(section.id)
                const lastBar = section.measures.at(-1)
                if (y === undefined || !lastBar) return null
                const name = section.name.trim() || section.rehearsalMark || String(index + 1)
                return (
                  <SectionBarActions
                    key={section.id}
                    name={`section ${name}`}
                    top={(headerH + y) * scale}
                    zoom={zoom / 100}
                    count={section.measures.length}
                    onAdd={() => addMeasure(section.id)}
                    onRemove={() => deleteMeasure(section.id, lastBar.id)}
                  />
                )
              })}
              {!compact && <ChordInput layout={fullLayout} />}
              {!compact && <DynamicInput layout={fullLayout} />}
              {!compact && activeInput === "timesig" && selection?.sectionId && pickerAnchor && (
                <TimeSigPicker
                  sectionId={selection.sectionId}
                  onClose={() => setActiveInput("none")}
                  anchorX={pickerAnchor.x}
                  anchorY={pickerAnchor.y}
                />
              )}
              {!compact && activeInput === "keysig" && pickerAnchor && (
                <KeySigPicker
                  onClose={() => setActiveInput("none")}
                  anchorX={pickerAnchor.x}
                  anchorY={pickerAnchor.y}
                />
              )}
            </>
          )}
        </div>
        {compactLayout && (
          <div className="chart-screen-compact print:hidden">
            <ChartSVG layout={compactLayout} containerWidth={containerWidth} />
          </div>
        )}
        <div ref={spacerRef} className="chart-scroll-spacer print:hidden" aria-hidden="true" />
        {getPaperOverlayStyle(paperTexture) && (
          <div
            className="paper-overlay"
            style={{
              ...getPaperOverlayStyle(paperTexture)!,
              position: "sticky",
              bottom: 0,
              left: 0,
              width: "100%",
              height: "100vh",
              marginTop: "-100vh",
            }}
          />
        )}
      </div>

      {/* About / credits button — desktop only, absolutely pinned to the
          bottom-left of the chart container (outside the scroll area so it
          always sits at the visible bottom regardless of content length). */}
      <button
        type="button"
        className="chart-about-btn pointer-events-auto absolute bottom-[30px] left-4 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background/80 text-muted-foreground shadow-sm backdrop-blur-sm hover:bg-background hover:text-foreground max-md:hidden"
        onClick={() => setAboutOpen(true)}
        aria-label="About chordee"
        title="About chordee"
      >
        <Info className="h-4 w-4" />
      </button>

      {/* Floating brand footer — desktop only, absolutely pinned at the bottom
          of the chart container (outside the scroll area). */}
      <div
        className="chart-brand-footer pointer-events-none absolute bottom-[30px] left-0 right-0 z-20 flex items-center justify-center gap-2 max-md:hidden"
        aria-hidden="true"
      >
        <img
          src="/CHORDEE.png"
          alt="chordee"
          className="chart-brand-logo block select-none"
          style={{
            height: "18px",
            width: "auto",
            filter: "drop-shadow(0 0 6px rgba(255,255,255,0.7)) drop-shadow(0 0 2px rgba(255,255,255,0.5))",
          }}
          draggable={false}
        />
        <span
          className="chart-brand-tag inline-flex items-center text-foreground leading-none"
          style={{
            fontFamily: "PetalumaScript, serif",
            fontSize: "14px",
            opacity: 0.6,
            textShadow: "0 0 6px rgba(255,255,255,0.7), 0 0 2px rgba(255,255,255,0.5)",
          }}
        >
          {brandTagline}
        </span>
      </div>

      <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
      {!compact && <EndingPickerHost />}
    </div>
  )
}
