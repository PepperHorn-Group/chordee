# Handoff 0037 — Inline guitar frames (Codex → lead)

- Date: 2026-12-13
- Type: return
- Outcome: done
- Ledger: 0037 · [Spec](../specs/0037-inline-guitar-frames.md) · [Dispatch](2026-12-13-0037-inline-guitar-frames--lead-to-codex.md)
- Branch: `orch/0037-inline-guitar-frames` · Worktree: `/home/shaun/.t3/worktrees/chordee/t3-70178056-9ebd096a32227e99`
- Base: `ebf1a6e`, with the same app and scripts as 0038 merge `a90c79b)
- Receiver acknowledgement: `fa469cf` · Round 1 implementation: `d263247e649c7fdab63845110f60080948866428`
- PR: [#40](https://github.com/pepperhorn/chordee/pull/40) (draft)
- Preview: `http://localhost:5570`

## Goal and scope

Full and print place guitar frames above chord changes. Compact uses the shared-default strip for any active mode. Inline edits save per slot and resolve to the same shape for the renderer, guitar sampler and PDF.

The diff is limited to the dispatch and return handoffs, frame data and settings, Full and print layout and rendering, playback, PDF composition, and checks. Compact layout, `ChordSymbol.tsx`, and Chordl are outside scope.

## Proof of done

Local browser runs used Chromium 156.0.8078.4 at device scale 2. The candidate preview ran on port 5570 and the `a90c79b` comparison on 5571. [Browser measurements, MIDI and PDF hashes](/tmp/chordee-0037-proof.ZjVMXo/browser-evidence.json)

| Criterion | Result |
| --- | --- |
| AC1 | Pass. Direct Chromium comparison against `a90c79b` matched 69 layout assignments and 23,051 positions exactly across standard, whitespace and Fine Romance fixtures. April Showers' Full SVG matched the base in Off and Strip, and `cmp` confirmed both sets of downloaded PDFs were byte-identical with the export timestamp fixed. Compact's score SVG matched between Above chords and Off, and Above chords showed the strip. [Layout comparison](/tmp/chordee-0037-proof.ZjVMXo/layout-parity.txt) |
| AC2 | Pass. April Showers rendered nine frame boxes and nine primary chord symbols with the same slot IDs. Inherited slots and optional symbols received no frames. Standard and Hand-drawn artwork rendered in the screenshots below. |
| AC3 | Pass. At a 1280 px viewport and 1.0×, April Showers A packed `[4, 4]` bars. The 52 × 54 px base frame box held a 33.28 px fret grid measured between the outside strings. |
| AC4 | Pass. 45 geometry checks covered all four modes at 320, 390 and 1280 px and 0.6×, 1.0× and 1.6×, plus an inline stress chart with two changes in one beat, optional chords and a long lyric. The checker found zero frame collisions or horizontal overflow. At 320 px the stress chart wrapped the lyric and scaled one system at 1.0× and 1.6×. |
| AC5 | Pass. In Both, clicking the first G6 produced an override dot and changed only that slot. Clicking the strip advanced the default for the second G6 while preserving the first selection. Right-click and Delete cleared the override, and Undo restored it. Store tests also verified undo and redo of the mode and default. |
| AC6 | Pass on r2. Unit tests confirmed that Full + Strip and Compact + Both advance the shared default, leave slot overrides untouched, and send the strip shape's `positionToMidi` notes. Compact + Both also recovered the saved override on returning to Full. At 390 px the G6 strip advanced `1/4 → 2/4 → 3/4` with matching sampler MIDI. The existing Above chords case still advanced only the selected slot. [14 sampler checks](/tmp/chordee-0037-r2-proof.znt9X3/browser-evidence.json) |
| AC7 | Pass. Unit tests mapped legacy booleans to Strip and Off, confirmed parsing with the 0036 frame schema, and verified pruning and undo on a chord edit and bar deletion. The browser exported JSON, reloaded the app, imported it and recovered the selected G6 override and shared default. |
| AC8 | Pass. The default A4 Above chords export occupied one page and Both occupied two. The PDF preview contained all nine inline frames, matched the on-screen override's finger coordinates and showed the strip only in Both. Inspected raster output from both downloads. [Above chords PDF](/tmp/chordee-0037-proof.ZjVMXo/april-inline.pdf) · [Both PDF](/tmp/chordee-0037-proof.ZjVMXo/april-both.pdf) |
| AC9 | Pass. From the first inline frame, Tab advanced through the remaining eight in score order. Enter and Space each advanced the focused frame and sent its notes to the sampler. |
| AC10 | Pass. Node 22.23.5 passed type, doc, PWA and unit checks with 411 tests across 24 files after the round 2 orch-deslop pass. |

