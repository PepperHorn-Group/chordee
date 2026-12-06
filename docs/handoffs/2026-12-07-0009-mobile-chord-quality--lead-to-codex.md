# 0009 — Make existing chord quality editable on touch

- **Date:** 2026-12-07 · **Type:** dispatch
- **PR:** [#11](https://github.com/pepperhorn/chordee/pull/11)
- **Pinned app base:** `4f027e3773532f7b9ca78ccb23cb2b0e90ee2c66`
- **Spec and plan:** [0009 spec](../specs/0009-editor-ui-audit-fixes.md) and
  [plan](../plans/0009-editor-ui-audit-fixes.md), mobile quality sections

The phone screenshot shows an entered Dbmaj7b9. The same failure is visible
in Chromium at 390×844 on the dev build with the existing sample's Cm7:
once a root draft is empty, each quality button is disabled even for a
selected chord. Preserve a direct quality change to the existing chord.
A replacement root entry remains explicit. Do not turn inherited or N.C.
slots into written chords merely by pressing quality.

Own TouchControls and the focused browser regression. Verify with Node
22.23.5, the existing check, docs, PWA and unit tests, and the optional local
six-viewport browser runner. Use no credentials or external service. Push a
fast-forward only to the existing draft #11 branch. No main, no merge, no
deployment, no changes to the active port 5290 checkout.

GBrain context: `projects/chordee`.
