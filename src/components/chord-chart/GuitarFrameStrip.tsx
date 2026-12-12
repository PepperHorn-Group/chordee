import { useEffect, useMemo, useRef } from "react"
import { GuitarChord, resolveUITheme, UIThemeProvider } from "@pepperhorn/chordl-react"
import { collectGuitarFrames, selectedGuitarFrame, type GuitarFrames } from "@/lib/guitarFrames"
import type { GuitarFrameArtwork } from "@/lib/pdfPages"
import { auditionGuitarFrame } from "@/lib/plugins/playback/useListenMode"
import { useChartStore } from "@/lib/store"
import { guitarFrameMode } from "@/lib/schema"

interface Props {
  className?: string
  print?: boolean
  onArtwork?: (artwork: GuitarFrameArtwork[] | "error") => void
}

function cycleFrame(frames: GuitarFrames) {
  const { chart, ui, setGuitarFrameSelection } = useChartStore.getState()
  if (guitarFrameMode(chart.meta.guitarFrames) === "off") return
  const selection = ui.guitarFrameOverrides[frames.key] ?? chart.meta.guitarFrames?.selections[frames.key]
  const next = selectedGuitarFrame(frames, selection, true)
  if (!next) return
  if (next.count > 1) setGuitarFrameSelection(frames.key, next.position)
  auditionGuitarFrame(frames, next)
}

export default function GuitarFrameStrip({ className = "grid", print = false, onArtwork }: Props) {
  const sections = useChartStore((s) => s.chart.sections)
  const key = useChartStore((s) => s.chart.meta.key)
  const notationDisplay = useChartStore((s) => s.chart.meta.notationDisplay)
  const selections = useChartStore((s) => s.chart.meta.guitarFrames?.selections)
  const overrides = useChartStore((s) => s.ui.guitarFrameOverrides)
  const theme = useChartStore((s) => s.ui.theme)
  const size = useChartStore((s) => s.ui.guitarFrameSize)
  const lineStyle = useChartStore((s) => s.ui.guitarFrameStyle)
  const frames = useMemo(() => collectGuitarFrames({ sections, meta: { key, notationDisplay } }), [sections, key, notationDisplay])
  const darkFrames = !print && theme !== "light"
  const uiTheme = resolveUITheme(darkFrames ? "dark" : "light")
  const tileClass = "guitar-frame-tile grid min-w-0 justify-items-center rounded text-center"
  const tileStyle = {
    minHeight: 108 * size,
    padding: 4 * size,
    fontSize: `${0.75 * size}rem`,
    lineHeight: `${size}rem`,
    color: uiTheme.tokens.textMuted,
    // Dark diagrams use light strokes, and the chart paper stays light by default.
    backgroundColor: darkFrames ? uiTheme.tokens.inputBg : undefined,
  }
  const stripRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const strip = stripRef.current
    if (!strip || !onArtwork) return
    const readArtwork = () => {
      const tiles = Array.from(strip.querySelectorAll<HTMLElement>(".guitar-frame-tile"))
      if (strip.querySelector('.bc-guitar-chord[data-chordl-state="error"]')) {
        onArtwork("error")
        return
      }
      if (tiles.some((tile) => !tile.classList.contains("guitar-frame-noshape") &&
        !tile.querySelector('.bc-guitar-chord[data-chordl-state="ready"] svg'))) return
      onArtwork(tiles.map((tile) => ({
        label: tile.dataset.frameLabel ?? "",
        bassMarker: tile.dataset.frameBass,
        diagram: tile.querySelector<SVGSVGElement>(".bc-guitar-chord svg")?.cloneNode(true) as SVGSVGElement | undefined,
      })))
    }
    readArtwork()
    const observer = new MutationObserver(readArtwork)
    observer.observe(strip, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-chordl-state"] })
    return () => observer.disconnect()
  }, [frames, selections, overrides, lineStyle, onArtwork])

  return (
    <UIThemeProvider value={uiTheme}>
      <div ref={stripRef} aria-label="Guitar frames" role="group"
        className={`guitar-frame-strip w-full min-w-0 gap-1.5 p-1.5 ${className}`}
        style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${90 * size}px), 1fr))` }}>
        {frames.map((item) => {
          const selection = overrides[item.key] ?? selections?.[item.key]
          const frame = selectedGuitarFrame(item, selection)
          if (!frame) return (
            <div key={item.key} data-frame-label={item.label}
              className={`${tileClass} guitar-frame-noshape content-center gap-1 [overflow-wrap:anywhere]`} style={tileStyle}>
              <span>{item.label}</span>
              <span>No shape</span>
            </div>
          )
          const { position, diagram, indicator, fretWindow } = frame
          const content = (
            <>
              <GuitarChord key={`${lineStyle}:${position.baseFret}:${position.frets.join(",")}`}
                chord={diagram} frets={fretWindow} size="mini" scale={size} lineStyle={lineStyle} />
              <span className="guitar-frame-caption flex w-full justify-center tabular-nums" style={{ gap: 4 * size }}>
                {item.bassMarker && <span className="guitar-frame-bass">{item.bassMarker}</span>}
                {!print && <span className="guitar-frame-position">{indicator}</span>}
              </span>
            </>
          )
          const data = { "data-frame-label": item.label, "data-frame-bass": item.bassMarker }
          return print ? (
            <div key={item.key} className={`${tileClass} guitar-frame break-inside-avoid`} style={tileStyle} {...data}>{content}</div>
          ) : (
            <button key={item.key} type="button" className={`${tileClass} guitar-frame cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2`}
              style={tileStyle} {...data} aria-label={`${item.label}, shape ${indicator}. Next shape`}
              onClick={() => cycleFrame(item)}>{content}</button>
          )
        })}
      </div>
    </UIThemeProvider>
  )
}
