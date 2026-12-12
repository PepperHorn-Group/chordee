import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ChartSVG } from "@/components/chord-chart/ChartSVG"
import { useChartLayout } from "@/lib/useChartLayout"
import { useChartStore } from "@/lib/store"
import { guitarFrameMode } from "@/lib/schema"
import {
  exportChartToPdf,
  paperDimsPt,
  loadPdfLayoutFonts,
  type PaperSize,
  type Orientation,
} from "@/lib/pdfExport"
import { buildPdfPages, PRINT_BRAND_CENTER, type GuitarFrameArtwork, type PdfPages } from "@/lib/pdfPages"
import { downloadFile } from "@/lib/io"
import { useAuthContext } from "@/lib/auth/AuthContext"
import { saveChart } from "@/lib/cloudSave"
import {
  createOwnedShortcode,
  shareUrl,
  type Visibility,
} from "@/lib/cloudShare"
import { Lock, Eye, Globe } from "lucide-react"

export const pdfModuleUrl = import.meta.url
const GuitarFrameStrip = lazy(() => import("@/components/chord-chart/GuitarFrameStrip"))

interface PdfExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus: (event: Event) => void
}

type BplOption = "auto" | number

const BPL_CHOICES: BplOption[] = ["auto", 1, 2, 3, 4, 5, 6]

function PreviewPage({ artwork, page, total, scale, paper }: {
  artwork: SVGSVGElement
  page: number
  total: number
  scale: number
  paper: PdfPages
}) {
  const host = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = artwork.cloneNode(true) as SVGSVGElement
    node.setAttribute("width", "100%")
    node.setAttribute("height", "100%")
    host.current?.replaceChildren(node)
  }, [artwork])

  const { width, height, margin } = paper
  return (
    <div
      className="preview-page relative mx-auto shrink-0 bg-white text-black shadow-md"
      style={{ width: width * scale, height: height * scale }}
    >
      <div ref={host} className="absolute inset-0" />
      <div
        className="preview-footer-chordee absolute inset-x-0 flex items-center justify-center gap-1 text-neutral-600"
        style={{ bottom: (margin + PRINT_BRAND_CENTER - 5) * scale, fontSize: 9 * scale }}
      >
        <img src="/CHORDEE.png" alt="" style={{ height: 10 * scale }} draggable={false} />
        <span>· Created at chordee.app</span>
      </div>
      <div
        className="preview-margin-outline pointer-events-none absolute border border-dashed border-neutral-300"
        style={{
          left: margin * scale, top: margin * scale,
          width: (width - 2 * margin) * scale, height: (height - 2 * margin) * scale,
        }}
      />
      <div className="preview-page-badge pointer-events-none absolute top-0 left-0 rounded bg-white/85 px-1 text-[9px] text-neutral-600">
        Page {page} of {total}
      </div>
    </div>
  )
}

