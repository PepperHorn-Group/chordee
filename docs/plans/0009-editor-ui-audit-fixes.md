# 0009 — Editor UI audit fixes

Spec: [Editor UI audit fixes](../specs/0009-editor-ui-audit-fixes.md)

## Task 0009

- **Depends on:** none.
- **Owns:** `src/components/chord-chart/{Toolbar,MobileBar,TouchControls,PropertiesPanel,ChartContainer,ChartSVG,ChordChartEditor,ChordInput,NewScoreDialog}.tsx`, `src/components/export/PdfExportDialog.tsx`, `src/components/ui/dialog.tsx`, `src/styles/globals.css`, and focused tests next to those files. Also owns `astro.config.mjs` and `scripts/check-pwa.mjs` only to prevent optional PDF JavaScript from downloading on worker install and to verify the existing cache and routing rules. Owns the task's acknowledgement and return handoff.
- **Acceptance:** all six criteria in the linked spec, together in one draft PR.
- **Verify:** Node 22.23.5, plain `npm ci`, then `npm run check && npm run check:docs && node scripts/check-pwa.mjs && npm test`. Test the built editor with the sample chart at the exact viewports in the spec. Repeat the same pass on the final PR head before merge consideration.
- **Approach:** provide a compact toolbar for constrained widths, keep mobile chord entry ahead of selection details, associate labels and retain focus after dialogs, preserve theme inheritance across portals, give bar actions usable space, and load the PDF dialog or heavy exporter only on demand. A fresh offline install need not offer first-time PDF export. Preserve the rest of the offline editor. Make unavailable export recoverable, and prefer reusing the fetched PDF assets offline after first successful online use if that fits the existing worker. Preserve keyboard shortcuts, edit and read-only rules, and the score's styling. The inline chord input may autofocus on a user-selected beat, but must not steal focus from toolbar controls on a layout change. Use existing components and tokens.

## Round 2 · accessibility and offline PDF

- **Depends on:** PR #11 head `969c3b30e5f1601d90d8701e78571667ae125b2b`.
- **Owns:** `src/components/chord-chart/{ChartSVG,ChartContainer,PropertiesPanel,Toolbar,MobileBar}.tsx`, `src/components/export/PdfExportDialog.tsx`, `src/lib/pdfExport.ts`, `src/styles/globals.css`, `astro.config.mjs`, `scripts/check-pwa.mjs`, and adjacent focused tests or a new `scripts/check-editor-browser.mjs` and its runner instructions. Request additional paths only if needed.
- **Acceptance:** the round 2 spec. Keep accessible bar editing semantics
  outside the chart's image semantics. Preserve the score's notation and
  support all existing open and edit transitions. The round also owns a
  focused Tab handling change in `src/lib/useKeyboardNavigation.ts` so chart
  navigation does not trap focus or intercept tabbing between controls.
- **Proof:** run the normal verify block, then browser checks against a local
  production build with an installed worker and isolated storage. For offline
  PDF, show that the required font bytes come from cache and compare the
  rendered pages against an online export of the same chart. Use a pinned
  optional browser runner if needed without changing the application package
  manifest, lockfile, or CI. Record exact-head evidence and test commands.
- **Landing:** push as a fast-forward to the existing feature branch only.
  The local lead records remain off remote main.

### Round 2 scope clarification · HTTP New Chart

Also owns `src/lib/utils.ts` and `src/lib/utils.test.ts`, plus the existing
round 2 browser proof, to remove New Chart's hard dependency on the
secure-context-only UUID API. Use the browser's secure random bytes if the
native UUID function is unavailable. Keep cloud and Library flows unchanged.
Prove the missing-native-API path explicitly without removing or replacing
the browser's secure randomness.

### Pre-merge mobile quality correction

PR #11 at `4f027e3773532f7b9ca78ccb23cb2b0e90ee2c66` is held for the user
report. Own only `src/components/chord-chart/TouchControls.tsx` and a focused
case in `scripts/check-editor-browser.mjs`, plus the task handoffs. At mobile
size, enter Dbmaj7b9, tap m7 without touching the root, expect Dbm7b9, then
Undo and check Dbmaj7b9. Assert button enabled state on an existing chord,
disabled state without a chosen root on an otherwise empty slot, and active
quality state after the edit. Preserve the round 2 checks and push only to
the existing draft branch for fresh exact-head review.
