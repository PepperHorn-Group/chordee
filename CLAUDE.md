<!-- ph-orch:begin v14 — managed by orch-init -->
@AGENTS.md

## Claude-specific notes

- **As lead**, read `docs/LEAD.md` before anything else. Use the `orch-dispatch` and `orch-sweep` skills. Ask the human questions with AskUserQuestion, but only decisions that are theirs. Do read-only research (repos, packages, GBrain, docs) without asking first (LEAD.md §Autonomy). Dispatch through T3 `delegate_task`, not the native Agent tool, because native subagents can't target Codex or apply T3 model options. Native subagents are fine for read-only research. Never use them to edit code in the main checkout.
- **Mybuddy relays (lead).** Follow LEAD.md §Mybuddy relays to verify a relay before treating it as the human's decision.
- **Swarms (lead).** Use `orch-swarm` only when the human requests or agrees to swarm an item, or the item's autonomy level is `e2e` and the skill's criteria hold.
- **Specs**: grill with `orch-grill`, then write with `orch-spec`. In a spec session (its own worktree on a `spec/` branch), you are the spec author, not the lead.
- **Hooks** guard the main checkout: `lead-guard` denies edits outside the lead's paths (and pushes of code commits), `lead-post` flags code that a shell command changed or committed, and `lead-stop` blocks the configured lead harness while ledger rows or open PRs need it. As lead, a block means act on what it lists (dispatch, review, merge, close, or set Waiting on to `human: <why>`). A spec author follows `orch-spec` instead. Don't argue with it or work around it.
- **As implementer or reviewer**, your brief is the handoff doc whose path you were given, not this conversation. The `.claude/agents/orch-implementer.md` and `orch-reviewer.md` definitions encode the same rules for native use. You don't read the ledger or `LEAD.md`, and you don't call GBrain.
- Don't poll async tasks. The completion notification wakes this thread.
<!-- ph-orch:end -->

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Chord Charts v2 ("chordee2") — a chord chart editor rebuilt with [chenglou/pretext](https://github.com/chenglou/pretext) as the layout engine. Replaces CSS-driven layout from v1 ([pepperhorn/chordcharts](https://github.com/pepperhorn/chordcharts)) with a measure-then-render pipeline: all positioning is pre-computed before any rendering occurs.

## Stack

- **Framework**: Astro 7 + React 19
- **State**: Zustand (with undo/redo middleware)
- **Validation**: Zod
- **Layout engine**: `@chenglou/pretext` — text measurement and line breaking
- **Chart rendering**: SVG via React components (positioned with absolute coordinates from layout engine)
- **UI chrome**: Tailwind + Radix/shadcn
- **Export**: Canvas API + pdf-lib for PDF/PNG

## Commands

```bash
npm run dev -- --host 0.0.0.0  # Start dev server (accessible on network)
npm run build                   # Production build to dist/
npm run preview                 # Preview production build
npm run check                   # Type checking
```

## Architecture

The system has three layers connected by a unidirectional data flow:

1. **Data Layer** (`src/lib/`) — Zod schemas, Zustand store, chord parser, I/O. Carried over from v1; layout-agnostic.
2. **Layout Engine** (`src/lib/layout/`) — Takes chart state + container dimensions, outputs a `LayoutResult` (absolute x,y positions for every element). Uses Pretext for text measurement and line breaking. No DOM access.
3. **Renderer** (`src/components/chord-chart/`) — SVG components placed at pre-computed positions. No CSS layout within the chart area. Interaction via hit-testing against the position map, not DOM event handlers on individual elements.

Key flow: `Store state → computeLayout() → LayoutResult → ChartSVG`

### Layout Pipeline

1. **Measure** unique chord/lyric strings via Pretext (cached)
2. **Compute beat widths** = max(chord width, lyric width, min beat width × division multiplier)
3. **Compute bar widths** = sum of beat widths + barline + padding
4. **Line break** via Pretext's `walkRichInlineLineRanges` — bars are atomic items that don't break mid-bar
5. **Justify** lines (proportional or equal distribution of remaining space)
6. **Output** `LayoutResult` with absolute coordinates

### Interaction Model

- Selection and keyboard navigation operate on the position map, not the DOM
- Chord input is a real DOM `<input>` positioned absolutely from layout coordinates (for IME/accessibility)
- Container resize only re-runs line breaking + justification (beat/bar widths are cached)

## CSS / Tailwind Convention

Always add contextual class names to elements alongside Tailwind utility classes for DOM inspector identification and test hooks:

```html
<div className="chord-group flex flex-col items-center gap-2">
<button className="btn-shuffle px-5 py-2 rounded-full ...">
```

## Dev Server

Always use `--host 0.0.0.0` when starting dev servers:

```bash
npm run dev -- --host 0.0.0.0
```

## Music Fonts

- **Default**: Petaluma SMuFL (handwritten/Real Book style) — SIL OFL, from [steinbergmedia/petaluma](https://github.com/steinbergmedia/petaluma)
- **Alternative**: Bravura SMuFL (classical engraving) — SIL OFL, from [steinbergmedia/bravura](https://github.com/steinbergmedia/bravura)
- **Additional**: Finale Maestro, Finale Jazz (SMuFL), Finale Broadway (SMuFL) — SIL OFL versions from MakeMusic
- **NOT usable**: Finale legacy fonts (Broadway Copyist TTFs, Jazz TTFs in repo) — proprietary, cannot serve on web
- Users can configure fonts per element: heading, subtitle, body, lyric, dynamic, chord

## Pretext API Notes

Pretext (`@chenglou/pretext` 1.x) has been the measure and line-break path since 0028 (PR #28). The spec's `prepareInlineFlow` / `walkInlineFlowLines` don't exist. What the engine actually calls:
- **Advances:** `prepareWithSegments` → `measureNaturalWidth` (root export) in `MeasurementCache` (`src/lib/layout/cache.ts`).
- **Multi-font runs:** `measureRich(items)` in `cache.ts` wraps `prepareRichInline` + `measureRichInlineStats` from `@chenglou/pretext/rich-inline`.
- **Bar fit / line breaking:** `src/lib/layout/barPacking.ts` (`uniformBarsPerLine`, `barsFit`) uses `prepareRichInline` + `layoutNextRichInlineLineRange`, bars as atomic items. Section-uniform bars per line and print breaking keep their old policies.
- **Whitespace:** always pass `whiteSpace: "pre-wrap"`; the default collapses spaces in lyrics.
- **Fonts:** `src/lib/layout/fontReady.ts` gates layout on chart fonts (≈1.5 s timeout, then fallback), calls `clearCache()` on each late font load and re-lays out in place.
- **Print ink:** Pretext gives the advance only. `printTextMeasurer` (`printWidths.ts`) adds the Canvas ink overhang (e.g. italic `mf`) on top.
- **Known gap:** Pretext loses kerning across segments, so kern-heavy text in non-music fonts can measure slightly narrow (13px Georgia lyric: 1.64 px). Petaluma shows no drift. Parity runners live in `scripts/layout-parity/`.

## Reference

The full architectural spec is in `CHORDCHARTS-PRETEXT-SPEC.md` — consult it for detailed type definitions, implementation phases, and open questions.
