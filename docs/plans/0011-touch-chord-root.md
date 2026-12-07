# 0011 — Commit root edits on the existing touch keypad

- **Depends on:** none. Start from current main after #12.
- **Owns:** `src/components/chord-chart/TouchControls.tsx` and the focused
  mobile checks in `scripts/check-editor-browser.mjs`, plus own handoffs.
- **Approach:** distinguish edits to a written chord from drafting an empty,
  inherited or N.C. slot. Reuse the existing root, quality and store pathways.
  Do not change playback files. See the [spec](../specs/0011-touch-chord-root.md).
- **Verify:** Node 22.23.5, plain npm ci, `npm run check && npm run check:docs && node scripts/check-pwa.mjs && npm test`, and the existing local browser
  runner with a new 390×844 regression for root and accidental edits. Avoid
  live data. Report exact source hash, state and Undo steps.
