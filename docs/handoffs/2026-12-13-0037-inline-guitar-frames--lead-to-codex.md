# Handoff 0037 — PVG-style inline guitar frames (lead → codex)

- **Date:** 2026-12-13 · **Task key:** 0037 (single task) · **Branch:** `orch/0037-inline-guitar-frames` · **Port:** 5570 · **PR:** draft against `main`
- **GBrain:** `projects/chordee` (timeline 2026-12-12: the 0036 frame data model and the chordl release route)

## Goal

Implement [spec 0037](../specs/0037-inline-guitar-frames.md). The spec is the source of truth, and this doc is the plan. Start from `main` after 0038 (border, size slider and frame style) has merged. Reuse its settings and tile rendering.

## Context

- **0036 code:**
  - `src/lib/guitarFrames.ts`: harmony keys, labels, shapes, matching and MIDI
  - `src/components/chord-chart/GuitarFrameStrip.tsx`
  - `src/lib/plugins/playback/{harmony.ts,useListenMode.ts,audio-engine.ts}`
  - the `meta.guitarFrames` schema (`src/lib/schema.ts` ~204)
  - the 0036 PDF svguitar serialisation in `src/lib/pdfPages.ts`
- **Layout:** `src/lib/layout/engine.ts`.
  - Beat and chord widths are around line 857.
  - The oversized-bar path (0033) is around lines 509–580.
  - The optional row is in `src/lib/layout/optionalRow.ts`.
  - Bar fitting is in `src/lib/layout/barPacking.ts`.
  - The renderer lives in `src/components/chord-chart/`.
  - Read the CLAUDE.md Pretext notes.
- **Parity runners:** `scripts/layout-parity/`.

## Tasks

1. **Schema and store:**
   - add `mode` with the migration from `enabled`, and `slotSelections`
   - add store actions to set the mode, set or clear a slot override and set the default, all undoable
   - prune an override when its slot is deleted or its chord changes
2. **Shape resolution:** a resolver that gives the displayed shape for a slot (its override, or else the harmony default). Use it in the inline frames, playback and the PDF.
3. **Layout engine:**
   - Add a frame band and frame boxes in `LayoutResult`, only when the mode is `inline` or `both` and the view is Full or print.
   - Each beat is at least as wide as its frame.
   - Bars that are too wide follow the 0033 order.
   - Leave everything unchanged when no frames are drawn.
4. **Renderer:** draw frames in the chart SVG at the engine's coordinates.
   - Use the Standard/Hand-drawn style and the size slider from 0038.
   - Show the override marker.
   - Taps cycle the slot's override; clearing the override is your choice of gesture.
   - Make each frame reachable by keyboard.
5. **Playback:** auditions and replay cycling use the slot's resolved shape.
6. **Settings:** the 4-way Frames choice (Off / Strip / Above chords / Both) replaces the 0036 toggle. Compact shows the strip for any mode other than Off.
7. **Print and PDF:** inline frames go into the exported pages.
8. **Proof:**
   - Run the verify command.
   - Check parity with frames off and in Strip mode.
   - Run a collision checker across modes, widths and sizes (add it under `scripts/`).
   - Take screenshots and export PDFs.
   - Record the bars per line for AC3 and the base size.

## Scope

- **In:**
  - `src/lib/schema.ts`, `src/lib/store.ts`, `src/lib/guitarFrames.ts` and its tests
  - `src/lib/layout/*` (frame band and widths only)
  - the chord-chart renderer components, `GuitarFrameStrip.tsx` and the settings and toolbar component
  - `src/lib/plugins/playback/*`, and `src/lib/pdfPages.ts` / `pdfExport.ts`
  - new check scripts under `scripts/`, tests, and your own handoff files
- **Scope extension (lead, 2026-12-13):** `src/lib/useChartLayout.ts` and `src/components/export/PdfExportDialog.tsx` are in scope.
- **Out:** Compact layout (`src/lib/layout/compact.ts`, `useCompactLayout.ts`), the chord glyph rendering (`ChordSymbol.tsx`), and `~/chordl`.

## Acceptance criteria

AC1–AC10 in the spec. Record evidence for each in the return handoff, `docs/handoffs/2026-12-13-0037-inline-guitar-frames--codex-to-lead.md`.

## Verification

```
export PATH=$HOME/.nvm/versions/node/v22.23.5/bin:$PATH; npm ci --legacy-peer-deps
npm run check && npm run check:docs && node scripts/check-pwa.mjs && npm test
```
Dev server: `npm run dev -- --host 0.0.0.0 --port 5570`.

## Open questions

None. If the inline frame band can't keep 4 bars per line at 1280 px at a readable size, report the trade-off for AC3 rather than shrinking frames until they're illegible. The minimum readable size is a fret grid at least 28 px wide at 1.0×.

## Receiver ack

Acknowledged on `a90c79b`. I will add inline frames to Full and print, keep Compact on the shared-default strip, and carry each slot’s selected shape through layout, export, and guitar playback. I will verify AC1–AC10 on port 5570 and return a draft PR. No open questions at acknowledgement.
