# Handoff 0037 — Inline guitar frames (Codex → lead)

- Date: 2026-12-13
- Type: return
- Status: blocked
- Ledger: 0037 · [Spec](../specs/0037-inline-guitar-frames.md) · [Dispatch](2026-12-13-0037-inline-guitar-frames--lead-to-codex.md)
- Branch: `orch/0037-inline-guitar-frames` · Worktree: `/home/shaun/.t3/worktrees/chordee/t3-70178056-9ebd096a32227e99`
- Base: `a90c79b` · Receiver acknowledgement: `983eee8` · Preview port: 5570
- PR: pending scope clarification

## Goal

Put a guitar frame above each displayed chord change in Full and print, keep the shared-default strip in Compact, and use each slot’s resolved shape for display, playback and export.

## Scope

The dispatch owns the schema, store, frame resolver, `src/lib/layout/*`, chart renderer and settings, playback, PDF libraries, checks and both handoffs. It excludes Compact layout, chord glyph rendering and the Chordl repository. The branch contains only the two handoffs.

## Open question

Blocked: Can the implementer also own `src/lib/useChartLayout.ts` and `src/components/export/PdfExportDialog.tsx` for 0037, limited to wiring the frame size into Full and print layout and synchronizing PDF composition with inline artwork and strip mode?

- [Editor layout entry point](../../src/components/chord-chart/ChartContainer.tsx#L168) and [PDF layout entry point](../../src/components/export/PdfExportDialog.tsx#L150) both use [the shared layout hook](../../src/lib/useChartLayout.ts#L168). The hook constructs the engine configuration and needs the per-device frame size so the engine reserves the right width and height for both views.
- [PDF composition](../../src/components/export/PdfExportDialog.tsx#L162) waits for the strip based on the old `enabled` flag. It needs separate gates for the strip and inline SVG artwork so Above chords exports inline frames alone and Both exports both. The page builder clones the source SVG at composition time.

## Proof of done

| Criterion | Evidence |
| --- | --- |
| AC1 | Pending implementation. Compare Off, Strip and Compact with `a90c79b` using layout parity and controlled PDF exports. |
| AC2 | Pending implementation. Count primary chord frames and capture 390/1280 px screenshots in both themes and Hand-drawn. |
| AC3 | Pending implementation. Measure A-section packing and fret-grid width at 1280 px and 1.0×. |
| AC4 | Pending implementation. Measure browser geometry and scroll widths at 320/390/1280 px and 0.6/1.0/1.6×. |
| AC5 | Pending implementation. Exercise inline override, strip default, clear and undo. |
| AC6 | Pending implementation. Compare default, override and replay MIDI in unit and browser sampler tests. |
| AC7 | Pending implementation. Check legacy parsing, save/reload and deletion or chord-change pruning. |
| AC8 | Pending PDF ownership and implementation. Verify and attach Above chords and Both PDFs. |
| AC9 | Pending implementation. Check Tab order and Enter/Space cycling. |
| AC10 | Pending implementation. Run the verify chain, apply orch-deslop and rerun verification. |

## Verify with

```bash
export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH"
npm ci --legacy-peer-deps
npm run check && npm run check:docs && node scripts/check-pwa.mjs && npm test
npm run dev -- --host 0.0.0.0 --port 5570
```

## Context

GBrain `[default:projects/chordee]` records the 0033 oversized-bar fitting sequence and the 0036 harmony-keyed frame identity. No implementation decisions were made.
