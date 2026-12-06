# 0009 — Fix the editor UI audit findings

Status: approved by the operator's request to apply fixes and retest.

## Goal

Make the existing editor usable at the audited sizes without replacing its
lead-sheet design. Measure the fixes on a local production build of the PR head.

## Acceptance criteria

1. At 1280×800, 1366×768, and 1440×900, neither the document nor the toolbar
   overflows horizontally. Sign in and playback settings remain reachable.
   Any actions moved out of the toolbar remain discoverable and usable.
2. At 390×844, select a beat on the populated sample and reach the root and
   quality controls without first scrolling past properties. Enter Cmaj7,
   then undo. The selected beat's properties remain reachable.
3. The narrow toolbar menu has an accessible name, exposes its expanded state,
   and has a target of at least 44×44 CSS px. Key, Tempo, Title, and Composer
   have associated labels. Open New Chart through the menu, dismiss it with
   Escape, and check that focus returns to a visible, usable control. Confirm
   Continue without saving still opens an Untitled score.
4. Active Piano and Bass text reaches at least 4.5:1 contrast in light and
   dark themes. New Chart and PDF dialogs follow the editor theme, including
   when rendered in a portal. The score's paper appearance stays independent.
5. Last-bar Add/Remove controls are fully within the 390px viewport. Use them
   on the sample and observe the expected bar count.
6. The PDF implementation is absent from the cold editor load. Report initial
   JS bytes from the built output and measured load, and verify that PDF
   preview and unsigned local download still work on demand.

## Out of scope

Production or staging release, credentials, live account and Directus writes,
dependency upgrades, playback rewrites, and unrelated Library changes. This is
a browser regression check, not full WCAG or physical device certification.

## Baseline

At main `8407a25`, toolbar content measured 1,406px and clipped Sign in at
1280/1366. At 390px, chord entry sat below about 1,194px of inner scroll and
bar controls extended to x=401. New Chart returned focus to BODY and ignored
dark mode. The white-on-red active state was 4.29:1. The initial editor chunk
was 969,504 minified bytes and 350,123 encoded bytes. GBrain: `projects/chordee`.

## Retest target

The operator requested at least 80%. Re-score the same five dimensions at
0–4 points each: accessibility, performance, theming, responsive design, and
implementation integrity. The target is at least 16/20 on the exact candidate,
up from 11/20. Use the same [Impeccable audit rubric](https://github.com/pbakaus/impeccable/blob/main/.agent/skills/impeccable/reference/audit.md),
source scan, populated chart, and viewport sizes. Record a reason for each
score and any residual limits. A clean source scan does not establish a
passing browser score. Continue fixing observed regressions until the target
is met. This is a scored review of the sampled editor, not full conformance.

## Round 2 · 95% target

The operator authorized a second pass on draft PR #11. The current score is
17/20. Aim for at least 19/20 with the same rubric and populated sample.
Preserve the performance, theming and responsive gains while improving
accessibility and implementation integrity.

- Finish accessible names for the remaining editor property fields. Add and
  Remove Bar must be reachable by Tab, announced with the affected section,
  operable with Enter and Space, and large enough for touch without covering
  chart interaction. Keep the non-editor export and read-only views free of
  editable bar controls. Closing PDF returns focus to its desktop opener or
  the visible mobile menu trigger without moving focus to a hidden button.
- Keep PDF code and extra fonts out of service-worker installation. After one
  successful online export, prove that a fresh offline reload of the populated
  chart can export a PDF with the expected notation appearance. A first-time
  offline attempt must fail clearly, preserve edits and support retry.
- Add a repeatable browser check for bar controls, property labels, PDF focus
  and the online-to-offline export workflow. Use local fixtures, not a real
  account. Run the existing type, docs, PWA and unit checks as well as the
  existing viewport replay. Preserve the earlier measured cold-load gains.
- Keep the existing draft PR. No main push, merge, deployment, live account
  write, or package or workflow upgrade.

### Round 2 · New Chart on a tailnet HTTP preview

The phone user reported that Continue without saving leaves New Chart open
on the Tailscale HTTP preview. Reproduce on a non-secure HTTP origin where
`crypto.randomUUID` is unavailable. Continue without saving must close the
dialog and open an editable Untitled chart without a download. Export
current chart (JSON) must produce one JSON backup and then open Untitled.
Keep the document ID a random v4 UUID and preserve the existing API and
secure-context behavior. Run both branches of the dialog against a populated
sample rather than a blank starting chart.

### Mobile chord quality after entry

On the phone preview, once a chord is entered, choosing a different quality
must update that same beat without asking for the root again. In the report
the chord is Dbmaj7b9. Tapping m7 should produce Dbm7b9, keeping the root,
flat, extension, and any bass in the selected slot. Changing quality must
be one undoable edit. Tapping the active quality must not add an undo entry.
An empty or inherited slot still requires a root before its first chord is
written. Keep the current new-root entry behavior and read-only rules.
