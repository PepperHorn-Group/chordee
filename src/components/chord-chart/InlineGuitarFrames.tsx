import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { GuitarChord, resolveUITheme, UIThemeProvider } from "@pepperhorn/chordl-react"
import { resolveGuitarFrames, resolvedSlotFrame } from "@/lib/guitarFrames"
import { auditionGuitarFrame } from "@/lib/plugins/playback/useListenMode"
import { harmonyKey, slotChord } from "@/lib/plugins/playback/harmony"
import type { LayoutGuitarFrame, LayoutLine, LayoutResult } from "@/lib/layout/types"
import { useChartStore } from "@/lib/store"

type ResolvedFrame = NonNullable<ReturnType<typeof resolvedSlotFrame>["frame"]>
type Artwork = SVGSVGElement | "error"

function Diagram({ artwork, width, height }: { artwork: SVGSVGElement; width: number; height: number }) {
  const host = useRef<SVGGElement>(null)
  useLayoutEffect(() => {
    const diagram = artwork.cloneNode(true) as SVGSVGElement
    diagram.setAttribute("width", String(width))
    diagram.setAttribute("height", String(height))
    host.current?.replaceChildren(diagram)
  }, [artwork, width, height])
  return <g ref={host} pointerEvents="none" aria-hidden="true" />
}

