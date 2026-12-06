# Handoff: 0009 — Chordee editor 95% audit pass

- **Type:** dispatch · **Date:** 2026-12-07
- **Spec:** [Editor UI audit fixes](../specs/0009-editor-ui-audit-fixes.md), round 2
- **Plan:** [Editor UI audit fixes](../plans/0009-editor-ui-audit-fixes.md), round 2
- **Application base:** `969c3b30e5f1601d90d8701e78571667ae125b2b`
- **PR:** [#11](https://github.com/pepperhorn/chordee/pull/11) · **Remote feature branch:** `orch/0009-editor-ui-audit-fixes`
- **Local preview:** port 5293
- **Status:** open

## Goal

Close the remaining named accessibility and offline PDF gaps and hand back
a single exact head for the lead to retest against the original Impeccable
rubric. Aim for 19/20. Do not assign a point for untested behavior.

## Scope and proof

Use the round 2 spec and plan. Work in T3's assigned worktree from the
pinned application head on a distinct local branch. Reuse draft PR #11 by
fast-forwarding its remote feature branch. Keep the lead planning and ledger
commits off the application branch. Do not push main, deploy, use credentials,
or write to any live service.

Use Node 22.23.5, plain npm ci and the repository verify block. The browser
check must use the populated chart, exercise accepted key and pointer
actions and demonstrate a valid PDF after a fresh offline reload. Supply the
runnable check and evidence for each criterion in a round 2 return handoff.
Keep the first-install path free of the optional export downloads.

## Context and known gotchas

GBrain: `projects/chordee`. The first pass improved 11/20 to 17/20. The retest
report is at `/tmp/chordee-impeccable-retest.noPPJv/chordee-ui-retest.md`.
At 320×568 and 375×667, Tools should never cover the open Editor menu.
The current SVG chart has image semantics. Adding a nested button role
alone may not expose its controls to assistive technology. The exporter
currently catches individual font failures, so a PDF file existing is not
proof of preserved glyphs. Active theme colors and printed paper colors
must stay independent.

## Receiver ack

Pending.
