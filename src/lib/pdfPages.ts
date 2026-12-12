import type { LayoutResult } from "./layout/types"

const SVG_NS = "http://www.w3.org/2000/svg"
const INK_PAD = 0.75
const FOLLOWING_HEADER = 28
const FOOTER_HEIGHT = 56
const MIN_SCALE = 0.4

export const PRINT_BRAND_CENTER = 8
export const PRINT_QR_SIZE = 40

interface Paper {
  width: number
  height: number
  margin: number
}

export interface PdfPages extends Paper {
  artwork: SVGSVGElement[]
  scaled: boolean
}

export interface GuitarFrameArtwork {
  label: string
  diagram?: SVGSVGElement
  bassMarker?: string
}

interface Rect {
  left: number
  right: number
  top: number
  bottom: number
}

interface Row {
  node: SVGGElement
  top: number
  height: number
  x: number
  yOffset: number
  scale: number
  sectionHeader: boolean
}

function svg<K extends keyof SVGElementTagNameMap>(
  name: K,
  attributes: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, name)
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value))
  return el
}

/** SVG getBBox on text includes the font's line box. Measure the glyph ink
 * instead, so a barline with a large font box doesn't force a scale-down. */
function inkBounds(group: SVGGElement, ctx: CanvasRenderingContext2D): Rect {
  const coordinateSpace = group.getCTM()!.inverse()
  const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
  for (const el of group.querySelectorAll<SVGGraphicsElement>("text, rect, line, path, circle, ellipse, polyline, polygon")) {
    // The frame box contains the artwork. Descendants of its nested SVG
    // report getCTM() relative to a different viewport.
    const frameBox = el.classList.contains("inline-guitar-frame-target")
    if (!frameBox && el.closest(".inline-guitar-frame")) continue
    const style = getComputedStyle(el)
    const stroked = !frameBox && style.stroke !== "none" && style.strokeOpacity !== "0"
    if (!frameBox && !stroked && (style.fill === "none" || style.fill === "rgba(0, 0, 0, 0)" || style.fillOpacity === "0")) continue
    if (style.display === "none" || style.opacity === "0") continue

    let { x, y, width, height } = el.getBBox()
    if (el instanceof SVGTextElement && el.textContent) {
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      ctx.textAlign = style.textAnchor === "middle" ? "center" : style.textAnchor === "end" ? "right" : "left"
      const m = ctx.measureText(el.textContent)
      x = (el.x.baseVal.getItem(0).value) - m.actualBoundingBoxLeft
      y = (el.y.baseVal.getItem(0).value) - m.actualBoundingBoxAscent
      width = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
      height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    }
    const stroke = stroked ? (parseFloat(style.strokeWidth) || 0) / 2 : 0
    const matrix = coordinateSpace.multiply(el.getCTM()!)
    for (const px of [x - stroke, x + width + stroke]) {
      for (const py of [y - stroke, y + height + stroke]) {
        const p = new DOMPoint(px, py).matrixTransform(matrix)
        bounds.left = Math.min(bounds.left, p.x - INK_PAD)
        bounds.right = Math.max(bounds.right, p.x + INK_PAD)
        bounds.top = Math.min(bounds.top, p.y - INK_PAD)
        bounds.bottom = Math.max(bounds.bottom, p.y + INK_PAD)
      }
    }
  }
  return Number.isFinite(bounds.left) ? bounds : { left: 0, top: 0, right: 0, bottom: 0 }
}

function fitRow(
  node: SVGGElement,
  bounds: Rect,
  nominalHeight: number,
  top: number,
  width: number,
  sectionHeader: boolean,
): Row {
  const scale = Math.min(1, width / (bounds.right - bounds.left))
  const topInk = Math.min(0, bounds.top)
  const bottomInk = Math.max(nominalHeight, bounds.bottom)
  const x = Math.max(-bounds.left * scale, Math.min(0, width - bounds.right * scale))
  return { node, top, height: (bottomInk - topInk) * scale, x, yOffset: -topInk * scale, scale, sectionHeader }
}