export function PdfExportDialog({ open, onOpenChange, onCloseAutoFocus }: PdfExportDialogProps) {
  const auth = useAuthContext()
  const chart = useChartStore((s) => s.chart)
  const meta = useChartStore((s) => s.chart.meta)
  const guitarFrameOverrides = useChartStore((s) => s.ui.guitarFrameOverrides)
  const guitarSlotOverrides = useChartStore((s) => s.ui.guitarSlotOverrides)
  const guitarFrameSize = useChartStore((s) => s.ui.guitarFrameSize)
  const guitarFrameStyle = useChartStore((s) => s.ui.guitarFrameStyle)
  const storeBpl = useChartStore((s) => s.chart.meta.measuresPerLine)
  const storeBplMode = useChartStore((s) => s.ui.measuresPerLineMode)
  const storeJustification = useChartStore((s) => s.ui.justificationStrategy)

  const [paperSize, setPaperSize] = useState<PaperSize>("a4")
  const [orientation, setOrientation] = useState<Orientation>("portrait")
  const [marginIn, setMarginIn] = useState("0.5")
  const [allowScaling, setAllowScaling] = useState(false)
  const [bpl, setBpl] = useState<BplOption>(() =>
    storeBplMode === "auto" ? "auto" : storeBpl,
  )
  const [justification, setJustification] = useState<"proportional" | "equal">(
    storeJustification,
  )
  const [copyright, setCopyright] = useState<string>("")
  const [zoom100, setZoom100] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Sharing controls (logged-in only). "none" = QR points to chordee.app
  // home; otherwise we create/reuse a shortcode and the QR opens the chart.
  const [shareMode, setShareMode] = useState<"none" | Exclude<Visibility, "private">>("none")

  // Reset form when re-opened
  useEffect(() => {
    if (open) {
      setBpl(storeBplMode === "auto" ? "auto" : storeBpl)
      setJustification(storeJustification)
      setAllowScaling(false)
      setError(null)
    }
    // Only react to open flipping
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const { width: paperWPt, height: paperHPt } = paperDimsPt(paperSize, orientation)
  const marginPt = Number(marginIn) * 72
  const validMargin = marginIn !== "" && marginPt >= 0 && marginPt <= 144
  const contentWidthPt = validMargin ? paperWPt - 2 * marginPt : 0
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => {
    if (!open || fontsReady) return
    let active = true
    void loadPdfLayoutFonts().then(() => { if (active) setFontsReady(true) })
    return () => { active = false }
  }, [open, fontsReady])

  const print = useMemo(() => ({ allowScaling, fontsReady }), [allowScaling, fontsReady])
  const layout = useChartLayout(contentWidthPt, { measuresPerLine: bpl, justification, print })
  const [sourceHost, setSourceHost] = useState<HTMLDivElement | null>(null)
  const [frameArtwork, setFrameArtwork] = useState<{
    chart: typeof chart
    overrides: typeof guitarFrameOverrides
    size: number
    style: typeof guitarFrameStyle
    artwork: GuitarFrameArtwork[] | "error"
  }>()
  const receiveFrameArtwork = useCallback((artwork: GuitarFrameArtwork[] | "error") => {
    setFrameArtwork({ chart, overrides: guitarFrameOverrides, size: guitarFrameSize, style: guitarFrameStyle, artwork })
  }, [chart, guitarFrameOverrides, guitarFrameSize, guitarFrameStyle])
  const frameMode = guitarFrameMode(meta.guitarFrames)
  const showFrameStrip = frameMode === "strip" || frameMode === "both"
  const frames = showFrameStrip && frameArtwork?.chart === chart && frameArtwork.overrides === guitarFrameOverrides &&
    frameArtwork.size === guitarFrameSize && frameArtwork.style === guitarFrameStyle
    ? frameArtwork.artwork : undefined
  const inlineFrameCount = layout?.lines.reduce((sum, line) => sum + (line.frameBand?.frames.length ?? 0), 0) ?? 0
  const inlineArtwork = useMemo(() => inlineFrameCount ? { guitarFrameStyle, guitarFrameOverrides, guitarSlotOverrides } : null,
    [inlineFrameCount, guitarFrameStyle, guitarFrameOverrides, guitarSlotOverrides])
  const [pageState, setPageState] = useState<{
    layout: typeof layout
    copyright: string
    frames: typeof frames
    inlineArtwork: typeof inlineArtwork
    result: PdfPages | string
  } | null>(null)

  useLayoutEffect(() => {
    const source = sourceHost?.querySelector<SVGSVGElement>("svg.chart-svg")
    if (!source || !layout || (showFrameStrip && !frames)) return
    let active = true
    let observer: MutationObserver | undefined
    const compose = () => {
      if (!active) return
      const inline = source.querySelectorAll(".inline-guitar-frame")
      if (inline.length !== inlineFrameCount || source.querySelector('.inline-guitar-frame[data-frame-state="loading"]')) return
      observer?.disconnect()
      setPageState({
        layout,
        copyright,
        frames,
        inlineArtwork,
        result: frames === "error" || source.querySelector('.inline-guitar-frame[data-frame-state="error"]')
          ? "The guitar frames could not be drawn." : buildPdfPages({
          source,
          layout,
          guitarFrames: frames,
          guitarFrameSize,
          paper: { width: paperWPt, height: paperHPt, margin: marginPt },
          title: meta.title || "Chord Chart",
          copyright: copyright.trim(),
          allowScaling: allowScaling && bpl !== "auto",
        }),
      })
    }
    void document.fonts.ready.then(() => {
      if (!active) return
      if (inlineFrameCount) {
        observer = new MutationObserver(compose)
        observer.observe(source, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-frame-state"] })
      }
      compose()
    })
    return () => { active = false; observer?.disconnect() }
  }, [sourceHost, layout, paperWPt, paperHPt, marginPt, meta.title, copyright, allowScaling, bpl, showFrameStrip, frames, guitarFrameSize, inlineFrameCount, inlineArtwork])

  const result = pageState?.layout === layout && pageState.copyright === copyright && pageState.frames === frames &&
    pageState.inlineArtwork === inlineArtwork && (!showFrameStrip || frames) ? pageState.result : undefined
  const pages = typeof result === "object" ? result : undefined
  const fitError = !validMargin ? "Enter a margin between 0 and 2 inches."
    : typeof result === "string" ? result : undefined
  const underfilled = bpl !== "auto" && layout?.lines.some((line, i) => {
    const bars = line.elements.filter((el) => el.type === "bar").length
    return bars > 0 && bars < bpl && layout.lines[i + 1]?.sectionId === line.sectionId
  })

  const handleExport = async () => {
    if (!pages) return
    setError(null)
    setExporting(true)
    try {
      // If the user opted into sharing for this PDF, ensure the chart is
      // saved and a shortcode exists; the QR will encode that link.
      let qrUrl: string | undefined
      let qrCaption: string | undefined
      if (shareMode !== "none" && auth.isLoggedIn && auth.user && auth.token) {
        await saveChart(chart, auth.user.id, auth.token)
        const code = await createOwnedShortcode({
          chart,
          ownerId: auth.user.id,
          token: auth.token,
          visibility: shareMode,
        })
        qrUrl = shareUrl(code)
        qrCaption = "Scan to view chart"
      }
      const { bytes } = await exportChartToPdf({
        pages,
        opts: {
          title: meta.title || "Chord Chart",
          composer: meta.composer || undefined,
          qrUrl,
          qrCaption,
        },
      })
      const filename = `${(meta.title || "chart").replace(/[^\w\s-]/g, "_")}.pdf`
      downloadFile(bytes, filename, "application/pdf")
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setExporting(false)
    }
  }

  // Preview pane sizing — measure available space.
  const [previewScroll, setPreviewScroll] = useState<HTMLDivElement | null>(null)
  const [previewBox, setPreviewBox] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = previewScroll
    if (!el) return
    const update = () => {
      const r = el.getBoundingClientRect()
      setPreviewBox({ w: r.width, h: r.height })
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [previewScroll])

  // Fit scale: always fit a single page to width, and also to height when
  // we only have 1 page. For multi-page we fit to width and let the stack
  // scroll vertically inside preview-scroll.
  const PADDING = 26
  const availW = Math.max(1, previewBox.w - PADDING)
  const availH = Math.max(1, previewBox.h - PADDING)
  const fitScale =
    previewBox.w >= 480 && (pages?.artwork.length ?? 0) <= 1
      ? Math.min(availW / paperWPt, availH / paperHPt)
      : availW / paperWPt
  const previewScale = zoom100 ? 1 : fitScale

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="pdf-export-dialog flex max-w-6xl flex-col"
        style={{ height: "92vh", maxHeight: "92vh" }}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>Export PDF</DialogTitle>
          <DialogDescription>
            Confirm the layout for your PDF. Bars per line and justification can differ from
            what you see in the editor.
          </DialogDescription>
        </DialogHeader>

        <div className="pdf-export-body grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-4 overflow-hidden md:grid-cols-[300px_1fr] md:grid-rows-1">
          {/* ── Form ──────────────────────────────── */}
          <div className="pdf-export-form space-y-4 overflow-y-auto pr-2">
            <div className="field-group space-y-1.5">
              <Label htmlFor="pdf-paper-size" className="text-xs">Paper size</Label>
              <Select value={paperSize} onValueChange={(v) => setPaperSize(v as PaperSize)}>
                <SelectTrigger id="pdf-paper-size" className="h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="a4">A4 (210 × 297 mm)</SelectItem>
                  <SelectItem value="letter">Letter (8.5 × 11 in)</SelectItem>
                  <SelectItem value="legal">Legal (8.5 × 14 in)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="field-group space-y-1.5">
              <Label className="text-xs">Orientation</Label>
              <div className="flex gap-1">
                {(["portrait", "landscape"] as const).map((o) => (
                  <button
                    key={o}
                    className={`orient-btn flex-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                      orientation === o
                        ? "bg-brand text-brand-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                    onClick={() => setOrientation(o)}
                  >
                    {o.charAt(0).toUpperCase() + o.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group space-y-1.5">
              <Label htmlFor="pdf-margin" className="text-xs">Margin (inches)</Label>
              <Input
                id="pdf-margin"
                type="number"
                min={0}
                max={2}
                step="any"
                className="h-8"
                value={marginIn}
                onChange={(e) => setMarginIn(e.target.value)}
                aria-invalid={!validMargin}
              />
            </div>

            <div className="field-group space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs">Bars per line</Label>
                <Label className="flex min-h-8 items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    className="size-4 accent-current"
                    checked={bpl !== "auto" && allowScaling}
                    disabled={bpl === "auto"}
                    onChange={(event) => setAllowScaling(event.target.checked)}
                  />
                  Allow scaling
                </Label>
              </div>
              <div className="flex flex-wrap gap-1">
                {BPL_CHOICES.map((v) => {
                  const isActive = bpl === v
                  return (
                    <button
                      key={String(v)}
                      className={`bpl-btn rounded px-2 py-1 text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-brand text-brand-foreground"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                      aria-pressed={isActive}
                      onClick={() => setBpl(v)}
                    >
                      {v === "auto" ? "Auto" : v}
                    </button>
                  )
                })}
              </div>
              {underfilled && !fitError && (
                <p role="status" className="text-xs text-muted-foreground">
                  Some lines fit fewer than {bpl} bars at full size.
                </p>
              )}
              {pages?.scaled && (
                <p role="status" className="text-xs text-muted-foreground">Dense lines are scaled in the PDF.</p>
              )}
            </div>

            <div className="field-group space-y-1.5">
              <Label className="text-xs">Justification</Label>
              <div className="flex gap-1">
                {(["proportional", "equal"] as const).map((j) => (
                  <button
                    key={j}
                    className={`just-btn flex-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                      justification === j
                        ? "bg-brand text-brand-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                    onClick={() => setJustification(j)}
                  >
                    {j === "proportional" ? "Proportional" : "Equal"}
                  </button>
                ))}
              </div>
            </div>

            {auth.isLoggedIn && (
              <div className="field-group space-y-1.5">
                <Label className="text-xs">QR target</Label>
                <div className="flex flex-col gap-1">
                  {([
                    { v: "none", label: "chordee.app (default)", Icon: Lock },
                    { v: "link_view", label: "Share — link can view", Icon: Eye },
                    { v: "public", label: "Share — public", Icon: Globe },
                  ] as const).map(({ v, label, Icon }) => {
                    const isActive = shareMode === v
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setShareMode(v)}
                        className={`pdf-share-mode flex items-center gap-2 rounded px-2 py-1 text-xs font-medium transition-colors ${
                          isActive
                            ? "bg-brand text-brand-foreground"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        {label}
                      </button>
                    )
                  })}
                </div>
                <p className="text-[10px] text-muted-foreground">
                  When set to a share, scanning the printed QR opens this chart.
                </p>
              </div>
            )}

            <div className="field-group space-y-1.5">
              <Label htmlFor="pdf-copyright" className="text-xs">Copyright (optional)</Label>
              <Input
                id="pdf-copyright"
                type="text"
                className="h-8 text-xs"
                placeholder="© 2026 Your Name"
                value={copyright}
                onChange={(e) => setCopyright(e.target.value)}
              />
              <p className="text-[10px] text-muted-foreground">
                Shown in the footer above "Created at chordee.app"
              </p>
            </div>

            {(error || fitError) && (
              <p role="alert" className="text-xs text-destructive">{error || fitError}</p>
            )}
          </div>

          {/* ── Preview ───────────────────────────── */}
          <div className="pdf-export-preview flex min-h-0 min-w-0 flex-col">
            <div className="preview-toolbar flex shrink-0 items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">
                {Math.round(paperWPt)} × {Math.round(paperHPt)} pt · Preview{" "}
                {Math.round(previewScale * 100)}%
              </span>
              <button
                className="zoom-toggle rounded px-2 py-0.5 text-[11px] font-medium bg-muted hover:bg-muted/80"
                onClick={() => setZoom100((z) => !z)}
              >
                {zoom100 ? "Fit" : "100%"}
              </button>
            </div>
            <div
              ref={setPreviewScroll}
              className="preview-scroll relative min-h-0 flex-1 overflow-auto rounded-md border bg-neutral-100 dark:bg-neutral-900"
            >
              <div
                ref={setSourceHost}
                className="preview-svg-host-hidden pointer-events-none absolute left-[-99999px] top-[-99999px] text-black"
                aria-hidden="true"
              >
                {layout && <ChartSVG layout={layout} containerWidth={contentWidthPt} print />}
                {showFrameStrip && (
                  <Suspense fallback={null}><GuitarFrameStrip print onArtwork={receiveFrameArtwork} /></Suspense>
                )}
              </div>
              <div className="preview-pages-stack flex min-w-full w-max flex-col gap-4 p-3">
                {pages ? pages.artwork.map((artwork, index) => (
                  <PreviewPage key={index} artwork={artwork} page={index + 1}
                    total={pages.artwork.length} scale={previewScale} paper={pages} />
                )) : !fitError && (
                  <div className="text-xs text-muted-foreground">Computing layout…</div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="pdf-export-actions flex shrink-0 items-center justify-end gap-2 pt-2 border-t">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={exporting}>
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={exporting || !pages}>
            {exporting ? "Generating…" : "Download PDF"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
