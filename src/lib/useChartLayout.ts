import { useLayoutEffect, useMemo, useState } from "react"
import { useChartStore } from "./store"
import { computeLayout } from "./layout/engine"
import { useLayoutFontsReady } from "./layout/fontReady"
import { buildFontStrings, RELATIVE_SIZE_SCALE, type FontConfig } from "./fonts"
import { estimateClefKeySigWidth } from "./keySignature"
import { printClefWidth } from "./layout/printWidths"
import { DEFAULT_SPACING, DEFAULT_FONT_SIZES } from "./layout/constants"
import { resolveMetricsPx, smuflFontFor } from "./glyphs/registry"
import type { LayoutConfig, LayoutResult } from "./layout/types"
import { guitarFrameMode, hasInlineGuitarFrames } from "./schema"

const BASE_LINE_GAP = 8

export interface LayoutOverrides {
  containerWidth?: number
  measuresPerLine?: number | "auto"
  justification?: "proportional" | "equal"
  fontConfigOverride?: Partial<FontConfig>
  print?: { allowScaling: boolean; fontsReady: boolean }
}

export function useChartLayout(
  containerWidth: number,
  overrides?: LayoutOverrides,
): LayoutResult | null {
  const print = overrides?.print
  const glyphOverrides = useChartStore((s) => s.ui.glyphOverrides)
  const showLyrics = useChartStore((s) => s.ui.showLyrics)
  const showDynamics = useChartStore((s) => print ? s.ui.showDynamics : false)
  const chart = useChartStore((s) => s.chart)
  const guitarFrameSize = useChartStore((s) => hasInlineGuitarFrames(guitarFrameMode(s.chart.meta.guitarFrames))
    ? s.ui.guitarFrameSize : undefined)
  const storeFontConfig = useChartStore((s) => s.ui.fontConfig)
  const storeJustification = useChartStore((s) => s.ui.justificationStrategy)
  const measuresPerLineMode = useChartStore((s) => s.ui.measuresPerLineMode)
  const storeMeasuresPerLine = useChartStore((s) => s.chart.meta.measuresPerLine)

  const fontConfig: FontConfig = overrides?.fontConfigOverride
    ? { ...storeFontConfig, ...overrides.fontConfigOverride }
    : storeFontConfig
  const effectiveContainerWidth = overrides?.containerWidth ?? containerWidth
  const justification = overrides?.justification ?? storeJustification
  const measuresPerLine =
    overrides?.measuresPerLine ??
    (measuresPerLineMode === "auto" ? "auto" : storeMeasuresPerLine)

  const clef = useChartStore((s) => s.chart.meta.clef)
  const showClef = useChartStore((s) => s.chart.meta.showClef ?? true)
  const clefDisplay = useChartStore((s) => s.chart.meta.clefDisplay ?? "start")
  const chartKey = useChartStore((s) => s.chart.meta.key)
  const showKeySig = useChartStore((s) => s.chart.meta.showKeySignature ?? false)

  const config = useMemo((): LayoutConfig | null => {
    if (effectiveContainerWidth <= 0 || print?.fontsReady === false) return null

    // Scale spacing based on font size settings to avoid collisions.
    // The user-set per-font sizes are multiplied by the chart-wide
    // `globalScale` modifier so a single tier change rescales everything.
    const globalMul = RELATIVE_SIZE_SCALE[fontConfig.globalScale] ?? 1
    const chordScale = (RELATIVE_SIZE_SCALE[fontConfig.chordSize] ?? 1) * globalMul
    const lyricScale = (RELATIVE_SIZE_SCALE[fontConfig.lyricSize] ?? 1) * globalMul
    const dynamicScale = (RELATIVE_SIZE_SCALE[fontConfig.dynamicSize] ?? 1) * globalMul
    const rehearsalScale = (RELATIVE_SIZE_SCALE[fontConfig.rehearsalSize] ?? 1) * globalMul
    const lineSpacingScale = (RELATIVE_SIZE_SCALE[fontConfig.lineSpacing] ?? 1) * globalMul

    // lineHeight = vertical space for chord symbols above the stave
    // Needs to grow when chord font is larger
    const lineHeight = Math.round(DEFAULT_SPACING.lineHeight * chordScale)

    // lyricLineHeight grows with lyric + dynamic sizes (dynamics sit below lyrics)
    const lyricLineHeight = Math.round(
      DEFAULT_SPACING.lyricLineHeight * Math.max(lyricScale, dynamicScale)
    )

    // headerHeight for section headers scales with rehearsal size
    const headerHeight = Math.round(DEFAULT_SPACING.headerHeight * rehearsalScale)

    // sectionGap also scales with rehearsal size
    const sectionGap = Math.round(DEFAULT_SPACING.sectionGap * rehearsalScale)

    // Beat padding scales slightly with chord size for wider chords
    const beatPaddingX = Math.round(DEFAULT_SPACING.beatPaddingX * Math.max(1, chordScale * 0.8))

    // Clef + key signature width for left margin reservation
    const clefSizeScale = (RELATIVE_SIZE_SCALE[fontConfig.clefSize] ?? 1) * globalMul
    const metrics = print ? resolveMetricsPx(smuflFontFor(fontConfig.clef), glyphOverrides ?? {}) : null
    const clefFontSize = Math.round((metrics?.clefFontSize ?? 32) * clefSizeScale)
    const clefKeySigWidth = metrics && (showClef || showKeySig)
      ? printClefWidth(clef, showKeySig ? chartKey : "C", clefFontSize, metrics.accidentalFontRatio, showClef)
      : showClef
      ? estimateClefKeySigWidth(showKeySig ? chartKey : "C", clef, clefFontSize)
      : showKeySig
        ? Math.max(0, estimateClefKeySigWidth(chartKey, clef, clefFontSize) - clefFontSize * 1.0)
        : 0
    const signatureMetrics = metrics ?? resolveMetricsPx(smuflFontFor(fontConfig.clef), glyphOverrides)
    const signatureClefSize = Math.round(signatureMetrics.clefFontSize * clefSizeScale)
    const barlineScale = RELATIVE_SIZE_SCALE[fontConfig.barlineSize] * globalMul
    const timeFont = `700 ${signatureMetrics.timeSigFontSize * RELATIVE_SIZE_SCALE[fontConfig.timeSignatureSize] * globalMul}px ${fontConfig.timeSignature}, serif`

    // Reduce padding on narrow screens (mobile)
    const isMobile = effectiveContainerWidth < 600
    const chartPaddingX = isMobile ? 12 : DEFAULT_SPACING.chartPaddingX
    const chartPaddingY = isMobile ? 16 : DEFAULT_SPACING.chartPaddingY

    return {
      containerWidth: effectiveContainerWidth,
      guitarFrameSize,
      signatureMetrics: {
        clefSize: signatureClefSize,
        accidentalAdvance: Math.round(signatureClefSize * signatureMetrics.accidentalFontRatio) * 0.7,
        barlineScale,
        barlineFont: fontConfig.barline,
        timeFont,
      },
      fonts: buildFontStrings(fontConfig, metrics ? {
        ...DEFAULT_FONT_SIZES,
        chord: Math.round(metrics.chordFontSize * chordScale),
        lyric: Math.round(13 * lyricScale),
        dynamic: Math.round(12 * dynamicScale),
      } : DEFAULT_FONT_SIZES),
      ...(!print && measuresPerLine === "auto" && {
        screenLyricsVisible: showLyrics,
        screenInkFonts: {
          chord: `${Math.round(signatureMetrics.chordFontSize * chordScale)}px ${fontConfig.chord}, serif`,
          lyric: `${Math.round(13 * lyricScale)}px ${fontConfig.lyric}, sans-serif`,
          nashville: chart.meta.notationDisplay === "both" ? "500 14px Poppins, sans-serif" : `600 ${22 * chordScale}px Poppins, sans-serif`,
        },
      }),
      spacing: {
        ...DEFAULT_SPACING,
        chartPaddingX: print ? 10 : chartPaddingX,
        chartPaddingY,
        lineHeight,
        lyricLineHeight,
        headerHeight,
        sectionGap,
        beatPaddingX: isMobile ? Math.max(4, beatPaddingX - 2) : beatPaddingX,
        barPaddingX: print || isMobile ? 6 : DEFAULT_SPACING.barPaddingX,
        barGap: Math.round(BASE_LINE_GAP * lineSpacingScale),
        clefKeySigWidth,
      },
      print: print && metrics ? {
        allowScaling: print.allowScaling && measuresPerLine !== "auto",
        showLyrics,
        showDynamics,
        barlineScale,
        nashville: chart.meta.notationDisplay === "both"
          ? "500 14px sans-serif"
          : `600 ${22 * chordScale}px sans-serif`,
        timeSignature: timeFont,
      } : undefined,
      justification,
      measuresPerLine,
      clefDisplay,
      notationDisplay: chart.meta.notationDisplay,
      chartKey,
    }
  }, [chart, effectiveContainerWidth, guitarFrameSize, fontConfig, justification, measuresPerLine, clef, showClef, showKeySig, clefDisplay, chartKey, print, showLyrics, showDynamics, glyphOverrides])
  const measureFonts = config?.signatureMetrics
  const printHasKeyChanges = print && showKeySig &&
    chart.sections.some(({ measures }) => measures.some(({ keySignature }) => keySignature !== undefined))
  const signatureFonts = measureFonts && (!print || printHasKeyChanges)
    ? [`16px ${measureFonts.barlineFont}, Petaluma, Bravura, serif`, measureFonts.timeFont] : []
  const fontsKey = config && JSON.stringify(config.print
    ? [...Object.values(config.fonts), config.print.nashville, config.print.timeSignature, ...signatureFonts]
    : [...new Set([config.fonts.chord, config.fonts.lyric,
        ...(config.screenInkFonts ? [config.screenInkFonts.chord, config.screenInkFonts.lyric] : []),
        ...(config.screenInkFonts && config.notationDisplay !== "chords" ? [config.screenInkFonts.nashville] : []),
        ...signatureFonts])])
  const fontsReady = useLayoutFontsReady(fontsKey)
  const layout = useMemo(() => config && fontsReady ? computeLayout(chart, config) : null, [chart, config, fontsReady])
  const [lastLayout, setLastLayout] = useState<LayoutResult | null>(null)
  useLayoutEffect(() => {
    if (layout) setLastLayout(layout)
  }, [layout])
  return config ? layout ?? lastLayout : null
}
