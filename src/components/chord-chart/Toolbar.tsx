import { guitarFrameMode, type GuitarFrameMode } from "@/lib/schema"
import { useState, useRef, useCallback, useEffect, type MouseEventHandler, type Ref } from "react"
import {
  Undo2,
  Redo2,
  Plus,
  Download,
  Upload,
  Music,
  Type,
  MessageSquare,
  Info,
  ZoomIn,
  ZoomOut,
  Sun,
  Moon,
  Hash,
  FileText,
  PenLine,
  Drum,
  Menu,
  X,
  Image,
  Palette,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  ChevronDown,
  FilePlus,
  Save,
  Cloud,
  Library as LibraryIcon,
  Share2,
  GitFork,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  COMPACT_SIZE_MAX, COMPACT_SIZE_MIN, GUITAR_FRAME_SIZE_MAX, GUITAR_FRAME_SIZE_MIN, useChartStore,
} from "@/lib/store"
import { downloadFile, uploadFile } from "@/lib/io"
import { exportToMarkdown } from "@/lib/io"
import { formatNashville } from "@/lib/nashville"
import { formatChord } from "@/lib/utils"
import { usePlaybackStore } from "@/lib/plugins/playback/playback-store"
import { PdfIcon } from "@/components/icons/PdfIcon"
import { NewScoreDialog } from "./NewScoreDialog"
import { Library } from "@/components/library/Library"
import { ShareDialog } from "@/components/share/ShareDialog"
import { StyleProfileDialog } from "@/components/style/StyleProfileDialog"
import { AccountButton } from "@/components/auth/AccountButton"
import { AuthModal } from "@/components/auth/AuthModal"
import { useAuthContext } from "@/lib/auth/AuthContext"
import { saveChart } from "@/lib/cloudSave"
import { forkChart } from "@/lib/cloudShare"

const PDF_MODULE_KEY = "chordee-pdf-module"

async function hasCachedPdfModule() {
  try {
    const [editor, pdf] = JSON.parse(localStorage.getItem(PDF_MODULE_KEY) ?? "[]")
    if (editor !== import.meta.url || typeof pdf !== "string") return false
    return !!await globalThis.caches?.match(pdf, { cacheName: "chordee-pdf" })
  } catch {
    return false
  }
}

function rememberPdfModule(pdf: string) {
  try {
    localStorage.setItem(PDF_MODULE_KEY, JSON.stringify([import.meta.url, pdf]))
  } catch {
    // Export still works without local storage.
  }
}

type NotationDisplay = "chords" | "both" | "nashville"

function cycleNotationDisplay(d: NotationDisplay): NotationDisplay {
  return d === "chords" ? "both" : d === "both" ? "nashville" : "chords"
}

function notationDisplayLabel(d: NotationDisplay): string {
  return d === "chords" ? "Chords" : d === "both" ? "Chords + Nashville" : "Nashville"
}

function ToolbarButton({
  icon: Icon,
  label,
  shortcut,
  onClick,
  disabled,
  active,
  className: extraClass,
  buttonRef,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  shortcut?: string
  onClick: MouseEventHandler<HTMLButtonElement>
  disabled?: boolean
  active?: boolean
  className?: string
  buttonRef?: Ref<HTMLButtonElement>
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={buttonRef}
          variant={active ? "secondary" : "ghost"}
          size="icon"
          className={`toolbar-btn h-11 w-11 md:h-8 md:w-8 text-foreground md:text-white hover:bg-muted md:hover:bg-white/20 ${active ? "bg-muted md:bg-white/25" : ""} ${extraClass ?? ""}`}
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          aria-pressed={active}
        >
          <Icon className="h-5 w-5 md:h-4 md:w-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="toolbar-tooltip">
        <p className="toolbar-tooltip-label">{label}</p>
        {shortcut && (
          <p className="toolbar-tooltip-shortcut mt-0.5 text-xs text-muted-foreground">
            {shortcut}
          </p>
        )}
      </TooltipContent>
    </Tooltip>
  )
}

function MobilePlaybackGroup() {
  const { listenMode, toggleListenMode, instrument, setInstrument, useBass, setUseBass } = usePlaybackStore()
  return (
    <div className="mobile-playback-group flex items-center gap-1 w-full pt-1 border-t mt-1">
      <ToolbarButton
        icon={listenMode ? Volume2 : VolumeX}
        label={listenMode ? "Listen ON" : "Listen OFF"}
        onClick={toggleListenMode}
        active={listenMode}
        className="btn-listen-mobile"
      />
      <div className="mobile-playback-options flex items-center gap-1.5 ml-1">
        {(["piano", "guitar"] as const).map((inst) => (
          <button
            key={inst}
            className={`mobile-playback-btn min-h-[44px] rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              instrument === inst ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
            }`}
            onClick={() => setInstrument(inst)}
            aria-pressed={instrument === inst}
          >
            {inst === "piano" ? "Piano" : "Guitar"}
          </button>
        ))}
        <button
          className={`mobile-playback-btn min-h-[44px] rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            useBass ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
          }`}
          onClick={() => setUseBass(!useBass)}
          aria-pressed={useBass}
        >
          Bass
        </button>
      </div>
    </div>
  )
}