function appendRow(parent: SVGGElement, { node, x, yOffset, scale }: Row, y: number) {
  node.setAttribute("transform", `translate(${x} ${y + yOffset}) scale(${scale})`)
  node.setAttribute("data-print-scale", String(scale))
  parent.append(node)
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, options: {
  size: number
  font: string
  anchor?: "middle" | "end"
  maxWidth: number
}) {
  const { size, font, anchor, maxWidth } = options
  ctx.font = `${size}px ${font}`
  const m = ctx.measureText(text)
  const scale = Math.min(1, maxWidth / (Math.max(m.width, m.actualBoundingBoxRight) + 2 * INK_PAD))
  const node = svg("text", {
    x: 0, y, "font-family": font, "font-size": size, "text-anchor": anchor ?? "start",
    opacity: 0.7, transform: `translate(${x} 0) scale(${scale} 1)`,
  })
  node.textContent = text
  return node
}

export function buildPdfPages({
  source, layout, paper, title, copyright, allowScaling, guitarFrames, guitarFrameSize = 1,
}: {
  source: SVGSVGElement
  layout: LayoutResult
  paper: Paper
  title: string
  copyright: string
  allowScaling: boolean
  guitarFrames?: GuitarFrameArtwork[]
  guitarFrameSize?: number
}): PdfPages | string {
  const clean = source.cloneNode(true) as SVGSVGElement
  // Remove only editor decorations. The bar and slot wrappers carry notation.
  clean.querySelectorAll(
    ".beat-click-target, .slot-hit-area, .slot-selection-highlight, .ending-bracket-hit, .beat-group .chord-symbol",
  ).forEach((el) => el.remove())
  clean.querySelectorAll(".beat-group, .slot-group--selected").forEach((el) => {
    el.classList.remove("slot-group--selected", "beat-group--selected", "beat-group--chord", "beat-group--rhythm")
    el.removeAttribute("data-edit-mode")
  })
  // Poppins is a network font, unavailable in standalone SVG rasterization.
  clean.querySelectorAll(".nashville-number").forEach((el) => el.setAttribute("font-family", "sans-serif"))
  source.after(clean)
  try {
    return compose(clean, layout, paper, title, copyright, allowScaling, guitarFrameSize, guitarFrames)
  } finally {
    clean.remove()
  }
}

function frameStrip(
  frames: GuitarFrameArtwork[], size: number, width: number, maxHeight: number, ctx: CanvasRenderingContext2D,
) {
  const gap = 5 * size
  const tileWidth = Math.min(64 * size, width)
  const columns = Math.max(1, Math.floor((width + gap) / (tileWidth + gap)))
  const group = svg("g", { class: "pdf-guitar-frame-strip" })
  let y = 0
  for (let offset = 0; offset < frames.length; offset += columns) {
    let rowHeight = 0
    frames.slice(offset, offset + columns).forEach(({ diagram, label: name, bassMarker }, column) => {
      const x = column * (tileWidth + gap)
      const tile = svg("g", { class: "pdf-guitar-frame", "data-frame-label": name, transform: `translate(${x} ${y})` })
      const caption = (text: string, baseline: number, fontSize: number) => label(ctx, text, tileWidth / 2, baseline, {
        size: fontSize * size, font: "Poppins, system-ui, sans-serif", anchor: "middle", maxWidth: tileWidth,
      })
      if (diagram) {
        const image = diagram.cloneNode(true) as SVGSVGElement
        const { width: viewWidth, height: viewHeight } = image.viewBox.baseVal
        const diagramHeight = tileWidth * viewHeight / viewWidth
        image.setAttribute("width", String(tileWidth))
        image.setAttribute("height", String(diagramHeight))
        image.removeAttribute("style")
        tile.append(image)
        if (bassMarker) tile.append(caption(bassMarker, diagramHeight + 8 * size, 8))
        rowHeight = Math.max(rowHeight, diagramHeight + (bassMarker ? 10 * size : 0))
      } else {
        tile.append(caption(name, 27 * size, 10), caption("No shape", 41 * size, 8))
        rowHeight = Math.max(rowHeight, 48 * size)
      }
      group.append(tile)
    })
    y += rowHeight + gap
  }
  const height = y + gap
  const scale = Math.min(1, maxHeight / height)
  return { group, height: height * scale, scale }
}

