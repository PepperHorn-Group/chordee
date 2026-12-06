# 0009 — Editor UI audit fixes

Spec: [Editor UI audit fixes](../specs/0009-editor-ui-audit-fixes.md)

## Task 0009

- **Depends on:** none.
- **Owns:** `src/components/chord-chart/{Toolbar,MobileBar,TouchControls,PropertiesPanel,ChartContainer,ChartSVG,ChordChartEditor,ChordInput,NewScoreDialog}.tsx`, `src/components/export/PdfExportDialog.tsx`, `src/components/ui/dialog.tsx`, `src/styles/globals.css`, and focused tests next to those files. Also owns `astro.config.mjs` and `scripts/check-pwa.mjs` only to prevent optional PDF JavaScript from downloading on worker install and to verify the existing cache and routing rules. Owns the task's acknowledgement and return handoff.
- **Acceptance:** all six criteria in the linked spec, together in one draft PR.
- **Verify:** Node 22.23.5, plain `npm ci`, then `npm run check && npm run check:docs && node scripts/check-pwa.mjs && npm test`. Test the built editor with the sample chart at the exact viewports in the spec. Repeat the same pass on the final PR head before merge consideration.
- **Approach:** provide a compact toolbar for constrained widths, keep mobile chord entry ahead of selection details, associate labels and retain focus after dialogs, preserve theme inheritance across portals, give bar actions usable space, and load the PDF dialog or heavy exporter only on demand. A fresh offline install need not offer first-time PDF export. Preserve the rest of the offline editor. Make unavailable export recoverable, and prefer reusing the fetched PDF assets offline after first successful online use if that fits the existing worker. Preserve keyboard shortcuts, edit and read-only rules, and the score's styling. The inline chord input may autofocus on a user-selected beat, but must not steal focus from toolbar controls on a layout change. Use existing components and tokens.