function PlaybackToolbarGroup() {
  const { listenMode, toggleListenMode, loading } = usePlaybackStore()
  const togglePanel = useChartStore((s) => s.togglePluginPanel)
  const activePanel = useChartStore((s) => s.ui.activePluginPanel)

  return (
    <div className="toolbar-group-playback flex items-center gap-0.5">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={listenMode ? "secondary" : "ghost"}
            size="icon"
            className={`btn-listen h-8 w-8 text-white hover:bg-white/20 ${
              listenMode ? "bg-white/25" : ""
            } ${loading ? "animate-pulse" : ""}`}
            onClick={toggleListenMode}
            aria-label={listenMode ? "Disable listen mode" : "Enable listen mode"}
          >
            {listenMode ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="toolbar-tooltip">
          <p className="toolbar-tooltip-label">
            {listenMode ? "Listen mode ON" : "Listen mode OFF"}
          </p>
          <p className="toolbar-tooltip-shortcut mt-0.5 text-xs text-muted-foreground">
            {loading ? "Loading sounds..." : "Hear chords as you navigate/edit"}
          </p>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={activePanel === "playback" ? "secondary" : "ghost"}
            size="icon"
            className={`btn-playback-settings h-8 w-6 text-white hover:bg-white/20 ${
              activePanel === "playback" ? "bg-white/25" : ""
            }`}
            onClick={() => togglePanel("playback")}
            aria-label="Playback settings"
          >
            <ChevronDown className="h-3 w-3" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="toolbar-tooltip">
          <p className="toolbar-tooltip-label">Playback settings</p>
        </TooltipContent>
      </Tooltip>
    </div>
  )
}

export function Toolbar() {
  const store = useChartStore()
  const {
    undo,
    redo,
    canUndo,
    canRedo,
    addSection,
    setZoom,
    toggleShowSlashes,
    toggleShowDynamics,
    toggleShowLyrics,
    toggleShowInstructions,
    setTheme,
    exportJSON,
    importJSON,
    updateMeta,
    setGuitarFrameMode,
    applyRawChordEntry,
    toggleEditMode,
  } = store

  const ui = useChartStore((s) => s.ui)
  const chart = useChartStore((s) => s.chart)
  const selection = ui.selection

  // Inline chord input
  const [chordValue, setChordValue] = useState("")
  const chordInputRef = useRef<HTMLInputElement>(null)

  const currentSlotChord = (() => {
    if (!selection?.slotId) return ""
    const sec = chart.sections.find((s) => s.id === selection.sectionId)
    const mea = sec?.measures.find((m) => m.id === selection.measureId)
    const bea = mea?.beats.find((b) => b.id === selection.beatId)
    const slo = bea?.slots.find((s) => s.id === selection.slotId)
    if (slo?.chord) return formatChord(slo.chord)
    if (slo?.nashvilleChord) return formatNashville(slo.nashvilleChord)
    return ""
  })()

  const handleChordSubmit = useCallback(() => {
    if (!selection?.slotId || !selection.sectionId || !selection.measureId || !selection.beatId) return
    // Nashville-only display means the user is typing scale degrees (e.g. "4m7").
    const isNashville = chart.meta.notationDisplay === "nashville"
    const { sectionId, measureId, beatId, slotId } = selection

    applyRawChordEntry(
      sectionId,
      measureId,
      beatId,
      slotId,
      chordValue,
      isNashville
    )
  }, [selection, chordValue, chart.meta.notationDisplay, applyRawChordEntry])

  const handleExportJSON = () => {
    const json = exportJSON()
    downloadFile(json, `${chart.meta.title || "chart"}.json`, "application/json")
  }

  const handleExportMarkdown = () => {
    const md = exportToMarkdown(chart)
    downloadFile(md, `${chart.meta.title || "chart"}.md`, "text/markdown")
  }

  const handleImport = async () => {
    try {
      const content = await uploadFile(".json")
      importJSON(content)
    } catch {
      // User cancelled
    }
  }

  const handleThemeToggle = () => {
    const themes: Array<"light" | "dark" | "high-contrast"> = [
      "light",
      "dark",
      "high-contrast",
    ]
    const idx = themes.indexOf(ui.theme)
    setTheme(themes[(idx + 1) % themes.length])
  }

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const mobileMenuButton = useRef<HTMLButtonElement>(null)
  const pdfDesktopButton = useRef<HTMLButtonElement>(null)
  const newScoreOrigin = useRef<HTMLElement | null>(null)
  const [PdfDialog, setPdfDialog] = useState<typeof import("@/components/export/PdfExportDialog").PdfExportDialog>()
  const [pdfDialogOpen, setPdfDialogOpen] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [stylePanelOpen, setStylePanelOpen] = useState(false)
  const [newScoreOpen, setNewScoreOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [savingCloud, setSavingCloud] = useState(false)
  const [forking, setForking] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const auth = useAuthContext()
  const readOnly = useChartStore((s) => s.ui.readOnly)
  const compact = ui.viewMode === "compact"
  const hasLyrics = useChartStore((s) => s.chart.sections.some((section) => section.measures.some((bar) =>
    bar.beats.some((beat) => !!beat.lyrics?.trim()))))
  const canFork = useChartStore((s) => s.ui.canFork)
  const activeShare = useChartStore((s) => s.ui.activeShare)
  const openLocalDocument = useChartStore((s) => s.openLocalDocument)
  const showToast = useChartStore((s) => s.showToast)

  const openNewScore = useCallback((origin: HTMLElement | null) => {
    newScoreOrigin.current = origin
    setNewScoreOpen(true)
  }, [])

  const restoreNewScoreFocus = (event: Event) => {
    if (document.activeElement !== document.body) return

    const target = [newScoreOrigin.current, mobileMenuButton.current].find(
      (element) => element && element !== document.body && element.getClientRects().length,
    )
    target?.focus({ preventScroll: true })
    event.preventDefault()
  }

  const restorePdfFocus = (event: Event) => {
    const target = [pdfDesktopButton.current, mobileMenuButton.current].find(
      (button) => button && !button.disabled && button.getClientRects().length > 0,
    )
    if (!target) return
    event.preventDefault()
    target.focus({ preventScroll: true })
  }

  const openPdfDialog = async () => {
    if (pdfLoading) return
    if (!PdfDialog) {
      setPdfLoading(true)
      try {
        // Avoid a failed dynamic import, which the browser can retain until reload.
        // A cached chunk from another build is not enough to skip the network check.
        if (!await hasCachedPdfModule()) {
          const reachable = await fetch("/", { method: "HEAD", cache: "no-store" })
            .then((response) => response.ok, () => false)
          if (!reachable) {
            showToast("PDF export needs a connection the first time. Reconnect and try again.", "warning")
            return
          }
        }
        const { PdfExportDialog, pdfModuleUrl } = await import("@/components/export/PdfExportDialog")
        rememberPdfModule(pdfModuleUrl)
        setPdfDialog(() => PdfExportDialog)
      } catch {
        showToast("Could not load PDF export. Reconnect and reload to try again.", "error")
        return
      } finally {
        setPdfLoading(false)
      }
    }
    setMobileMenuOpen(false)
    setPdfDialogOpen(true)
  }

  const handleCloudSave = useCallback(async () => {
    if (readOnly) return
    if (!auth.isLoggedIn || !auth.user || !auth.token) {
      setAuthModalOpen(true)
      return
    }
    setSavingCloud(true)
    setSaveError(null)
    try {
      await saveChart(chart, auth.user.id, auth.token)
      showToast?.("Saved", "info")
    } catch (e) {
      setSaveError((e as Error).message)
    } finally {
      setSavingCloud(false)
    }
  }, [auth, chart, readOnly, showToast])

  const handleFork = useCallback(async () => {
    if (!auth.isLoggedIn || !auth.user || !auth.token) {
      setAuthModalOpen(true)
      return
    }
    setForking(true)
    setSaveError(null)
    try {
      const fresh = await forkChart(chart, auth.user.id, auth.token)
      openLocalDocument(fresh)
      // Reset URL so further saves go to the new fork (not the share path).
      if (typeof window !== "undefined" && window.location.pathname.startsWith("/c/")) {
        window.history.replaceState(null, "", "/")
      }
      showToast?.(`Forked as "${fresh.meta.title}"`, "info")
    } catch (e) {
      setSaveError((e as Error).message)
    } finally {
      setForking(false)
    }
  }, [auth, chart, openLocalDocument, showToast])

  // Keyboard shortcuts: Cmd/Ctrl+N (new score), Cmd/Ctrl+S (save)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (compact) return
      const mod = e.metaKey || e.ctrlKey
      if (!mod) return
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase()
      if (tag === "input" || tag === "textarea") return
      if (e.key === "n" || e.key === "N") {
        e.preventDefault()
        openNewScore(document.activeElement instanceof HTMLElement ? document.activeElement : null)
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault()
        handleCloudSave()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [compact, handleCloudSave, openNewScore])
  const viewSwitch = (
    <div role="group" aria-label="Chart view" className="chart-view-switch inline-flex shrink-0 rounded-md border border-current/30 p-0.5 text-xs">
      {(["compact", "full"] as const).map((mode) => (
        <button type="button" key={mode} aria-pressed={ui.viewMode === mode}
          className="chart-view-button min-h-8 rounded px-2 font-medium aria-pressed:bg-muted aria-pressed:text-foreground"
          onClick={() => {
            if (mode === ui.viewMode) return
            store.setViewMode(mode)
            setMobileMenuOpen(false)
            requestAnimationFrame(() => {
              [...document.querySelectorAll<HTMLButtonElement>(".chart-view-button[aria-pressed=true]")]
                .find((button) => button.getClientRects().length)?.focus({ preventScroll: true })
            })
          }}>
          {mode === "compact" ? "Compact" : "Full"}
        </button>
      ))}
    </div>
  )

  const isMac = typeof navigator !== "undefined" && navigator.platform?.includes("Mac")
  const mod = isMac ? "⌘" : "Ctrl+"
  const compactSizeText = ui.compactSize === "auto" ? "Auto" : `${Math.round(ui.compactSize * 100)}%`
  const frameMode = guitarFrameMode(chart.meta.guitarFrames)
  const guitarFramesEnabled = frameMode !== "off"
  const frameModeSetting = (
    <label className="inline-flex items-center gap-2 px-2 text-sm">
      Frames
      <select aria-label="Frames" className="min-h-9 rounded-md border bg-background px-2 text-foreground"
        value={frameMode} disabled={readOnly}
        onChange={(event) => setGuitarFrameMode(event.currentTarget.value as GuitarFrameMode)}>
        <option value="off">Off</option>
        <option value="strip">Strip</option>
        <option value="inline">Above chords</option>
        <option value="both">Both</option>
      </select>
    </label>
  )
  const frameSizeText = `${ui.guitarFrameSize}×`
  const frameSettings = (
    <div className="grid gap-2 text-sm">
      <label className="grid grid-cols-[1fr_auto] items-center gap-x-2">
        <span>Guitar frame size</span>
        <span aria-hidden="true" className="tabular-nums">{frameSizeText}</span>
        <input type="range" className="col-span-2 h-9 w-full accent-current"
          aria-valuetext={frameSizeText} min={GUITAR_FRAME_SIZE_MIN} max={GUITAR_FRAME_SIZE_MAX} step={0.05}
          value={ui.guitarFrameSize} onChange={(event) => store.setGuitarFrameSize(event.currentTarget.valueAsNumber)} />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-2" role="group" aria-label="Frame style">
        <span aria-hidden="true">Frame style</span>
        <div className="inline-flex rounded-md border p-0.5">
          {([["clean", "Standard"], ["handdrawn", "Hand-drawn"]] as const).map(([style, label]) => (
            <button type="button" key={style} aria-pressed={ui.guitarFrameStyle === style}
              className="min-h-8 rounded px-2 text-xs font-medium aria-pressed:bg-muted"
              onClick={() => store.setGuitarFrameStyle(style)}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <TooltipProvider delayDuration={300}>
      <>
      {compact ? (
        <div role="toolbar" aria-label="Compact chart toolbar"
          className="toolbar-compact flex min-h-12 shrink-0 flex-wrap items-center gap-2 border-b bg-background px-2 py-1">
          {viewSwitch}
          <label className="compact-chord-style flex items-center gap-1 text-xs">
            <span className="sr-only md:not-sr-only">Chord symbols</span>
            <select className="min-h-8 rounded border border-border bg-background px-1" value={ui.compactChordStyle}
              onChange={(event) => store.setCompactChordStyle(event.target.value === "stock" ? "stock" : "compact")}>
              <option value="compact">Compact</option>
              <option value="stock">Stock</option>
            </select>
          </label>
          <div className="compact-size-controls flex items-center gap-1 text-xs">
            <input type="range" className="compact-size-slider h-10 w-16 accent-current sm:w-24"
              aria-label="Compact chord size" aria-valuetext={compactSizeText}
              min={COMPACT_SIZE_MIN} max={COMPACT_SIZE_MAX} step={0.05}
              value={ui.compactSize === "auto" ? 1 : ui.compactSize}
              onChange={(event) => store.setCompactSize(event.currentTarget.valueAsNumber)} />
            <span aria-hidden="true" className="compact-size-value min-w-8 text-center tabular-nums">{compactSizeText}</span>
            <button type="button" className="btn-compact-size-auto min-h-9 rounded border border-border px-2"
              onClick={() => store.setCompactSize("auto")}>Auto</button>
          </div>
          {hasLyrics && (
            <button type="button" className="lyrics-toggle-compact min-h-8 rounded border border-border px-2 text-xs aria-pressed:bg-muted"
              aria-pressed={ui.compactLyrics} onClick={() => store.setCompactLyrics(!ui.compactLyrics)}>Lyrics</button>
          )}
          {frameModeSetting}
          {guitarFramesEnabled && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Guitar frame settings">
                  <SlidersHorizontal className="h-4 w-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" aria-label="Guitar frame settings" className="p-3">
                {frameSettings}
              </PopoverContent>
            </Popover>
          )}
          <ToolbarButton icon={PdfIcon} label="Export PDF" onClick={openPdfDialog}
            buttonRef={pdfDesktopButton} disabled={pdfLoading} className="btn-export-pdf ml-auto" />
        </div>
      ) : <>
      {/* Mobile: minimal bar with logo + hamburger */}
      <div className="toolbar-mobile md:hidden flex h-12 shrink-0 items-center justify-between border-b bg-background/95 px-2">
        <img
          src="/CHORDEE.png"
          alt="chordee"
          className="chordee-logo select-none h-5 w-auto"
          draggable={false}
        />
        {viewSwitch}
        <Button
          variant="ghost"
          size="icon"
          ref={mobileMenuButton}
          className="toolbar-mobile-toggle h-11 w-11"
          aria-label="Editor menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="editor-mobile-menu"
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </div>

      {/* Mobile: expandable menu */}
        <div
          id="editor-mobile-menu"
          hidden={!mobileMenuOpen}
          className="toolbar-mobile-menu md:hidden flex flex-wrap items-center gap-1 border-b bg-background/95 px-2 py-1.5"
        >
          <ToolbarButton icon={Undo2} label="Undo" onClick={undo} disabled={!canUndo()} className="btn-undo" />
          <ToolbarButton icon={Redo2} label="Redo" onClick={redo} disabled={!canRedo()} className="btn-redo" />
          <ToolbarButton icon={Plus} label="Add Section" onClick={() => addSection()} className="btn-add-section" />
          <ToolbarButton
            icon={Hash}
            label={`Notation: ${notationDisplayLabel(chart.meta.notationDisplay)}`}
            onClick={() => updateMeta({ notationDisplay: cycleNotationDisplay(chart.meta.notationDisplay) })}
            active={chart.meta.notationDisplay !== "chords"}
            className="btn-notation-display"
          />
          <ToolbarButton icon={Music} label="Slashes" onClick={toggleShowSlashes} active={ui.showSlashes} className="btn-toggle-slashes" />
          <ToolbarButton icon={Type} label="Dynamics" onClick={toggleShowDynamics} active={ui.showDynamics} className="btn-toggle-dynamics" />
          <ToolbarButton icon={MessageSquare} label="Lyrics" onClick={toggleShowLyrics} active={ui.showLyrics} className="btn-toggle-lyrics" />
          <ToolbarButton icon={Info} label="Instructions" onClick={toggleShowInstructions} active={ui.showInstructions} className="btn-toggle-instructions" />
          {frameModeSetting}
          {guitarFramesEnabled && <div className="w-full px-2">{frameSettings}</div>}
          <ToolbarButton icon={ui.theme === "dark" ? Moon : Sun} label="Theme" onClick={handleThemeToggle} className="btn-theme-toggle" />

          {/* Zoom */}
          <div className="mobile-zoom flex items-center gap-0.5">
            <ToolbarButton icon={ZoomOut} label="Zoom Out" onClick={() => setZoom(ui.zoom - 10)} className="btn-zoom-out" />
            <span className="zoom-level min-w-[2.75rem] text-center text-[11px] text-muted-foreground">{ui.zoom}%</span>
            <ToolbarButton icon={ZoomIn} label="Zoom In" onClick={() => setZoom(ui.zoom + 10)} className="btn-zoom-in" />
          </div>

          {/* Paper texture + background color */}
          <div className="mobile-texture relative flex items-center gap-1">
            <div className="toolbar-texture-wrapper relative">
              <select
                className="toolbar-texture-select min-h-[44px] appearance-none bg-muted text-foreground text-sm font-medium rounded-md pl-8 pr-3 cursor-pointer outline-none border-none"
                value={ui.paperTexture}
                onChange={(e) => store.setPaperTexture(e.target.value as "none" | "subtle" | "crumpled")}
                aria-label="Paper texture"
              >
                <option value="none">None</option>
                <option value="subtle">Subtle</option>
                <option value="crumpled">Crumpled</option>
              </select>
              <Image className="toolbar-texture-icon absolute left-1.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none" />
            </div>
            <label className="toolbar-bg-color relative flex min-h-[44px] items-center gap-1.5 cursor-pointer rounded-md px-3 bg-muted">
              <Palette className="h-4 w-4" />
              <div className="toolbar-bg-swatch h-5 w-5 rounded border border-foreground/30" style={{ backgroundColor: ui.bgColor }} />
              <input type="color" className="sr-only" value={ui.bgColor} onChange={(e) => store.setBgColor(e.target.value)} aria-label="Background color" />
            </label>
          </div>

          <MobilePlaybackGroup />

          {/* I/O */}
          <ToolbarButton
            icon={FilePlus}
            label="New chart"
            onClick={() => { openNewScore(mobileMenuButton.current); setMobileMenuOpen(false) }}
            className="btn-new-score font-bold"
          />
          <ToolbarButton
            icon={savingCloud ? Cloud : Save}
            label={savingCloud ? "Saving…" : "Save to account"}
            onClick={handleCloudSave}
            disabled={savingCloud || readOnly}
            className="btn-cloud-save"
          />
          <ToolbarButton icon={LibraryIcon} label="Library" onClick={() => { setLibraryOpen(true); setMobileMenuOpen(false) }} className="btn-library" />
          <ToolbarButton icon={Share2} label="Share" onClick={() => { setShareOpen(true); setMobileMenuOpen(false) }} disabled={readOnly && !canFork} className="btn-share" />
          {canFork && (
            <ToolbarButton icon={GitFork} label={forking ? "Forking…" : "Fork to my account"} onClick={handleFork} disabled={forking} className="btn-fork" />
          )}
          <ToolbarButton icon={Upload} label="Import" onClick={handleImport} className="btn-import" />
          <ToolbarButton icon={Download} label="Export JSON" onClick={handleExportJSON} className="btn-export-json" />
          <ToolbarButton icon={FileText} label="Export MD" onClick={handleExportMarkdown} className="btn-export-markdown" />
          <ToolbarButton icon={PdfIcon} label="Export PDF" onClick={openPdfDialog} disabled={pdfLoading} className="btn-export-pdf" />
          <ToolbarButton icon={SlidersHorizontal} label="Style profiles" onClick={() => { setStylePanelOpen(true); setMobileMenuOpen(false) }} className="btn-style-profiles" />

          {/* Account / sign-in */}
          <div className="mobile-account flex items-center">
            <AccountButton />
          </div>
          {/* Bars per line — label on its own line; buttons share the full
              width (flex-1) so they shrink to fit instead of overflowing. */}
          <div className="mobile-bpl w-full pt-1 border-t mt-1">
            <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Bars / Line</span>
            <div className="flex gap-1">
            {["auto", "1", "2", "3", "4", "5", "6"].map((v) => {
              const isAuto = v === "auto"
              const isActive = isAuto
                ? ui.measuresPerLineMode === "auto"
                : ui.measuresPerLineMode === "fixed" && chart.meta.measuresPerLine === parseInt(v)
              return (
                <button
                  key={v}
                  className={`min-h-[44px] flex-1 min-w-0 rounded-md px-1 py-2 text-sm font-medium transition-colors ${
                    isActive ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
                  }`}
                  onClick={() => {
                    if (isAuto) {
                      store.setMeasuresPerLineMode("auto")
                    } else {
                      store.setMeasuresPerLineMode("fixed")
                      updateMeta({ measuresPerLine: parseInt(v) })
                    }
                    setMobileMenuOpen(false)
                  }}
                  aria-label={isAuto ? "Bars per line: auto" : `Bars per line: ${v}`}
                  aria-pressed={isActive}
                >
                  {v === "auto" ? "Auto" : v}
                </button>
              )
            })}
            </div>
          </div>
        </div>

      {/* Desktop toolbar */}
      <div
        role="toolbar"
        aria-label="Chart editor toolbar"
        className="toolbar hidden md:flex min-h-11 shrink-0 flex-wrap items-center gap-1 border-b bg-black px-3"
      >
        {/* Logo */}
        <img
          src="/CHORDEE.png"
          alt="chordee"
          className="chordee-logo select-none h-6 w-auto"
          style={{ filter: "drop-shadow(0 0 4px rgba(255,255,255,0.25))" }}
          draggable={false}
        />

        <Separator orientation="vertical" className="toolbar-sep mx-1.5 h-5 bg-white/20" />

        <div className="text-white">{viewSwitch}</div>

        {/* History group */}
        <div className="toolbar-group-history flex items-center gap-0.5">
          <ToolbarButton
            icon={Undo2}
            label="Undo"
            shortcut={`${mod}Z`}
            onClick={undo}
            disabled={!canUndo()}
            className="btn-undo"
          />
          <ToolbarButton
            icon={Redo2}
            label="Redo"
            shortcut={`${mod}${isMac ? "⇧Z" : "Y"}`}
            onClick={redo}
            disabled={!canRedo()}
            className="btn-redo"
          />
        </div>

        <Separator orientation="vertical" className="toolbar-sep mx-1 h-5 bg-white/20" />

        {/* Structure group */}
        <div className="toolbar-group-structure flex items-center gap-0.5">
          <ToolbarButton
            icon={Plus}
            label="Add Section"
            shortcut="Adds a new section to the chart"
            onClick={() => addSection()}
            className="btn-add-section"
          />
        </div>

        <Separator orientation="vertical" className="toolbar-sep mx-1 h-5 bg-white/20" />

        {/* Notation group */}
        <div className="toolbar-group-notation flex items-center gap-0.5">
          <ToolbarButton
            icon={Hash}
            label={`Notation: ${notationDisplayLabel(chart.meta.notationDisplay)}`}
            shortcut="Cycle: Chords → Chords + Nashville → Nashville"
            onClick={() =>
              updateMeta({
                notationDisplay: cycleNotationDisplay(chart.meta.notationDisplay),
              })
            }
            active={chart.meta.notationDisplay !== "chords"}
            className="btn-notation-display"
          />

          {/* Inline chord input when slot selected in chord mode */}
          {selection?.slotId && ui.editMode === "chord" && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Input
                  ref={chordInputRef}
                  data-chord-entry=""
                  className="toolbar-chord-input h-7 w-24 text-sm"
                  value={chordValue || currentSlotChord}
                  onChange={(e) => setChordValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleChordSubmit()
                      setChordValue("")
                    }
                    if (e.key === "Escape") {
                      e.preventDefault()
                      chordInputRef.current?.blur()
                      setChordValue("")
                    }
                    // Let Ctrl+Shift+Arrow pass through for subdivision cycling
                    if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
                      return
                    }
                    // Let k pass through for key signature picker
                    if (e.key === "k") {
                      return
                    }
                    e.stopPropagation()
                  }}
                  onBlur={() => {
                    if (chordValue) handleChordSubmit()
                    setChordValue("")
                  }}
                  placeholder={chart.meta.notationDisplay === "nashville" ? "4m7" : "Am7"}
                  aria-label="Chord input"
                />
              </TooltipTrigger>
              <TooltipContent side="bottom" className="toolbar-tooltip">
                <p className="toolbar-tooltip-label">Enter chord for selected slot</p>
                <p className="toolbar-tooltip-shortcut mt-0.5 text-xs text-muted-foreground">
                  Enter to apply, Escape to cancel
                </p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        <Separator orientation="vertical" className="toolbar-sep mx-1 h-5 bg-white/20" />

        {/* Edit mode toggle */}
        <div className="toolbar-group-edit-mode flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className={`btn-edit-mode btn-edit-mode--${ui.editMode} flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  ui.editMode === "chord"
                    ? "bg-brand text-brand-foreground hover:bg-brand/90"
                    : "border-2 border-brand bg-transparent text-white hover:bg-white/10"
                }`}
                onClick={toggleEditMode}
              >
                {ui.editMode === "chord" ? <PenLine className="h-3.5 w-3.5" /> : <Drum className="h-3.5 w-3.5" />}
                {ui.editMode === "chord" ? "Chord" : "Rhythm"}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="toolbar-tooltip">
              <p className="toolbar-tooltip-label">Toggle edit mode</p>
              <p className="toolbar-tooltip-shortcut mt-0.5 text-xs text-muted-foreground">Press \\ to toggle</p>
            </TooltipContent>
          </Tooltip>
        </div>

        <Separator orientation="vertical" className="toolbar-sep mx-1 h-5 bg-white/20" />

        {/* Theme */}
        <ToolbarButton
          icon={ui.theme === "dark" ? Moon : Sun}
          label="Theme"
          shortcut={`Current: ${ui.theme} — click to cycle`}
          onClick={handleThemeToggle}
          className="btn-theme-toggle"
        />

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2 text-xs text-white hover:bg-white/20">
              <SlidersHorizontal className="h-4 w-4" />
              View options
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" aria-label="View options" className="space-y-3 p-3">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span>Zoom</span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="btn-zoom-out h-8 w-8" aria-label="Zoom Out" onClick={() => setZoom(ui.zoom - 10)}>
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="min-w-12 text-center tabular-nums">{ui.zoom}%</span>
                <Button variant="outline" size="icon" className="btn-zoom-in h-8 w-8" aria-label="Zoom In" onClick={() => setZoom(ui.zoom + 10)}>
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-1">
              {([
                ["Slash notation", ui.showSlashes, toggleShowSlashes],
                ["Dynamics", ui.showDynamics, toggleShowDynamics],
                ["Lyrics", ui.showLyrics, toggleShowLyrics],
                ["Instructions", ui.showInstructions, toggleShowInstructions],
              ] as const).map(([label, active, toggle]) => (
                <Button key={label} variant={active ? "secondary" : "ghost"} size="sm" aria-pressed={active} onClick={toggle}>
                  {label}
                </Button>
              ))}
            </div>
            {frameModeSetting}
            {guitarFramesEnabled && <><Separator />{frameSettings}</>}
            <Separator />
            <label className="flex items-center justify-between gap-2 text-sm">
              Paper texture
              <select
                className="rounded-md border bg-background px-2 py-1 text-foreground"
                value={ui.paperTexture}
                onChange={(e) => store.setPaperTexture(e.target.value as typeof ui.paperTexture)}
              >
                <option value="none">None</option>
                <option value="subtle">Subtle</option>
                <option value="crumpled">Crumpled</option>
              </select>
            </label>
            <label className="flex items-center justify-between gap-2 text-sm">
              Background color
              <input type="color" value={ui.bgColor} onChange={(e) => store.setBgColor(e.target.value)} />
            </label>
          </PopoverContent>
        </Popover>

        <div className="toolbar-spacer flex-1" />

        {/* I/O group */}
        <div className="toolbar-group-io flex items-center gap-0.5">
          <ToolbarButton
            icon={FilePlus}
            label="New chart"
            shortcut={`${mod}N — start a fresh chart`}
            onClick={(event) => openNewScore(event.currentTarget)}
            className="btn-new-score font-bold"
          />
          <ToolbarButton
            icon={savingCloud ? Cloud : Save}
            label={savingCloud ? "Saving…" : "Save to account"}
            shortcut={`${mod}S — cloud save${auth.isLoggedIn ? "" : " (sign in first)"}`}
            onClick={handleCloudSave}
            disabled={savingCloud || readOnly}
            className="btn-cloud-save"
          />
          <ToolbarButton
            icon={LibraryIcon}
            label="Library"
            shortcut="Browse charts (yours + community + samples)"
            onClick={() => setLibraryOpen(true)}
            className="btn-library"
          />
          <ToolbarButton
            icon={Share2}
            label="Share"
            shortcut="Create a share link"
            onClick={() => setShareOpen(true)}
            disabled={readOnly && !canFork}
            className="btn-share"
          />
          {canFork && (
            <ToolbarButton
              icon={GitFork}
              label={forking ? "Forking…" : "Fork to my account"}
              shortcut="Save a copy you can edit"
              onClick={handleFork}
              disabled={forking}
              className="btn-fork"
            />
          )}
          <Separator orientation="vertical" className="toolbar-sep mx-1 h-5 bg-white/20" />
          <ToolbarButton
            icon={Upload}
            label="Import"
            shortcut="Load a .json chart file"
            onClick={handleImport}
            className="btn-import"
          />
          <ToolbarButton
            icon={Download}
            label="Export JSON"
            shortcut="Save chart as .json"
            onClick={handleExportJSON}
            className="btn-export-json"
          />
          <ToolbarButton
            icon={FileText}
            label="Export Markdown"
            shortcut="Save chart as .md"
            onClick={handleExportMarkdown}
            className="btn-export-markdown"
          />
          <ToolbarButton
            icon={PdfIcon}
            label="Export PDF"
            shortcut="Open PDF export dialog"
            buttonRef={pdfDesktopButton}
            onClick={openPdfDialog}
            disabled={pdfLoading}
            className="btn-export-pdf"
          />
          <ToolbarButton
            icon={SlidersHorizontal}
            label="Style profiles"
            shortcut="Glyph metrics and saved style profiles"
            onClick={() => setStylePanelOpen(true)}
            className="btn-style-profiles"
          />
        </div>

        <Separator orientation="vertical" className="toolbar-sep mx-1 h-5 bg-white/20" />

        {/* Playback / Listen */}
        <PlaybackToolbarGroup />

        <Separator orientation="vertical" className="toolbar-sep mx-1 h-5 bg-white/20" />

        {/* Account */}
        <div className="toolbar-group-account flex items-center">
          <AccountButton />
        </div>
      </div>

      </>}

      {PdfDialog && (
        <PdfDialog open={pdfDialogOpen} onOpenChange={setPdfDialogOpen} onCloseAutoFocus={restorePdfFocus} />
      )}
      <NewScoreDialog
        isOpen={newScoreOpen}
        onClose={() => setNewScoreOpen(false)}
        onCloseAutoFocus={restoreNewScoreFocus}
      />
      <Library isOpen={libraryOpen} onClose={() => setLibraryOpen(false)} />
      <ShareDialog isOpen={shareOpen} onClose={() => setShareOpen(false)} />
      <StyleProfileDialog open={stylePanelOpen} onOpenChange={setStylePanelOpen} />
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} auth={auth} />
      {readOnly && (
        <div
          className={`read-only-banner bg-amber-100 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200 ${compact
            ? "shrink-0 border-b px-2 py-1 text-center"
            : "fixed left-1/2 top-12 z-40 -translate-x-1/2 rounded-md px-3 py-1.5 shadow-md"}`}
          role="status"
        >
          Viewing a shared chart {activeShare?.source === "anonymous" ? "(snapshot)" : ""} — read only.
          {canFork && " Fork it to edit."}
        </div>
      )}
      {saveError && (
        <div className="toolbar-save-error fixed bottom-4 right-4 z-50 rounded-md bg-destructive px-3 py-2 text-sm text-destructive-foreground shadow-lg">
          Save failed: {saveError}
        </div>
      )}
      </>
    </TooltipProvider>
  )
}