function compose(
  source: SVGSVGElement, layout: LayoutResult, paper: Paper, title: string, copyright: string,
  allowScaling: boolean, guitarFrameSize: number, guitarFrames?: GuitarFrameArtwork[],
): PdfPages | string {
  const { width, height, margin } = paper
  const contentWidth = width - margin * 2
  const musicBottom = height - margin * 2 - FOOTER_HEIGHT
  const ctx = document.createElement("canvas").getContext("2d")!
  const header = source.querySelector<SVGGElement>(".chart-header")
  const titleRow = header
    ? fitRow(header, inkBounds(header, ctx), Number(source.dataset.headerHeight), 0, contentWidth, false)
    : null
  const titleHeight = titleRow?.height ?? 0
  const strip = guitarFrames?.length
    ? frameStrip(guitarFrames, guitarFrameSize, contentWidth, Math.max(0, (musicBottom - titleHeight) / 2), ctx)
    : null
  if (strip?.scale === 0) return "The guitar frames do not fit on this page. Try taller paper or smaller margins."

  const rows = Array.from(source.querySelectorAll<SVGGElement>(".chart-body > .chart-line"), (node, index) => {
    const line = layout.lines[index]
    return fitRow(node, inkBounds(node, ctx), line.height, line.y, contentWidth, line.elements[0]?.type === "section-header")
  })
  const pageFitScaled = rows.some((row) => row.scale < 1)
  if (!allowScaling && pageFitScaled) {
    return "Some notation is too wide at full size. Try wider paper, smaller margins, or a fixed bar count with Allow scaling."
  }
  const scales = rows.map((row, index) => row.scale * (layout.lines[index].transform?.scale ?? 1))
  if (scales.some((scale) => scale < MIN_SCALE)) {
    return "Some notation would be too small to read. Try fewer bars per line, wider paper or shorter annotations."
  }

  // Keep a section mark with its first line. Use each row's measured and
  // scaled height, and keep the original gaps between rows within a page.
  const groups: Row[][] = []
  for (let i = 0; i < rows.length; i++) {
    groups.push(rows[i].sectionHeader && rows[i + 1] ? [rows[i], rows[++i]] : [rows[i]])
  }
  const placement: { row: Row; y: number }[][] = [[]]
  let cursor = titleHeight + (strip?.height ?? 0)
  let previous: Row | undefined
  const gapBefore = (row: Row, prev?: Row) =>
    prev ? Math.max(0, row.top - prev.top - prev.height / prev.scale) : 0
  for (const group of groups) {
    const [first, second] = group
    const groupHeight = first.height + (second ? gapBefore(second, first) + second.height : 0)
    let y = cursor + gapBefore(first, previous)
    if (y + groupHeight > musicBottom) {
      placement.push([])
      y = FOLLOWING_HEADER
      if (y + groupHeight > musicBottom) {
        return "A line is too tall for this page. Try taller paper, smaller margins or smaller notation."
      }
    }
    for (const [index, row] of group.entries()) {
      if (index > 0) y += gapBefore(row, first)
      placement.at(-1)!.push({ row, y })
      y += row.height
    }
    cursor = y
    previous = group.at(-1)
  }

  const artwork = placement.map((page, index) => {
    const root = svg("svg", {
      class: "pdf-page-artwork", width, height, viewBox: `0 0 ${width} ${height}`,
      style: "color:#000;background:#fff",
    })
    root.append(svg("rect", { width, height, fill: "#fff" }))
    const content = svg("g", { transform: `translate(${margin} ${margin})` })
    root.append(content)
    const body = svg("g", { class: "pdf-page-body" })
    if (index === 0) {
      if (titleRow) appendRow(content, titleRow, 0)
      if (strip) {
        strip.group.setAttribute("transform", `translate(0 ${titleHeight}) scale(${strip.scale})`)
        content.append(strip.group)
      }
    } else {
      content.append(
        label(ctx, `${index + 1} / ${placement.length}`, 1, 12, { size: 10, font: "sans-serif", maxWidth: 64 }),
        label(ctx, title, contentWidth - 1, 12, { size: 11, font: "PetalumaScript, serif", maxWidth: contentWidth - 72, anchor: "end" }),
      )
    }
    for (const { row, y } of page) appendRow(body, row, y)
    content.append(body)
    if (copyright) {
      content.append(label(ctx, copyright, contentWidth / 2, musicBottom + 16, {
        size: 9, font: "sans-serif", maxWidth: contentWidth - 108, anchor: "middle",
      }))
    }
    return root
  })
  return { ...paper, artwork, scaled: scales.some((scale) => scale < 1) }
}