### April Showers screenshots

| Viewport | Standard light | Standard dark | Hand-drawn light | Hand-drawn dark |
| --- | --- | --- | --- | --- |
| 390 px | [PNG](/tmp/chordee-0037-proof.ZjVMXo/april-390-light-clean.png) | [PNG](/tmp/chordee-0037-proof.ZjVMXo/april-390-dark-clean.png) | [PNG](/tmp/chordee-0037-proof.ZjVMXo/april-390-light-handdrawn.png) | [PNG](/tmp/chordee-0037-proof.ZjVMXo/april-390-dark-handdrawn.png) |
| 1280 px | [PNG](/tmp/chordee-0037-proof.ZjVMXo/april-1280-light-clean.png) | [PNG](/tmp/chordee-0037-proof.ZjVMXo/april-1280-dark-clean.png) | [PNG](/tmp/chordee-0037-proof.ZjVMXo/april-1280-light-handdrawn.png) | [PNG](/tmp/chordee-0037-proof.ZjVMXo/april-1280-dark-handdrawn.png) |

## Verify with

```bash
export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH"
npm ci --legacy-peer-deps
npm run check && npm run check:docs && node scripts/check-pwa.mjs && npm test
npm run dev -- --host 0.0.0.0 --port 5570
```

Run [the browser checker](../../scripts/check-inline-guitar-frames.mjs) against the dev server. Set `CHORDEE_BROWSER_MODULES` to the Playwright 1.64.1 runner, and `CHORDEE_BROWSER_PROOF` to the artifact directory. Set `CHORDEE_BROWSER_URL` to override the candidate origin, which defaults to `http://localhost:5570`. For the optional PDF byte comparison, run an isolated checkout of `a90c79b` on port 5571 and set `CHORDEE_BASE_URL=http://localhost:5571`.

## Decisions made

- The lead approved adding `src/lib/useChartLayout.ts` and `src/components/export/PdfExportDialog.tsx` to pass frame settings into Full and print layout and to wait for inline artwork in the PDF.
- Right-click or Delete clears an override. On a read-only chart, frame changes stay in the open document's local UI state.
- The frame band goes above the optional row. Diagrams use the existing Chordl SVG output inside the score SVG. PDF pagination measures the engine's frame box because each nested SVG has its own coordinate system.
- Saved charts retain the legacy `enabled` boolean, so a 0036 reader can show the shared-default strip for any active mode. Inherited guitar auditions use the previous written harmony until a new chord or N.C. With frames active, playback uses slot overrides in Full with Above chords or Both and the shared default wherever the strip is the only view.

## Round 2

The review at `1fb16ea0132fadfbc4e74e06245dceb094d0542b` found that Strip and Compact replay always wrote slot selections. On that head the new 390 px browser assertion observed G6 at `1/4 → 1/4 → 1/4` with a new override on the first slot. The focused Compact unit check also played a saved F7 override while the strip showed the default.

The fix limits playback overrides to Full with Above chords or Both. Strip and Compact replay advance the harmony default. Stored overrides survive view and mode changes, and inline print still uses them. Both review suggestions were implemented. A stale override falls back to the current shared default without a marker, and the browser checker accepts candidate and base origins through environment variables.

The browser checker passed 45 geometry and 14 sampler assertions, including the failing Strip case, both inline PDF modes and byte-identical Off and Strip exports against `a90c79b`. The cleanup pass simplified frame state handling and removed unused test setup. [Round 2 browser evidence](/tmp/chordee-0037-r2-proof.znt9X3/browser-evidence.json) · [Verify output](/tmp/chordee-0037-r2-proof.znt9X3/verify.log)

## Follow-ups

The checked-in 0028/0031 snapshot command fails at the same first `dense-chords/320` coordinate on both base and candidate (1.01547 px against its older stored value). The direct comparison in AC1 establishes zero drift from current main without changing that snapshot.

Cross-model review and hosted checks are the lead's next step. Local sampler tests establish the notes sent to the audio engine.

## For GBrain

`[default:projects/chordee]` supplied 0033's oversized-bar fitting sequence and 0036's harmony-keyed frame identity. A nested frame SVG's descendants report coordinates in their own viewport. Using the engine box for PDF pagination prevents the extra page and excessive vertical gap reproduced during implementation.