export default function InlineGuitarFrames({ layout, print, renderLines }: {
  layout: LayoutResult
  print: boolean
  renderLines: (renderBand: (line: LayoutLine) => ReactNode) => ReactNode
}) {
  const chart = useChartStore((s) => s.chart)
  const defaults = useChartStore((s) => s.ui.guitarFrameOverrides)
  const overrides = useChartStore((s) => s.ui.guitarSlotOverrides)
  const lineStyle = useChartStore((s) => s.ui.guitarFrameStyle)
  const dark = useChartStore((s) => s.ui.theme === "dark") && !print
  const theme = resolveUITheme(dark ? "dark" : "light")
  const staged = useRef<HTMLDivElement>(null)
  const model = useMemo(() => {
    const harmonies = new Map<string, ReturnType<typeof resolveGuitarFrames>>()
    const locations = new Map<string, ReturnType<typeof resolveGuitarFrames>>()
    for (const section of chart.sections) for (const measure of section.measures) {
      for (const beat of measure.beats) for (const slot of beat.slots) {
        const chord = slotChord(slot, chart.meta)
        if (!chord) continue
        const key = harmonyKey(chord)
        const harmony = harmonies.get(key) ?? resolveGuitarFrames(chord, key)
        harmonies.set(key, harmony)
        locations.set(slot.id, harmony)
      }
    }

    const recipes = new Map<string, ResolvedFrame>()
    const slots = new Map<string, {
      harmony: ReturnType<typeof resolveGuitarFrames>
      frame: ResolvedFrame | null
      overridden: boolean
      key: string
    }>()
    for (const { frameBand } of layout.lines) for (const { slotId } of frameBand?.frames ?? []) {
      const harmony = locations.get(slotId)
      if (!harmony) continue
      const { frame, overridden } = resolvedSlotFrame(harmony, slotId, chart.meta.guitarFrames, defaults, overrides)
      const key = frame ? JSON.stringify([harmony.key, frame.indicator]) : ""
      if (frame) recipes.set(key, frame)
      slots.set(slotId, { harmony, frame, overridden, key })
    }
    return { recipes, slots }
  }, [chart, layout, defaults, overrides])
  const request = useMemo(() => ({ model, lineStyle, dark }), [model, lineStyle, dark])
  const [rendered, setRendered] = useState<{ request: typeof request; diagrams: Map<string, Artwork> }>()
  const diagrams = rendered?.request === request ? rendered.diagrams : undefined

  useLayoutEffect(() => {
    const container = staged.current
    if (!container || !request.model.recipes.size) return
    const read = () => {
      const next = new Map<string, Artwork>()
      for (const tile of container.children) {
        const key = tile.getAttribute("data-artwork-key")!
        const diagram = tile.querySelector<SVGSVGElement>('[data-chordl-state="ready"] svg')
        if (diagram) next.set(key, diagram.cloneNode(true) as SVGSVGElement)
        else if (tile.querySelector('[data-chordl-state="error"]')) next.set(key, "error")
      }
      if (next.size !== request.model.recipes.size) return
      observer.disconnect()
      setRendered({ request, diagrams: next })
    }
    const observer = new MutationObserver(read)
    observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-chordl-state"] })
    read()
    return () => observer.disconnect()
  }, [request])

  function renderFrame({ slotId, x, y, width, height }: LayoutGuitarFrame) {
    const item = model.slots.get(slotId)
    const artwork = item?.frame ? diagrams?.get(item.key) : undefined
    const state = item?.frame ? artwork === "error" ? "error" : artwork ? "ready" : "loading" : "ready"
    const label = item?.harmony.label
    const indicator = item?.frame?.indicator
    const interactive = !print && !!item?.frame && artwork !== "error"
    const overridden = !!item?.frame && item.overridden
    const clear = () => useChartStore.getState().setGuitarSlotSelection(slotId, null)
    const cycle = () => {
      if (!item) return
      const { chart, ui, setGuitarSlotSelection } = useChartStore.getState()
      const { frame } = resolvedSlotFrame(item.harmony, slotId, chart.meta.guitarFrames, ui.guitarFrameOverrides, ui.guitarSlotOverrides, true)
      if (!frame) return
      if (frame.count > 1) setGuitarSlotSelection(slotId, frame.position)
      auditionGuitarFrame({ ...item.harmony, slotId }, frame)
    }
    const bass = item?.harmony.bassMarker
    const captionHeight = bass ? height * 0.17 : 0

    return (
      <g key={slotId} className="inline-guitar-frame group" transform={`translate(${x}, ${y})`}
        data-slot-id={slotId} data-frame-label={label} data-frame-position={indicator}
        data-frame-state={state} data-frame-override={overridden || undefined}
        data-line-style={lineStyle}
        color={theme.tokens.text}
        role={interactive ? "button" : undefined} tabIndex={interactive ? 0 : undefined}
        aria-label={interactive ? `${label}, shape ${indicator}${overridden ? ", slot override" : ""}. Next shape. Delete clears override.` : undefined}
        cursor={interactive ? "pointer" : undefined}
        onClick={interactive ? (event) => { event.stopPropagation(); cycle() } : undefined}
        onContextMenu={interactive && overridden ? (event) => { event.preventDefault(); clear() } : undefined}
        onKeyDown={interactive ? (event) => {
          if (!["Enter", " ", "Delete", "Backspace"].includes(event.key)) return
          event.preventDefault()
          event.stopPropagation()
          if (event.key === "Enter" || event.key === " ") cycle()
          else clear()
        } : undefined}
      >
        {interactive && <title>{label} · {indicator}{overridden ? " · Right-click or Delete to clear override" : ""}</title>}
        <rect className="inline-guitar-frame-target group-focus-visible:stroke-current"
          x={0} y={0} width={width} height={height} rx={3}
          stroke="transparent" fill={dark ? theme.tokens.inputBg : "transparent"} pointerEvents={interactive ? "all" : "none"} />
        {artwork && artwork !== "error" && <Diagram artwork={artwork} width={width} height={height - captionHeight} />}
        {bass && <text x={width / 2} y={height - 1} textAnchor="middle" fontSize={captionHeight} fill="currentColor">{bass}</text>}
        {(!item?.frame || state === "error") && <text x={width / 2} y={height / 2}
          textAnchor="middle" fontSize={height * 0.16} fill="currentColor" opacity={0.65}>No shape</text>}
        {overridden && <circle className="inline-guitar-frame-override" cx={width * 0.075} cy={height * 0.12}
          r={height * 0.035} fill="currentColor" />}
      </g>
    )
  }

  return <>
    {renderLines((line) => line.frameBand && (
      <g className="inline-guitar-frame-band">{line.frameBand.frames.map(renderFrame)}</g>
    ))}
    {model.recipes.size > 0 && createPortal(
      <UIThemeProvider value={theme}>
        <div ref={staged} aria-hidden="true" style={{ position: "fixed", left: -10000, top: 0, visibility: "hidden" }}>
          {Array.from(model.recipes, ([key, frame]) => (
            <div key={`${lineStyle}:${dark}:${key}`} data-artwork-key={key}>
              <GuitarChord chord={{ ...frame.diagram, title: "" }} frets={frame.fretWindow}
                size="mini" lineStyle={lineStyle} />
            </div>
          ))}
        </div>
      </UIThemeProvider>, document.body,
    )}
  </>
}
