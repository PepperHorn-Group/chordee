# WIP Ledger

> Single writer: the **lead**, on the main branch only. Implementers report status through their return handoff.
> Status: proposed · specced · planned · dispatched · in-review · changes-requested · ready · merged · closed · blocked · parked
> Waiting on: `child <taskId>` · `review <taskId>` · `ci` · `human: <why>` · `lead: <next action>`. Set it on every status change. A row needs the lead when it starts with `lead`, or when it's empty and Status is dispatched, in-review, changes-requested, ready, or merged. The lead's Stop hook won't let the lead end its turn while any row needs it.
> Autonomy: `gated` · `item` · `e2e`, the level the human set for the item. Empty means `gated`, and quick items are always `gated`. See `LEAD.md`, Autonomy.
> GBrain: the Log line that closes a row ends with `GBrain: <slugs>`, `GBrain: none` (nothing worth keeping) or `GBrain: pending` (unreachable, still to write back).
> Type: normal items have a spec and plan. Quick items have the title prefix `[quick]` (no spec or plan, a short handoff). PRs adopted by `orch-sweep` have the prefix `[pr]`.

Next ID: 0040

## Active

| K | Title | Status | Waiting on | Autonomy | Owner (provider/model) | Branch | PR | Worktree | T3 task/thread | Spec | Plan | Latest handoff | Updated |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|

## Done / closed

| K | Title | PR | Merged | Notes |
|---|---|---|---|---|
| 0039 | [quick] Move from npm to pnpm | https://github.com/PepperHorn-Group/chordee/pull/41 | 2026-12-31 | https://github.com/PepperHorn-Group/chordee/pull/41 merged; candidate: VERIFY_CMD (npm form), pnpm run check, check:docs + check-pwa, pnpm test, docker build; main: same at ab36030c0a8063a333ab8c118e96c5904d3bdf7a; deploy finished, 35 precached URLs 200, editor hydrates; still pending: none (service worker install failure predates this, S52); VERIFY_CMD and WORKTREE_SETUP now pnpm only; kept: none |
| 0037 | PVG-style guitar frames above each chord change (per-occurrence shapes, Full + print; Frames mode Off/Strip/Above/Both) | [#40](https://github.com/pepperhorn/chordee/pull/40) | `8f8afd1` | Operator chose per-occurrence shapes, Full + print. Merged under "merge anything green". r1 asked for changes: Strip-mode replay wrote hidden slot overrides. [r2 approved](https://github.com/pepperhorn/chordee/pull/40#pullrequestreview-6314992179) and green at `81ce06d`. Scope extended to useChartLayout and PdfExportDialog. April Showers fits 4 bars per line at 1280 px with a 33 px grid. Off/Strip have zero layout drift and byte-identical PDFs. Merged-main verify passed (411 tests). |
| 0038 | [quick] Guitar frames: borderless tiles, size slider (0.6–1.6×), Standard/Hand-drawn switch (per device) | [#39](https://github.com/pepperhorn/chordee/pull/39) | `a90c79b` | Operator requested it. Merged under "merge anything green". r1 (claude-sonnet-5-5) approved and green at `7115be5`. Dark tiles keep their fill for readability. Merged-main verify passed (404 tests). Review nits: a test for each settings render site, snapping stored size to the 0.05 step. |
| 0036 | Guitar frame strip (chordl mini frames, tap to cycle, playback matches) | [#38](https://github.com/pepperhorn/chordee/pull/38) | `2f37dbd` | Operator requested it. Merged under "merge anything green". r1 (claude-sonnet-5-5) approved and green at `9f7656d`. Needed chordl-react 0.6.0, released by pushing tag `chordl-react@0.6.0` (OIDC release workflow). Frames-off parity: 159 cases match, PDF byte-identical. Merged-main verify passed (404 tests). |
| 0035 | [quick] Stacked slash chords | [#37](https://github.com/pepperhorn/chordee/pull/37) | `02064fd` | Operator approved it. Merged under "merge anything green". [r1 approved](https://github.com/pepperhorn/chordee/pull/37#pullrequestreview-6309675117) and green at `38a71d4`. Slash chords are 20–34% narrower. Merged-main verify passed (388 tests). |
| 0034 | Compact size slider (Auto-fit 4 bars per line) | [#36](https://github.com/pepperhorn/chordee/pull/36) | `7dff06e` | Operator requested it and chose Auto-fit 4 (per device). Merged under "merge anything green". [r2 approved](https://github.com/pepperhorn/chordee/pull/36#pullrequestreview-6309647557) and green at `61cabfa`. Merged-main verify passed (385 tests). |
| 0033 | [quick] Oversized Auto bar overlaps chords (S40) | [#35](https://github.com/pepperhorn/chordee/pull/35) | `c59dd7f` | Operator chose "Scale that line" and set the "never scroll" rule. Merged under "merge anything green". [r1 approved](https://github.com/pepperhorn/chordee/pull/35#pullrequestreview-6308731785) and green at `ec6df31`. Merged-main verify passed (380 tests). |
| 0025 | Bracketed optional chord changes | [#34](https://github.com/pepperhorn/chordee/pull/34) | `437e485` | Merged under the operator's "merge anything green". [r3 approved](https://github.com/pepperhorn/chordee/pull/34#pullrequestreview-6296525430) and green at `aae8b07` after two change rounds (off-bar placement and squeeze; edge clipping and tier order). Merged-main verify passed (374 tests). |
| 0032 | [quick] Dynamic input iOS focus zoom | [#33](https://github.com/pepperhorn/chordee/pull/33) | `8239005` | Merged under the operator's "merge anything green". [r2 approved](https://github.com/pepperhorn/chordee/pull/33#pullrequestreview-6295889162) and green at `6071b2c`. Merged-main verify passed (349 tests). Not checked on a physical iPhone. |
| 0031 | Bars per line: honour explicit counts, opinionated auto | [#32](https://github.com/pepperhorn/chordee/pull/32) | `8e45717` | Operator approved. [r2 approved](https://github.com/pepperhorn/chordee/pull/32#pullrequestreview-6295002982) and green at `eb1673b`. Pretext drives all packing. Explicit counts scale uniformly; zoom multiplies on top. Print parity zero drift, PDFs byte-identical. Merged-main verify passed (349 tests). No Safari or iPhone check. |
| 0029 | Mid-chart key signature changes | [#30](https://github.com/pepperhorn/chordee/pull/30) | `78fbe2c` | Operator approved. [r2 approved](https://github.com/pepperhorn/chordee/pull/30#pullrequestreview-6294448496) and green at `4ef8254`. Key signature only; spelling, Nashville and playback stay on `meta.key`. Merged-main verify passed (345 tests). No live-share, Safari or device check. |
| 0030 | [quick] Compact digit gap after root | [#31](https://github.com/pepperhorn/chordee/pull/31) | `f7ad30c` | Operator approved. [Approved](https://github.com/pepperhorn/chordee/pull/31#pullrequestreview-6294170578) and green at `b466f66`. Also gives Stock symbols a 60% suffix. Merged-main verify passed (345 tests). |
| 0027 | Mobile compact view | [#29](https://github.com/pepperhorn/chordee/pull/29) | `f42a229` | Operator approved. [r3 approved](https://github.com/pepperhorn/chordee/pull/29#pullrequestreview-6291262436) and green at `8590b19`, after 3 review rounds. Merged-main Node 22 type, docs, PWA and 311 tests passed. Full/print parity 69/69 zero drift; PDFs byte-identical. Mid-chart key changes deferred to 0029. No real-phone, Safari or physical Wake Lock check. |
| 0028 | Route layout through Pretext | [#28](https://github.com/pepperhorn/chordee/pull/28) | `0b3e462` | [Approved](https://github.com/pepperhorn/chordee/pull/28#pullrequestreview-6289645082) and green at `d54d69d`. Pretext 1.0.0 now measures and breaks lines. 63/63 parity snapshots exact, layout +3.8% warm / +14.3% cold. Merged-main Node 22 type, docs, PWA and 291 tests passed. AC5/AC6 last run on `0d3c582`; no real-phone, Safari or Firefox check. |
| 0026 | Engrave long rhythm notes, rests, and ties | [#27](https://github.com/pepperhorn/chordee/pull/27) | `5d7d94eaad0d3e7c2d24ca811061b5db78925a3a` | [Approved](https://github.com/pepperhorn/chordee/pull/27#pullrequestreview-6273807823) and green at `1d3459a`. Merged app and scripts match the reviewed head. Fresh Node 22 type, docs, PWA and 282 tests passed. Actual April Showers JSON and downloaded PDF checked on the identical reviewed tree. No live or physical device verification. |
| 0024 | Set note durations on offbeat subdivisions | [#26](https://github.com/pepperhorn/chordee/pull/26) | `84b08a123c36d8abe02d0003713b83774154f1c5` | [Approved](https://github.com/pepperhorn/chordee/pull/26#pullrequestreview-6269582894) and green at `963327c`. Merged app and scripts match the Chromium- and PDF-tested head. Fresh Node 22 type, docs, PWA and 266 tests passed. Older builds can drop the optional duration on re-save. No deployment or physical device verified. |
| 0020 | Mobile speaker replay with same-harmony voicing cycle | [#25](https://github.com/pepperhorn/chordee/pull/25) | `a46fda8b0d8a0e02c58cff8aa4994423b6a8fabd` | [Approved](https://github.com/pepperhorn/chordee/pull/25#pullrequestreview-6269211958) and green at `c99cf76`. Merged app/scripts match the independently browser-tested head. Clean Node 22 checks and 250 tests pass on main. Verify used sampler MIDI, not physical audio. |
| 0021 | Mobile extension spelling and availability | [#22](https://github.com/pepperhorn/chordee/pull/22) | `335bda504f724d670f8996d6931dd42abb712f55` | [Approved](https://github.com/pepperhorn/chordee/pull/22#pullrequestreview-6258385513) and CI green at `3991d12`. Merged production source and scripts match the browser-tested head. Fresh Node 22 install, type, docs, PWA and 245 tests passed. No physical audio, device or production proof. |
| 0023 | Connect slash stems through beams | [#24](https://github.com/pepperhorn/chordee/pull/24) | `ab39701d12391842d117729980dedc2642645899` | [Approved](https://github.com/pepperhorn/chordee/pull/24#pullrequestreview-6257852343) and green at `51e4f2c`. The merged beam replay passed at 100% and 200% and in an actual PDF with the new page compositor. Physical printing was not checked. |
| 0019 | Match mobile beat navigation chevrons | [#21](https://github.com/pepperhorn/chordee/pull/21) | `30406df7416fde44284a1adf51bfdbd3aa682199` | [Approved](https://github.com/pepperhorn/chordee/pull/21#pullrequestreview-6257922463) and green at `afc9ef7`. Combined main passed the full shared Chromium suite, including navigation and PDF. The one historical Listen test locator is tracked in the 0021 integration. |
| 0018 | Re-audition after chord extension edits | [#20](https://github.com/pepperhorn/chordee/pull/20) | `4533aa51e671f2b212b76f230115a96f2d8fa812` | [Approved](https://github.com/pepperhorn/chordee/pull/20#pullrequestreview-6257947791) and green at `d807420`. Focused sampler replay passed on combined main after aligning the historical Next locator in a scratch copy. #22 will update the test locator. Physical audio was not checked. |
| 0022 | PDF page fit and optional scaling | [#23](https://github.com/pepperhorn/chordee/pull/23) | `245d7236554a2fb8c6b4f9cd45652c47208e6bf3` | [Approved](https://github.com/pepperhorn/chordee/pull/23#pullrequestreview-6257827686) and CI green on `7d4b68b`. Merged app and scripts match the reviewed head. Fresh Node 22 install, type check, docs, PWA and 187 tests passed; the identical app tree passed focused and shared Chromium. Physical printing, production and live sign-in were not verified. |
| 0016 | Extended and suspended chord notation | [#19](https://github.com/pepperhorn/chordee/pull/19) | `1ad0ef8f4cb7e1e247c8734b781cf17f1a9af64` | [Approved](https://github.com/pepperhorn/chordee/pull/19#pullrequestreview-6255604238) and green at `19afe2dd`. Natural/altered 11/13 rules, 7sus/9sus, and legacy sus9 notes verified. Fresh Node, docs, PWA, all 187 tests and the combined six-viewport Chromium suite passed on merged main with #18. No physical device or acoustic proof. |
| 0017 | Don’t repeat the boxed rehearsal mark | [#18](https://github.com/pepperhorn/chordee/pull/18) | `f14a3392dfa79f2b65aa82195ca7ee5618251239` | [Approved](https://github.com/pepperhorn/chordee/pull/18#pullrequestreview-6255448270) and green at `e23c8df9`. Browser replay confirmed a single boxed mark and preserved distinct names and selection. Reviewed app files match the merge; fresh Node, docs, PWA and 152 tests passed. |
| 0015 | Clarify mobile quality keys and compatible chord partials | [#17](https://github.com/pepperhorn/chordee/pull/17) | `041b0b62fec477feee38c91c07694315f1a9af64` | Approved and green at `bb8d6d14`. Merged app and tests match the reviewed head. Fresh Node 22 install, type check, docs, PWA and all 152 tests passed. Six-viewport Chromium suite passed on the identical reviewed app and test files. Physical phone keyboards remain unverified. |
| 0014 | Type or tap chords in the mobile editor | [#16](https://github.com/pepperhorn/chordee/pull/16) | `e93674ed9a604b71f040607a56f9539f03291350` | Approved and green at `2667c912`. Both review blockers fixed. Fresh merged-main Node checks, all 118 tests, and mobile-entry replay at 320/375/390px passed. The dock did not focus text on score selection or keypad Next. Physical phone keyboards remain unverified. |
| 0013 | Petaluma keypad accidentals | [#15](https://github.com/pepperhorn/chordee/pull/15) | `9ef21db73fda9fcadec33502b4592a989ea100f4` | Reviewed `df3db2f` and hosted verify green. The mobile and compact keypad share the score’s glyphs. Merged application and tester files match the reviewed head. Fresh Node 22 install, typecheck, docs, PWA, and all 80 tests passed. |
| 0012 | Include upper extensions in chord playback | [#13](https://github.com/pepperhorn/chordee/pull/13) | `46b9a41e6a5f5853b568e9234e42163a330e91e9` | Exact head `29e7e64` approved and green. Verified written tensions on piano and guitar and removed the duplicate Bass-off note in fitted voicings. Fresh merged-main checks passed all 80 tests. |
| 0011 | Edit root and accidentals of a written chord | [#14](https://github.com/pepperhorn/chordee/pull/14) | `63bc77bc6eee7abd1ea18bdf9c2c2536b9c90520` | Exact head `5ceca07` approved and green. Mobile root and accidental edits preserve other chord data and are undoable. |
| 0010 | HTTP-safe Library and imported chart IDs | [#12](https://github.com/pepperhorn/chordee/pull/12) | `35c1d77dd343bac0fe54ce275f5f872e15953f49` | Exact head `e3fc234` independently approved and CI green. Plain-HTTP browser replay verified editable sample copies and missing-ID import. Fresh merged-main verification passed all 49 tests. |
| 0009 | Editor UI audit fixes | [#11](https://github.com/pepperhorn/chordee/pull/11) | `59a1be239344fe450378cd744062c6656b39ed43` | Final head `5e0a006` independently approved and green. Same-rubric editor retest 19/20, including six viewport sizes, in-place touch quality edits, HTTP New Chart, and offline PDF. Fresh merged-main verification passed all 43 tests. |
| 0008 | Publish Chordee workflow setup | [#10](https://github.com/pepperhorn/chordee/pull/10) | `14dc23932f43a6e740baf25ea3190bfe1a4b3801` | Exact head `5698e61` independently approved and hosted verify green. Docs and agent configuration only. |
| 0006 | Reliable Library sharing and forks | [#9](https://github.com/pepperhorn/chordee/pull/9) | `8062515415ca1dd8bff797068e5253a2690dad40` | Exact head `8c7c8fc` independently approved and hosted verify green. Clean merged-main build and 41 Vitest tests passed. Live Directus grants/response and browser UX unverified. |
| 0002 | Consolidate chord entry behavior | [#2](https://github.com/pepperhorn/chordee/pull/2) | `f7298f4acff07fbd587276f8db28d9ace9d8f7dc` | Final head `685bd13` exact-approved and hosted verify green. Fresh merged-main checks passed including 12 tests. |
| 0003 | Enforce read-only document access | [#3](https://github.com/pepperhorn/chordee/pull/3) | `f7298f4acff07fbd587276f8db28d9ace9d8f7dc` via #2 | Corrected head `79be7f6` approved and green, folded into #2 at `685bd13`. No standalone release. |
| 0004 | Atomic document opens and editable New Score | [#4](https://github.com/pepperhorn/chordee/pull/4) | `f7298f4acff07fbd587276f8db28d9ace9d8f7dc` via #3 and #2 | Top layer `48fd409` approved and green; regression verifies edit and undo from a new score after a read-only share. |
| 0005 | PWA registration and docs fallback | [#7](https://github.com/pepperhorn/chordee/pull/7) | `bd7c6bda61db1466d44d1727c86911fcf71b1f14` | Combined `525854b` approved and hosted verify green. Fresh merged-main PWA worker and docs artifacts passed. Browser/device proof not run. |
| 0007 | Astro 7.4.14 upgrade | [#8](https://github.com/pepperhorn/chordee/pull/8) | `bd7c6bda61db1466d44d1727c86911fcf71b1f14` via #7 | #8 first merged into #7 at `86ab2d6`. Fresh merged-main plain Node 22 npm ci, version, typecheck, 7 docs and PWA artifacts passed. Docker/Nginx smoke on the identical prior tree. No test script at this head. |
| 0001 | Astro docs and PR verification | [#1](https://github.com/pepperhorn/chordee/pull/1) | `d0d8116a2f09e84c562a287a0cb15ed801adef47` | Reviewed head `6a1ec56` and hosted verify green. Fresh Node 22 install, check and all seven docs article links passed on merged main. No package test script on this head. |

## Suggestions

> Lead-curated ideas: next steps, improvements, code efficiencies, stack changes, risks. Each needs evidence (file:line, a measurement, or a link). Status: `new` · `accepted → NNNN` · `declined: <why>` · `done`. Keep declined rows so they aren't suggested again. A PR mentioned here isn't tracked: only the PR column of Active or Done rows counts.

| S | Kind | Suggestion | Evidence | Effort (S/M/L) | Value | Source | Status |
|---|---|---|---|---|---|---|---|
| S01 | Workflow | Make a clean Node 22 install, type check, test, and build the PR baseline. Migrate the docs collection or remove the unused public routes. | `package.json:8`, `Dockerfile:5`, `src/content.config.ts:3`, `src/pages/docs/[slug].astro:15`, [verification baseline](../verification.md) | M | Checks catch failures a successful deploy build does not | Repo review at 0738c9b | done |
| S02 | Correctness | Make owned share creation confirm visibility and give Library users an actual revoke action. Add failure-path fixtures. | `src/lib/cloudShare.ts:66`, `src/lib/cloudShare.ts:154`, `src/components/share/ShareDialog.tsx:155`, `src/lib/library/userLibraryPlugin.ts:53` | M | Reliable link creation and revocation | Repo review at 0738c9b | done |
| S03 | Correctness | Fork only the payload fetched for the selected Community chart. Do not use the current editor chart as a fallback. | `src/components/library/Library.tsx:228`, `src/lib/library/publicLibraryPlugin.ts:109` | S | Avoid saving the wrong chart | Repo review at 0738c9b | done |
| S04 | Correctness | Wire up and test the generated PWA manifest and service worker, or remove the unused integration if installability is not needed. | `src/layouts/Layout.astro:12`, `astro.config.mjs:9` | M | Make installability intentional and testable | Repo review at 0738c9b | done |
| S05 | Privacy | Replace Community author email with a public display label and distinguish a failed catalogue request from an empty catalogue. | `src/lib/library/publicLibraryPlugin.ts:18`, `src/lib/library/publicLibraryPlugin.ts:40` | S/M | Avoid exposing account email or masking permission failures | Repo review at 0738c9b | done |
| S06 | Correctness | Suppress repeat Library actions while a save or fork is in progress. | `src/components/library/Library.tsx` action handler; #9 review | S | Prevent a double-click from creating two copies | PR #9 review | new |
| S07 | Test coverage | Add component coverage for the unavailable and empty states and the post-revoke refresh. | `src/components/library/Library.tsx`; #9 fixture tests cover the plugins, not rendered behavior | M | Verify what an owner actually sees | PR #9 review | new |
| S08 | Rendering | Remove reserved editor bar-action spacing from browser print layout. | PR #11 review reproduced a gap after each section in Ctrl+P; PDF export is unaffected. | S/M | Keeps browser print as compact as exported PDF | PR #11 review | new |
| S09 | Compatibility | Share the HTTP-safe chart UUID helper with factory Library and missing-ID parsing. | `src/lib/library/factoryLibraryPlugin.ts` and `src/lib/schema.ts` still use the secure-context UUID API. | S | Avoids the same failure in other plain HTTP preview journeys | PR #11 review | done → 0010 |
| S10 | Stack | Route layout measurement and line breaking through Pretext, as the rebuild intended. No commit has ever imported it: the initial commit `3b50fb5` (2026-04-08) shipped a Canvas `measureText` fallback with a TODO, and the engine has always broken lines with its own greedy loop. `^0.0.4` pins 0.0.4, which has no `rich-inline`. Pretext 1.0.0 exports `./rich-inline`. | `src/lib/layout/cache.ts:31` TODO (unchanged since `3b50fb5`); `src/lib/layout/engine.ts:273` `breakIntoLines`; `git log -S prepareWithSegments` finds only `3b50fb5`; `npm view @chenglou/pretext` shows 1.0.0 | M | Delivers the rebuild's core premise; segment-aware measurement for stacked compact chords | 0027 mockup review | done → 0028 |
| S10 | Playback | Prevent the extra low root from retriggering a fitted guitar note with Bass off. | PR #13 fixes the duplicate MIDI 48 on C13 and adds a sampler regression. | S | Removes a duplicate bass attack in written voicings | Browser audit | done → 0012 |
| S11 | Playback | Resolve B-sharp as the proper C pitch in the note resolver. | Browser keypad can write B# but sends no sampler notes. The same issue exists before PR #13. | S | Play valid enharmonic spellings | Browser audit | done → 0020 |
| S12 | Rendering | Keep the opening meter inside the narrow chart. | On a fresh 390px score, the 4/4 glyph bounds start at x=-1.30 CSS px in an unscrolled chart. | S/M | Avoids left-edge clipping | Browser audit | new |
| S13 | Test coverage | Add a small, credential-free mobile editor browser smoke job to PR CI. | `.github/workflows/ci.yml:21-25` omits the manual browser runner in `scripts/check-editor-browser.md`. | M | Catches visual and interaction regressions before merge | Scan 2026-12-08 | new |
| S14 | Compatibility | Consider using the shared chart ID generator for Cloud and Community forks. | `src/lib/cloudShare.ts:316` still calls `crypto.randomUUID()` before the request. `src/lib/chartId.ts` already supports plain HTTP previews. | S | Lets signed-in testers exercise fork paths on HTTP | Scan 2026-12-08 | new |
| S15 | Dependencies | Confirm the runtime layout does not use Pretext before updating docs or dropping it. | `package.json:19` and `astro.config.mjs:62` include Pretext, while `src/lib/layout/cache.ts:35` measures text with Canvas. | S/M | Keeps layout documentation and dependencies accurate | Scan 2026-12-08 | new |
| S16 | Rendering | Test whether a late notation font leaves stale layout widths. | `src/lib/useChartLayout.ts` can run before fonts load, and `src/lib/layout/cache.ts:23-38` caches the first measured widths. No browser reproduction yet. | M | Prevents unreliable wrapping on cold or slow loads if reproduced | Scan 2026-12-08 | new |
| S17 | Chord entry | Avoid an extra Undo step when typed aliases resolve to the same chord. | PR #16 review notes `Cmin` over `Cm` in `applyRawChordEntry`. Code-read only. | S/M | Keeps history meaningful across text-entry surfaces | PR #16 review | new |
| S18 | Notation | Preserve the written Nashville degree's accidental when projecting keypad state. | PR #16 review notes `#4` in C can light G + flat because of `nashvilleToChord` key preference. | M | Pressed keys match written enharmonic spelling | PR #16 review | new |
| S19 | Chord entry | Accept numeric text edits when Chords view is already showing a number-only chord. | `MobileChordEntry.tsx`; PR #16 review found displayed `4m7` can be edited to `4m9` via keypad but not by typing. | S/M | Text and keypad agree across notation modes | PR #16 review | new |
| S20 | Notation | Define whether re-entry from N.C. preserves the hidden notation representation. | PR #16 review saw A minor re-entered in Chords as `6m` on a formerly numeric beat. Harmony and Undo are correct. | S/M | Keeps visible spelling predictable | PR #16 review | new |
| S21 | Test tooling | Split mobile browser fixtures into their own module. | `scripts/check-editor-browser.mjs` reached 1497 lines on PR #16. | M | Makes browser coverage easier to maintain without weakening it | PR #16 review | new |
| S22 | Notation | Preserve harmony when ambiguous panel chord spellings are retyped. | PR #17 review notes `F` with `#9` formats as `F#9` and parses as F♯ ninth; see `src/lib/utils.ts:117-124`. Predates #17. | M | Avoids a chord change when editing the displayed text | PR #17 review | new |
| S23 | Export | Keep sections and measures in PDF when selected in the editor. | 0017 and 0016 browser proof reproduced selected-header and selected-measure removal; `stripSelectionArtifacts` matches the selected wrapper in `src/lib/pdfExport.ts`. | S/M | PDF output no longer depends on editor selection | 0017 return handoff | done → 0022 |
| S24 | Playback | Keep alternate voicings inside the written harmony. Skip incompatible library presets and vary register/inversion instead. | F7 guitar + bass on click 5 sends guitar `[57,63,67,71,74]` plus bass 41, with B as a tritone and no C. Four of ten presets add notes. 564 of 1,800 sampled voicings on each instrument add unwritten pitches. Reproduces on main and #20. See `src/lib/voicings/variants.ts` and `src/lib/voicings/library.ts:178`. | M | A replay changes voicing without silently changing harmony | Operator F7 report and sampler audit | done → 0020 |
| S25 | Export | Wrap unusually long PDF headings at a readable size. | [#23 review](https://github.com/pepperhorn/chordee/pull/23#pullrequestreview-6257827686) measured 17% at about 136 characters and a 216-character case reaching past the margin. Ordinary 56-character title regression is fixed. | M | Keeps extreme headings legible and within margins | 0022 review | new |
| S26 | Rendering | Place marcato outside the stacked beams. | [#24 review](https://github.com/pepperhorn/chordee/pull/24#pullrequestreview-6257852343) saw overlap on base and candidate in `BeamedSlashGroup.tsx`. The stem fix did not move it. | S | Avoids overlapping articulation glyphs | 0023 review | new |
| S27 | Notation | Keep the family key lit for written 11 and 13 chords. | [#22 review](https://github.com/pepperhorn/chordee/pull/22#pullrequestreview-6258385513) saw the minor key unlit on `Abm13#11`; older upper-degree shapes already had the same gap. | S/M | Builder controls reflect the actual harmony | 0021 review | new |
| S28 | Rhythm | Use the current bar's meter for digit-key subdivision validation. | [#26 review](https://github.com/pepperhorn/chordee/pull/26#pullrequestreview-6269582894) found the shortcut reads the section meter instead of the bar override. This predates #26. | S/M | Shortcuts respect local meter changes | 0024 review | new |
| S29 | Rhythm | Engrave long holds, cross-bar ties and duration-specific rests. | The imported April Showers ending produces four slash marks for a whole-note G6 in the score component, a fixed tie arc that misses the next bar, and three eighth-rest glyphs for three beats of silence. See `src/lib/layout/engine.ts:472`, `src/components/chord-chart/BeatSlotGroup.tsx:200` and `src/components/chord-chart/Slash.tsx:124`. | M | The editor and PDF show the written rhythm without moving chord onsets | Operator screenshot and local SVG reproduction | done → 0026 |
| S30 | Test coverage | Query offbeat tie assertions across the score. | `scripts/check-offbeat-durations.mjs:108` counts ties inside beat groups, but ties now render at line level. | S | Keeps the no-tie assertion meaningful | [0026 review](https://github.com/pepperhorn/chordee/pull/27#pullrequestreview-6273807823) | new |
| S31 | Rhythm | Curve ties above stem-down notes. | `src/components/chord-chart/SlashTie.tsx` uses a fixed below-note tie height. | S/M | More conventional engraving | [0026 review](https://github.com/pepperhorn/chordee/pull/27#pullrequestreview-6273807823) | new |
| S32 | Rhythm | Handle a whole-rest division whose continuation beats also carry rest flags, if emitted by the importer. | `src/lib/slashRhythm.ts:115` accepts flagged continuations for half rests only. | S/M | Avoids four quarter-rest glyphs for one whole rest | [0026 review](https://github.com/pepperhorn/chordee/pull/27#pullrequestreview-6273807823) | new |
| S33 | Schema | Support mid-chart key changes: a per-section or per-bar key override in the chart schema, key picker, import/share parsing, and the key signature drawn at the change in Full, Compact and print. | Charts store one key (`meta.key`); `SectionSchema`/`MeasureSchema` have no key field and the parser drops ad hoc ones (`src/lib/schema.ts`; 0027 return handoff parser probe at `a8d1788`). | M | Real charts modulate; Compact's "key sig again at key change" rule needs it | 0027 blocker | accepted → 0029 |
| S34 | Compact | Use the 0.12 em digit gap when a Compact suffix starts with a digit right after the root (`C7`). | `src/lib/chordCompact.ts:94` applies the 0.04 em root gap; `C7` nearly touches with a Bravura + Georgia override at 360 px. | S | Legible dominant sevenths under font overrides | [0027 r3](https://github.com/pepperhorn/chordee/pull/29#pullrequestreview-6291262436) | accepted → 0030 |
| S35 | Fonts | Replace `public/fonts/BravuraText.woff2`, whose cmap Chromium rejects, and drop the Compact fallback workaround. | `src/lib/layout/compact.ts:88` | S | Removes a workaround; Bravura text glyphs render natively | [0027 r3](https://github.com/pepperhorn/chordee/pull/29#pullrequestreview-6291262436) | new |
| S36 | Tests | Add a natural (`♮`) chord to the Compact browser fixture so U+ED61 is covered with real metrics. | `src/lib/layout/parity/compactFixtures.ts:137`; only a stub-metric unit test covers it. | S | Closes a coverage gap | [0027 r3](https://github.com/pepperhorn/chordee/pull/29#pullrequestreview-6291262436) | new |
| S37 | Compact | When Compact falls back from 4 bars per line, fix the packing: no 1-bar opening line, balanced rows (B section came out 3/2/3), and no ink collision between two chords in a bar (`Am7b5D7` touching). | Operator phone screenshots of Autumn Leaves, Compact + Stock, 2026-12-11; `packCompactBars` in `src/lib/layout/barPacking.ts`, fit in `src/lib/layout/compact.ts` | S/M | Fallback rows obey spec AC4 and the balancing rule | Operator testing | accepted → 0031 |
| S38 | Layout | Full on screen: a section header can sit left of its first barline when the line opens with a time signature in a changed key. | [0029 r2](https://github.com/pepperhorn/chordee/pull/30#pullrequestreview-6294448496) | S | Header aligned with its first bar | [0029 r2](https://github.com/pepperhorn/chordee/pull/30#pullrequestreview-6294448496) | accepted → 0031 |
| S39 | Layout | Mid-line time-signature changes on screen overlap the previous bar's last slash (pre-existing). | [0029 r2](https://github.com/pepperhorn/chordee/pull/30#pullrequestreview-6294448496) | S | Clean meter changes | [0029 r2](https://github.com/pepperhorn/chordee/pull/30#pullrequestreview-6294448496) | accepted → 0031 |
| S40 | Layout | An oversized bar in Full Auto (one that can't fit alone) still overlaps chords, as on `main`, and about 7 px worse in the dense fixture. Give it a measured row, or wrap its lyric. | [0031 r2](https://github.com/pepperhorn/chordee/pull/32#pullrequestreview-6295002982) | S/M | No chord overlap on extreme bars | [0031 r2](https://github.com/pepperhorn/chordee/pull/32#pullrequestreview-6295002982) | accepted → 0033 |
| S41 | Mobile | The dynamic-marking input is 12 px, so iOS Safari zooms the page on focus. Keep the computed size at 16 px or more, as 0031 did for ChordInput. | [0031 r2](https://github.com/pepperhorn/chordee/pull/32#pullrequestreview-6295002982) | S | No iOS focus zoom | [0031 r2](https://github.com/pepperhorn/chordee/pull/32#pullrequestreview-6295002982) | accepted → 0032 |
| S42 | Layout | Optional row: edge windows are computed at 0.75×, so one edge-aligned symbol condenses its whole tier even when there is free space. Compute `centerMin`/`centerMax` from the actual scale. | `src/lib/layout/optionalRow.ts:119-126`; visible on the AC2 Compact 360 top tier | S | Optional chords at full width where space allows | [0025 r3](https://github.com/pepperhorn/chordee/pull/34#pullrequestreview-6296525430) | new |
| S43 | Rendering | Optional onset guide is shallow and reads as an underline. Use a short tick or hook at the anchor. | `src/components/chord-chart/OptionalChordRow.tsx:27-31` | S | Guides read as pointers | [0025 r3](https://github.com/pepperhorn/chordee/pull/34#pullrequestreview-6296525430) | new |
| S44 | Layout | An optional symbol wider than the whole system is dropped silently (only an SVG `<desc>`). Show a truncated placeholder. | `src/lib/layout/optionalRow.ts:169-171` | S | No silent data loss | [0025 r3](https://github.com/pepperhorn/chordee/pull/34#pullrequestreview-6296525430) | new |
| S45 | Layout | Operator rule "never scroll" (2026-12-12): 0031's zoom above the fit scale (for example 150% with a fixed count) still scrolls sideways. Reflow, or cap the zoom at the fit width, so the chart never scrolls horizontally. | [0031 r2 suggestion 2](https://github.com/pepperhorn/chordee/pull/32#pullrequestreview-6295002982); `src/components/chord-chart/ChartContainer.tsx:161` | S/M | Enforces the operator's no-scroll rule | Operator, 2026-12-12 | new |
| S46 | Layout | Chord ink collisions at large global sizes (`lg` and above) in Full Auto. At `lg`/412 px, 0035 cut them from 10 to 4 (`C#7/G#|G#dim` 0.41 px, `Am7/D|D13b9` 0.5 px, plus two non-slash pairs). The cause is the 0.75× chord-scale floor. | [0035 r1](https://github.com/pepperhorn/chordee/pull/37#pullrequestreview-6309675117) | S/M | No chord collisions at any size setting | Operator screenshot; 0035 r1 | new |
| S47 | Rendering | Optional row: `F#dim` draws as a broken glyph (`F#▪m`) and the group is jammed at the right edge (April Showers A bar 8, Full). | Operator screenshot, 2026-12-12 | S | Correct dim glyph in the optional row | Operator | new |
| S48 | Print | The print preview's Nashville row overlaps chords on lines without slash chords (pre-existing on base). | [0035 r1](https://github.com/pepperhorn/chordee/pull/37#pullrequestreview-6309675117) | S | Clean Nashville print | 0035 r1 | new |
| S49 | risk | With frames on and guitar, selecting an empty slot auditions the inherited chord (behaviour change, not recorded as a decision) | PR #38 r1 review | S | M | review 0036 r1 | new |
| S50 | improvement | Stale guitar-frame selections never pruned; ship with every save | PR #38 r1 review; src/lib/guitarFrames.ts | S | L | review 0036 r1 | new |
| S51 | risk | Workbox chordl chunk exclusion relies on a fragile path match | PR #38 r1 review; astro.config.mjs | S | M | review 0036 r1 | new |
| S52 | Correctness | Offline and install are broken on chordee.app: the service worker never activates. nginx redirects precached `/docs/<article>` URLs to an `http://` address, which the browser blocks as mixed content. Add `absolute_redirect off;` and check a live install. | `nginx.conf:30`; headless Chromium on the live site, 2026-12-31: worker goes `installing` then is dropped, `mixed-content` on `/docs/amiga-business-os/` | S | The installed app and offline editing work again | 0039 review and lead check | new |
| S53 | Workflow | Stop rebuilding the live site for docs-only pushes: set Coolify Watch Paths to skip `docs/**`, `.claude/**`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` and `.ph-orch.json`, after checking what the build reads. | Coolify `watch_paths` is unset; ledger commits `5ad78a7` and `f855065` each triggered a production deploy on 2026-12-31 | S | Fewer production deploys | 0039 lead check | new |

Last health scan: 2026-12-08

## Cleanup

> Real but rare findings that reviews deferred, one row each. ID: `<PR>/<finding>`, e.g. `42/R1a-2`. Deferred: how many cleanup runs didn't reach it. Status: `open` · `fixed` · `no longer applies` · `accepted risk`. See `LEAD.md`, Ledger rules.

| ID | Module | Finding | Evidence | PR | Date | Deferred | Status |
|---|---|---|---|---|---|---|---|

## Log

- 2026-12-31 0039 ready→closed — https://github.com/PepperHorn-Group/chordee/pull/41 merged; candidate: VERIFY_CMD (npm form), pnpm run check, check:docs + check-pwa, pnpm test, docker build; main: same at ab36030c0a8063a333ab8c118e96c5904d3bdf7a; deploy finished, 35 precached URLs 200, editor hydrates; still pending: none (service worker install failure predates this, S52); VERIFY_CMD and WORKTREE_SETUP now pnpm only; kept: none. GBrain: gotchas/pnpm-move-astro-static-pwa
- 2026-12-31 0039 — gate allowed at 1b226bdb97e22ddeacd0f485883ac0bcf5eb3036, human approval in thread
- 2026-12-31 0039 in-review→ready — gate human at 1b226bdb97e22ddeacd0f485883ac0bcf5eb3036, would be human: stage-shadow, protected-subsystem, protected-path, deploys-unknown, checks-pending (skipped Proof)
- 2026-12-31 0039 — review: round=1 seat=a coverage=full, thread thread:delegated-task:command%3Amcp%3Ab3685b53-ae84-49c1-a2bd-cfa52d9a129d%3Adelegate-task%3A0039-review-r1-a, Anthropic, sha=1b226bdb97e22ddeacd0f485883ac0bcf5eb3036, https://github.com/PepperHorn-Group/chordee/pull/41#pullrequestreview-6570205780
- 2026-12-31 0039 dispatched→in-review — 1b226bdb97e22ddeacd0f485883ac0bcf5eb3036, local branch orch/0039-pnpm, 0 assumed; standard review node:delegated-task:command%3Amcp%3Ab3685b53-ae84-49c1-a2bd-cfa52d9a129d%3Adelegate-task%3A0039-review-r1-a, thread thread:delegated-task:command%3Amcp%3Ab3685b53-ae84-49c1-a2bd-cfa52d9a129d%3Adelegate-task%3A0039-review-r1-a, claude-sonnet-5-6, Anthropic; worktree /home/shaun/.t3/worktrees/chordee/t3-7e92ea30-6e6f9f6b4fe1dae3, started on t3/0039-review-r1
- 2026-12-31 0039 — pr: https://github.com/PepperHorn-Group/chordee/pull/41
- 2026-12-31 0039 — node:delegated-task:command%3Amcp%3Af4d684c2-3ff8-4048-92ab-c5eefff87141%3Adelegate-task%3A0039-impl-r1, thread thread:delegated-task:command%3Amcp%3Af4d684c2-3ff8-4048-92ab-c5eefff87141%3Adelegate-task%3A0039-impl-r1, gpt-6.2-sol, OpenAI; worktree /home/shaun/.t3/worktrees/chordee/t3-ee4260d3-29613b8ff9c2b1e6, started on t3/0039-pnpm-move
- 2026-12-12 0035 merged and closed: r1 approved at `38a71d4`, CI green, squashed as `02064fd` on top of 0034. Merged-main verify passed (388 tests). Reviewer reproduced the operator's `C#7/D` collision at global size `lg`/412 px, and 0035 fixes that pair. The remaining collisions at large sizes are folded into S46; S48 logged.
- 2026-12-12 0034 merged and closed: r2 approved at `61cabfa`, CI green, squashed as `7dff06e`. Merged-main verify passed (385 tests). PR #37 (0035) is still mergeable after it.
- 2026-12-12 0034 fix returned at `61cabfa`: fits when rows = ceil(n/4); the 16/6/10-bar tests fail on `ac46ce2` and pass on the fix; origin/main merged; 385 tests. Review r2 delegated to claudeAgent/claude-sonnet-5-5 (high).
- 2026-12-12 0034 review r1 [changes requested](https://github.com/pepperhorn/chordee/pull/36#pullrequestreview-6309587870) at `ac46ce2`: Auto falls to the 0.6× floor when a section isn't a multiple of 4 bars (the fit check required exact 4-bar rows). Lead decision: a section fits when its row count equals ceil(n/4). Implementer resumed with tests for 6- and 10-bar sections.
- 2026-12-12 0035 returned at `38a71d4` (PR #37): text-only stacked slash chords in Full, Compact (both styles), the optional row and PDF; target chords 20.03–33.68% narrower in Petaluma; 383 tests; PDFs without slash chords byte-identical. The operator's collision didn't reproduce at 390 px on base, so the reviewer will try 412 px. Review r1 delegated to claudeAgent/claude-sonnet-5-5 (high).
- 2026-12-12 0034 returned at `ac46ce2` (PR #36): *Ain't Misbehavin'* packs 4 per row at 390 and 412 px in both styles; 383 tests; PDFs byte-identical. AC2 conflicted, because my spec wrongly assumed Autumn Leaves packs 4 at 390 px on `main` (it packs 3+3+2). Lead amended AC2 to require parity only where `main` already packs 4 (412 px).
- 2026-12-12 Operator: "Go for stacked slash chords". 0035 dispatched as a quick item (text runs only, no SVG path; Full, print, Compact and the optional row; files kept disjoint from 0034). S46 and S47 logged from the operator's screenshot.
- 2026-12-12 0034 specced and dispatched. The operator asked for a Compact size slider and chose its default: Auto-fit 4, floor 0.6×, remembered per device. Source: *Ain't Misbehavin'* packed 3 bars per line in Compact at about 410 px.
- 2026-12-12 0033 merged and closed: r1 approved at `ec6df31`, CI green, squashed as `c59dd7f`. Merged-main verify passed (380 tests). Reviewer note: Full Auto zoom below 100% now uses CSS `zoom`, which removes the leftover horizontal scroll at 80% (in line with "never scroll"). Not checked: input placement at zoom below 100% on desktop.
- 2026-12-12 0033 returned done at `ec6df31`: at 320 px the oversized systems scale uniformly to 0.887–0.897×; at 390 px chords condense with no scaling; taps land on the right slot, aligned within 2 px, at 16 px or more; 380 tests; PDFs byte-identical. Review r1 delegated to claudeAgent/claude-sonnet-5-5 (high).
- 2026-12-12 Operator chose "Scale that line" for 0033: when 0.75× can't fit, the oversized bar's system scales uniformly. Operator rule: "Never scroll", so the chart never scrolls sideways. Answers handoff committed and implementer resumed. S45 logged, because 0031's zoom above the fit scale still scrolls.
- 2026-12-11 0033 returned blocked (docs-only draft PR #35 at `e7e6669`). At 320 px the dense bar needs 247.28 px of beat space at 0.75× but has 220.80 px, so it would need 0.619×. At 390 px it fits (290.80 px available). Asked the human to choose the width policy.
- 2026-12-11 0033 dispatched as a quick item to codex/gpt-6.2-sol (high). Lead decisions in the handoff, for the oversized Auto bar's row on screen only: wrap the lyric via Pretext, then use min-width distribution, then condense chords to no less than 0.75×; otherwise report blocked. Print, explicit counts and Compact are unchanged.
- 2026-12-11 0025 merged and closed: r3 approved at `aae8b07`, CI green, squashed as `437e485`. Merged-main verify passed (374 tests). r3's non-blocking polish items are logged as S42–S44. 0033 is unblocked and set to proposed, for the lead to spec.
- 2026-12-11 0025 fix 2 returned at `aae8b07`: edge-aligned symbols with onset guides, top-down tiers, group-coherent tiers; the edge and export regressions fail on `8365501` and pass on the fix; the long chord exports at Auto/4/5/6; 374 tests, 90 parity cases exact. Review r3 (final round) delegated to claudeAgent/claude-sonnet-5-5 (high).
- 2026-12-11 0025 review r2 [changes requested](https://github.com/pepperhorn/chordee/pull/34#pullrequestreview-6296274009) at `8365501`: the r1 fixes hold, but symbols are clipped at the chart edges (up to 26.6 px, and this can block PDF export), and stacked tiers read bottom-up. Lead decisions: chart edges take priority over the beat window (align the symbol to the edge, keep the onset guide); tier 0 is the top line; assign tiers per group so bracket partners share a line. Implementer resumed. The next review (r3) is the last round before the cap.
- 2026-12-11 0025 fix returned at `8365501`: tiered optional row, symbols anchored to their own beat, 0.75× squeeze floor; dense regressions fail on `92c0820` and pass on the fix; 371 tests, 90 parity cases exact. Review r2 delegated to claudeAgent/claude-sonnet-5-5 (high).
- 2026-12-11 0025 review r1 [changes requested](https://github.com/pepperhorn/chordee/pull/34#pullrequestreview-6296024754) at `92c0820`: when space is tight, optional chords are drawn over the wrong bar and squeezed to as little as 0.21×. Lead decision, within the spec's "height, never width" rule: stack colliding symbols in extra tiers of the optional row, keep each one anchored to its own beat, and hold squeeze to at least 0.75×. Implementer resumed with dense-fixture tests required.
- 2026-12-11 0025 returned done at `92c0820` (PR #34): optional groups in Full, Compact, print and PDF; 366 tests, browser checks, 90 parity cases; PDFs without groups byte-identical to main. Review r1 delegated to claudeAgent/claude-sonnet-5-5 (high).
- 2026-12-11 0032 merged and closed: r2 approved at `6071b2c`, CI green, squashed as `8239005` per "merge anything green". Merged-main verify passed (349 tests). Reviewer note: the fixed `w-20` input width shows only a few characters at 48 px (non-blocking).
- 2026-12-11 0032 fix returned at `6071b2c`: input box sizes from the font (58 px at 2X-Large), aligned, 16 px floor kept, 349 tests. Review r2 delegated to claudeAgent/claude-sonnet-5-5 (high).
- 2026-12-11 Operator standing instruction for this session: "Merge anything green". It covers PRs with an approve verdict at the current head and all checks passing, regardless of size. It applies to 0032 (#33) and 0025 once green; still merge only at the reviewed SHA.

- 2026-12-11 0032 review r1 [changes requested](https://github.com/pepperhorn/chordee/pull/33#pullrequestreview-6295773199) at `58194df`: the fixed `h-6` clips the scaled font at 2X-Large sizes. Implementer resumed with a large-size regression required.

- 2026-12-11 0032 returned done at `58194df`: dynamic input computes 16 px (12 px reproduced on base), aligned within 0.02 px at both scales, Enter/Escape unchanged, 349 tests. Review r1 delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-11 0031 merged and closed — operator approved ("Merge 31", read as item 0031 / PR #32); squashed `eb1673b` as `8e45717`. Merged-main verify passed (349 tests). Operator said "go for the rest": 0025 dispatched; S41 dispatched as quick item 0032 (DynamicInput.tsx carved out of 0025's ownership); S40 queued as 0033 behind 0025.

- 2026-12-11 0031 review r2 [approved](https://github.com/pepperhorn/chordee/pull/32#pullrequestreview-6295002982) at `eb1673bbe65eedf6059f9b92756af4f279cc19b9`; CI green. Non-blocking items logged as S40 and S41. The PR body is stale (old head and figures). Waiting on operator merge approval.

- 2026-12-11 0031 r1 fixes pushed at `eb1673b`: the oversized bar stays on its own row with no page overflow; fixed-count Zoom In works; inputs compute to 16 px. Autumn Leaves Auto at 390 px is unchanged (A 2+2+2+2, B 3+2+3). 349 tests, 30 print cases zero drift, PDFs byte-identical. Review r2 delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-11 0031 review r1 [changes requested](https://github.com/pepperhorn/chordee/pull/32#pullrequestreview-6294855143) at `2deeaa3`: one oversized bar in Full Auto widens every row and the chart scrolls sideways (main doesn't). Reviewer confirmed Pretext drives all packing and that A at 390 px genuinely can't fit 3. Lead also took three suggestions:
  - Zoom multiplies the fit scale for explicit counts.
  - The screen fit drops the never-drawn `barGap`.
  - ChordInput stays at 16 px or more to avoid iOS focus zoom.
  - Implementer resumed.

- 2026-12-11 0031 returned done at `2deeaa3` (+759/−229, 22 files). Autumn Leaves at 390 px:
  - Explicit 3 gives 3+3+2 (scale 0.765) and explicit 4 gives 4+4 (scale 0.642).
  - Auto: A stays 2+2+2+2 and B goes from 2+2+2+2 to 3+2+3. 1280 px is unchanged at 4+4.
  - Six tap-to-edit checks matched under scale.
  - 30 print cases zero drift, PDFs byte-identical, and the broken print run failed as expected. 347 tests.
  - Review r1 delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-11 0025 planned: an optional `{chord, groupId}` on `BeatSlotSchema`, groups by section-scoped id, an optional row on the shared beat grid that never changes bars per line, measured through Pretext. Dispatch waits for 0031.

- 2026-12-11 0030 and 0029 merged and closed — operator approved ("Merge."). #31 squashed at `b466f66` as `f7ad30c`, then #30 at `4ef8254` as `78fbe2c`. Merged-main verify passed (345 tests). 0031 unblocked and dispatched; 0025 now follows 0031.

- 2026-12-11 0029 review r2 [approved](https://github.com/pepperhorn/chordee/pull/30#pullrequestreview-6294448496) at `4ef8254ab75193c1c8e13bc099b584135c9cd2a6`; CI green, CLEAN; no conflict with #31. Two non-blocking layout nits logged as S38/S39, to fold into 0031. Waiting on operator merge approval (schema change).

- 2026-12-11 0029 r1 fixes pushed at `4ef8254`: five regressions fail on `490d83b` and pass on the head; 326 tests; 69 parity cases zero drift; PDFs byte-identical. Review r2 delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-11 0029 review r1 [changes requested](https://github.com/pepperhorn/chordee/pull/30#pullrequestreview-6294277058) at `490d83b`: (1) time signature overlaps the key signature on a line opening with a meter change in a changed-key region; (2) a key change on a line's first bar draws after the barline instead of in the opening position; (3) a relative-key change redraws the same signature. Lead decision: "same key" means the same accidental set (spec updated). Implementer resumed.

- 2026-12-11 0029 returned done at `490d83b`: AC1–AC6 pass locally, 321 tests, 69 parity cases zero drift, sample PDFs byte-identical, broken fixture failed as expected. Review r1 delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-11 0030 review r1 [approved](https://github.com/pepperhorn/chordee/pull/31#pullrequestreview-6294170578) at `b466f66fa5e1c006e2f315bfa1fd8b411186b7c2`; CI green, CLEAN. Lead applied the suggestions: 0027 spec Stock wording now gives the 60% suffix, and 0031 AC3 adds *A Fine Romance* Stock 3+4+1. Waiting on operator merge approval.

- 2026-12-11 0030 returned done at `b466f66` (+139/−21, 4 files): digit gap 0.12 em; Stock suffix at 60% of root size. 330 tests, 69/69 parity zero drift, PDFs byte-identical. At 360 px Autumn Leaves packs 3+3+2 (Compact) and 2+3+2+1 / 3+2+3 (Stock): `Bbmaj7 Ebmaj7` needs 127.5 px of ink, wider than a 3-bar share. That is input for 0031. Review r1 delegated to claudeAgent/claude-sonnet-5-5 (high). Over the 50-line auto-merge limit, so the merge needs operator approval.

- 2026-12-11 0031 specced and planned. Operator: an explicit bars-per-line choice in Full must be honoured; auto can be opinionated. Explicit N gives exact rows and a uniform screen scale-down when needed; auto targets 4 with per-line clef reserve and balanced rows; S37's Compact fallback fixes are folded in. Print unchanged. Blocked behind 0029 and 0030.

- 2026-12-11 0030 scope extended: operator found Compact+Stock draws the whole stock string at root size. Stock keeps formatChord spelling but takes Compact's size hierarchy (root letter and bass large, the rest at suffix size). Fallback packing bugs seen in the same screenshots are logged as S37, to follow 0029.

- 2026-12-11 0029 blocked at `6516651` (draft [#30](https://github.com/pepperhorn/chordee/pull/30), handoffs only): later key signatures can't be sized without the active clef scale and accidental metrics, which `src/lib/useChartLayout.ts` (unowned) resolves. Lead extended scope to that hook, with optional `LayoutConfig` fields and the opening width kept. Implementer resumed.

- 2026-12-11 0030 [quick] from S34, approved by the operator: Compact digit suffix after the root uses the 0.12 em gap. Owns `src/lib/chordCompact.ts` and its test only, disjoint from 0029.

- 2026-12-11 0029 specced, planned and dispatched as accepted S33. Delegated to codex/gpt-6.2-sol (high) from `dbc54ef`. Operator: "just the key sig" — a bar-level key change redraws the key signature only; chord spelling, Nashville and playback stay on `meta.key`.
- 2026-12-11 0025 approved by the operator ("go for 3"). Lead resolved its open questions: above-staff row only, Nashville in the optional row against `meta.key`, Markdown `[opt: …]`, older editors drop the field, endpoint and meter edit rules. Compact shows groups without changing bars per line. Blocked behind 0029 because both edit the schema, engine and renderer.
- 2026-12-11 0027 merged and closed — operator approved ("merge when ready"); squashed reviewed green `8590b19` as `f42a229`. Merged-main verify passed (311 tests).

- 2026-12-11 0027 review r3 [approved](https://github.com/pepperhorn/chordee/pull/29#pullrequestreview-6291262436) at `8590b19bc2473c0801e8dc20865ce93023339930`; CI verify green, MERGEABLE/CLEAN. 311 tests, 69/69 parity zero drift, PDFs byte-identical. Unverified: real phones, Safari, physical Wake Lock. Suggestions S34–S36 harvested. Waiting on operator merge approval (+2228/−99).

- 2026-12-11 0027 r2 fix pushed at `8590b19`: 47 accidental placements aligned at 360 px, root and bass accidentals the same size, Stock unchanged. The regression fails on `0e610f1` and passes on the head. 311 tests, 69/69 parity zero drift, fixed-clock PDFs byte-identical. Review r3 (final round) delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-11 0027 review r2 [changes requested](https://github.com/pepperhorn/chordee/pull/29#pullrequestreview-6291134089) at `0e610f1`: r1 fixes confirmed; new defect — extension and bass accidentals (U+E260/E262, baseline-centred) render as subscripts, and bass accidentals are undersized (`src/lib/chordCompact.ts:63-66`). Implementer resumed: use chord-symbol accidentals U+ED60/ED62 or lift by measured descent, plus an SVG baseline regression. Next review is r3, the last under the limit.

- 2026-12-11 0027 r1 fixes pushed at `0e610f1`: wedges and down-stem tuplet numbers clear beams by 4.50 px at 360 px, SMuFL accidentals in Compact extensions and bass notes (Stock unchanged). New regressions fail on `d4e7b55` and pass on the head. 310 tests, 69/69 parity zero drift, PDF byte-identical. Review r2 delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-11 0027 review r1 [changes requested](https://github.com/pepperhorn/chordee/pull/29#pullrequestreview-6290982837) at `d4e7b55`: beamed marcato wedges collide with beams; extension and bass accidentals draw as ASCII `b`/`#`; down-stem triplet number 0.57 px from a stem. Reviewer confirmed 305 tests, zero-drift Full/print parity and the broken-run failure. Implementer resumed with a regression test required for each finding.

- 2026-12-11 0027 returned done at `d4e7b55` (tested code `e07e896`; 37 files, +1824/−96). Codex reports AC1–AC12 pass in Chromium 156 at 360/390/430 px, Full/print parity unchanged. CI pending at dispatch. Review r1 delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-11 0027 blocked at `a8d1788` (draft [#29](https://github.com/pepperhorn/chordee/pull/29), handoffs only): charts store one key, so AC2's mid-chart key change has no data. Lead narrowed AC2 to the opening key plus time-signature overrides (which bars already carry) and logged mid-chart keys as S33 for the operator. Implementer resumed in its thread.

- 2026-12-11 0027 dispatched to codex/gpt-6.2-sol (reasoning high) from `91d6e50`, on the Pretext engine (0028) and long-note rhythm (0026). AC2 wording fixed to match the operator's first-system-only clef and key rule.

- 2026-12-11 0028 merged and closed — operator approved merge; squashed reviewed green `d54d69d` as `0b3e462`. Merged-main verify passed (291 tests). CLAUDE.md Pretext notes corrected. 0027 plan re-based on 0026 + 0028 (both merged; 0026 had merged 2026-12-10) and ready to dispatch.

- 2026-12-10 0026 merged and closed — operator approved [#27](https://github.com/pepperhorn/chordee/pull/27) on green reviewed `1d3459a`. Squashed without changing the approved head to `5d7d94eaad0d3e7c2d24ca811061b5db78925a3a`. Main had only ledger advances. Clean Node 22 type, docs, PWA and 282 tests passed, and merged source and scripts match reviewed output.

- 2026-12-10 0026 ready — [independent approval](https://github.com/pepperhorn/chordee/pull/27#pullrequestreview-6273807823) and hosted verify green on `1d3459a905dcbdb1898aa0a67e1ff0e8781a4333`. Review reran 282 tests, all 12 targeted base failures, focused Chromium/PDF and shared/offbeat regressions. Lead imported the actual April Showers JSON at 390px and 1280px on the reviewed app tree, verified the split and connected ties and inspected the last page of the downloaded PDF. Waiting for merge approval because the diff exceeds the small auto-merge limit.

- 2026-12-10 0026 in review — [#27](https://github.com/pepperhorn/chordee/pull/27) at `1d3459a905dcbdb1898aa0a67e1ff0e8781a4333`. Hosted verify passed. The tested app and scripts are unchanged at the PR head. Codex returned broken-base, editor, PDF and 282-test evidence. Exact-head review dispatched to claudeAgent/claude-sonnet-5-5 high.

- 2026-12-10 0026 dispatched to codex/gpt-6.2-sol high. The isolated T3 worktree owns the shared score and PDF rendering proof.

- 2026-12-10 0026 approved for a rendering-only fix. Codex Sol high will own the April Showers ending regression across editor and PDF.

- 2026-12-11 0028 review r3 [approved](https://github.com/pepperhorn/chordee/pull/28#pullrequestreview-6289645082) at `d54d69d4d082b485e37e0bbc66ea0a0e8585f1db`. The r2 regression check fails on `0d3c582` and passes on the head. No thrash or leaks found, 291 tests pass and parity drift is 0 px. AC5 and AC6 were last run on `0d3c582`. Waiting on the operator's merge approval (dependency change).

- 2026-12-11 0028 r2 fix pushed at `d54d69d`. With PetalumaScript delayed 3 s and Petaluma pending, `Cm7` re-measured from 35.007 to 34 px. 291 tests pass and 63/63 snapshots are exact. Review r3 (final round under the 3-round limit) delegated to claudeAgent/claude-sonnet-5-5.

- 2026-12-11 0028 review r2 [changes requested](https://github.com/pepperhorn/chordee/pull/28#pullrequestreview-6289545218) at `0d3c582`. The r1 findings were verified fixed and no Petaluma kerning drift was found. One low-severity finding: a late chart font isn't re-laid out while another font is still pending (`fontReady.ts:64-68`). Implementer resumed to refresh on each font `load()`.

- 2026-12-11 0028 fix round pushed at `0d3c582`. The font fallback, late-font recovery and in-place font swap are verified in Chromium. The `pre-wrap` whitespace fixtures pass, 63/63 snapshots are exact, 291 tests pass and CI is green. Lead accepted a 1.64 px shortfall on a synthetic Georgia kerning-and-punctuation lyric (Pretext loses kerning across segments), to be documented in CLAUDE.md. Review r2 delegated to claudeAgent/claude-sonnet-5-5.

- 2026-12-11 0028 review r1 [changes requested](https://github.com/pepperhorn/chordee/pull/28#pullrequestreview-6289322295) at `75566ca`. Three findings: the font gate blanks the editor on a failed, stalled or offline font; a font change unmounts the score and resets scroll; Pretext collapses whitespace in lyrics. Lead decisions: a timeout with fallback and re-layout on late load, an in-place swap, `whiteSpace: "pre-wrap"` plus whitespace fixtures, and parity runners moved to `scripts/layout-parity/`. Implementer resumed.

- 2026-12-11 0028 returned done at `75566ca`. Codex reports 56/56 layouts identical (0.00000 px max drift), the perturbed run failing as expected, 287 tests and the full Chromium audit passing, PDF line breaks matching base, layout +3.8% slower (+14.3% when cold), zero re-measurement on resize, and the first paint using PetalumaScript widths. CI verify passed. Review r1 delegated to claudeAgent/claude-sonnet-5-5 (effort high).

- 2026-12-11 0028 scope extended by one file. `src/lib/useChartLayout.ts` gets a font-readiness gate only: the editor measured `Cm7` at 35.01 px before PetalumaScript loaded and 34 px after. On font load, both MeasurementCache and Pretext's cache are cleared and layout re-runs, and a check proves the first paint uses real font widths.

- 2026-12-11 0028 blocked at the spike gate, then resumed. Pretext matched every Canvas advance within 0.5 px, and the boxes broke only between bars. Print's italic ink allowance (`mf`, +3.33 px) isn't advance drift. Lead decision: take the advance from Pretext and keep the Canvas ink overhang on top. Baseline `8f10b2a` kept. PR [#28](https://github.com/pepperhorn/chordee/pull/28) adopted.

- 2026-12-11 0028 specced, planned and dispatched. The operator chose to wire in Pretext 1.0.0 before compact view. It must not break Full or print layout (identical lines, ≤0.5 px). 0027 now waits on 0028. Delegated to codex/gpt-6.2-sol (reasoning high).

- 2026-12-11 0027 approved and planned. Operator decisions: header-bar Compact/Full switch, Full by default everywhere, clef and key on the first line and at key changes only, systems with any non-quarter rhythm show their full slash row with stemless plain quarters, stemmed quarter hits kept, lyrics hidden by default behind a toggle, compact jazz symbols with a Stock setting, and a best-effort Wake Lock in the PWA. Dispatch is held until 0026 merges.

- 2026-12-10 0027 drafted — operator asked for a mobile Compact view modelled on an iReal Pro *A Fine Romance* screenshot. It targets four bars per system, hides plain quarter slashes, keeps meaningful rhythm (marcato wedge first), and enlarges chord symbols, behind a Compact/Full toggle. No implementation dispatched.

- 2026-12-10 0025 drafted — operator requested optional chord groups with brackets attached to their first and last symbols, shown above or visually lighter than the primary changes. The *April Showers* example exercises concurrent primary and optional onsets. No implementation dispatched.

- 2026-12-10 0024 merged and closed — squashed approved, green `963327c` as `84b08a1` under the operator’s green-merge instruction. Fresh merged-main verification passed 266 tests, and application and runner files match the independently browser- and PDF-tested head.

- 2026-12-10 0024 re-review — [#26](https://github.com/pepperhorn/chordee/pull/26) at `963327c15e56c5dcf276aaf51f4c591d57b3772e` includes merged speaker work. The old head reproduces both blockers; fixed combined build passed 266 tests, full shared Chromium, focused mobile/rhythm and PDF. Fresh CI and exact-head Claude review gate any merge under the operator's 'Merge anything green' direction.

- 2026-12-10 0020 merged and closed — operator authorized green merges. Squashed approved green `c99cf76` as `a46fda8`. Main matches reviewed app and scripts, and fresh Node verification passed all 250 tests. PR #26 had outstanding review findings and was not merged.

- 2026-12-10 0024 changes requested at `cae99e3` — [review](https://github.com/pepperhorn/chordee/pull/26#pullrequestreview-6269315796) reproduced partial tuplets losing their label and rejected keyboard edits showing success. Lead adds narrow scope for truthful keyboard feedback.

- 2026-12-10 0024 in review — [#26](https://github.com/pepperhorn/chordee/pull/26) at `cae99e3d6831a48dc7fbd6b8fee1fb45183a0c37`. CI green. Implementer proof includes 260 tests, focused editor/JSON/PDF and full Chromium. Exact-head claudeAgent/claude-sonnet-5-5 (high) review dispatched.

- 2026-12-10 0020 ready — [#25](https://github.com/pepperhorn/chordee/pull/25) [approved](https://github.com/pepperhorn/chordee/pull/25#pullrequestreview-6269211958) and CI green at `c99cf76372f4b3bf77a6be3662d35874c0e0430f`. Shared suite and independent sampler proof passed on the integrated head. PR still needs operator merge approval.

- 2026-12-10 0020 re-review — [#25](https://github.com/pepperhorn/chordee/pull/25) exact head `c99cf76372f4b3bf77a6be3662d35874c0e0430f` integrates merged #22 and tracked speaker browser assertions. 250 tests, two full Chromium runs, five historical baselines and focused speaker, Listen, spelling and promoted minor sampler proof pass. Hosted verify and fresh claudeAgent/claude-sonnet-5-5 (high) review pending at dispatch.

- 2026-12-10 closed 0021 after merged-main verification: Node 22, 245 tests and source/scripts equal to the approved browser-tested head. Dispatched 0024 and resumed 0020 combined browser integration with codex/gpt-6.2-sol (high).

- 2026-12-10 0021 merged as `335bda5` after operator authorization, exact-head CI and approval. Offbeat durations and speaker test integration can proceed.

- 2026-12-10 0020 approved at `b1c23b7` [on focused scope](https://github.com/pepperhorn/chordee/pull/25#pullrequestreview-6268972117); the tracked shared tests still need integration and a new exact-head review. No merge authorized for #25 in this round.

- 2026-12-09 0021 ready — [#22](https://github.com/pepperhorn/chordee/pull/22) [approved](https://github.com/pepperhorn/chordee/pull/22#pullrequestreview-6258385513) and CI green at `3991d124a297ed67d311e424bdc3fbf5f80e1ff4`. 245 tests, full Chromium, focused old/new spelling replay and Listen MIDI passed independently. The 764-line diff waits on operator merge approval.

- 2026-12-09 0020 in review — [#25](https://github.com/pepperhorn/chordee/pull/25) exact head `b1c23b70e87b1067092d76287f88826f80fc6f79`, hosted verify green. Local 193 tests and focused 320/375/390 px browser and sampler proof passed. Eleven F7 guitar+Bass auditions only use the written pitches. Shared navigation selectors and Tab-order integration are still required after #22; scratch-only tests don't satisfy that gate. Review dispatched to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-09 0021 in review — [#22](https://github.com/pepperhorn/chordee/pull/22) at `3991d124a297ed67d311e424bdc3fbf5f80e1ff4` includes merged main `ab39701` and updated shared browser assertions and Listen locator. 245 tests, full local Chromium, historical baseline and focused spelling/Listen/PDF/beam replays passed. Hosted verify is green. Exact-head review dispatched to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-09 closed 0018, 0019 and 0023 after combined `ab39701` verification: clean Node 22, 188 tests, full shared Chromium suite and beam PDF raster pass. Listen sampler replay passes on merged code using the test-only updated Next locator; 0021 integration owns the durable selector change.

- 2026-12-09 0020 dispatched to codex/gpt-6.2-sol (high) with a separate speaker replay fixture. 0021 resumed in its existing worktree for combined browser verification, including the released Listen selector.

- 2026-12-09 operator approved #20, #21 and #24; merged exact approved green heads as `4533aa5`, `30406df` and `ab39701`. Combined verification in progress. 0019 unblocks 0021 integration, and 0018 plus 0019 unblock 0020.

- 2026-12-09 0018 ready — [#20](https://github.com/pepperhorn/chordee/pull/20) [approved](https://github.com/pepperhorn/chordee/pull/20#pullrequestreview-6257947791) and CI green at `d807420aad771cce210eca81ada9c79f0dbdecd8`. Independent baseline/candidate sampler replay and 188 tests pass, including merged-tree check and tests. No real device audio. The 493-line diff waits for merge approval; S24 unwritten voicings remain separate.

- 2026-12-09 0019 ready — [#21](https://github.com/pepperhorn/chordee/pull/21) [approved](https://github.com/pepperhorn/chordee/pull/21#pullrequestreview-6257922463) and CI green at `afc9ef7acb9547c62db7f24d6150f9b036b467ba`. 187 tests and independent full Chromium passed, with three mobile widths. Main's PDF merge is clean and code-disjoint. The 158-line diff requires operator merge approval.

- 2026-12-09 0022 merged and closed — operator-authorized squash `245d723` from approved green `7d4b68b`. Clean Node verification on merged main passed. Main's application and scripts match the browser-tested reviewed head.

- 2026-12-09 0023 ready — #24 approved and green at `51e4f2c8`. Independent replay and 50 geometry combinations passed. Waiting on approval because the PR exceeds the quick auto-merge size limit.

- 2026-12-09 0018 and 0019 — exact-head review retries dispatched after the Claude quota reset, using claudeAgent/claude-sonnet-5-5 (high). No merge authorization inferred.

- 2026-12-09 0024 corrected — no pattern shortcut. Choose Quarter, Eighth, or Sixteenth after selecting the offbeat subdivision. Accept quarter on either 1& or 3& and the smaller derivative figures.

- 2026-12-09 0023 in review — [#24](https://github.com/pepperhorn/chordee/pull/24) at `51e4f2c8c4106d9fa6b84e62ce3460eed6b71bc4`. Hosted verify passed. Beam geometry and PDF raster reviewed by claudeAgent/claude-sonnet-5-5 (high) next.

- 2026-12-09 0022 re-review — [#23](https://github.com/pepperhorn/chordee/pull/23) at `7d4b68b1b67154946c2b5ab89e6d529cb46913b5` fits long titles independently. The prior head fails the exact new regression; candidate downloads the complete 16 bars on one A4 page, with four unscaled music rows. Standard 187 tests, focused PDF and desktop checks, and shared Chromium passed. Fresh review with claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-09 0024 planned — operator confirmed the exact eighth–quarter–eighth figure across beats 1 and 2. Queue behind the overlapping drawer, PDF and beam changes.

- 2026-12-09 0023 dispatched — phone screenshots show disconnected outer beam on sixteenths and stepped joins. Fix existing slash-beam geometry.

- 2026-12-09 0022 changes requested at `8cba061` — [review](https://github.com/pepperhorn/chordee/pull/23#pullrequestreview-6257650867) reproduced a 50-character title blocking an otherwise fitting chart in Auto. Fit the header independently of the bar-scaling toggle, add the focused regression and rerun exact-head verification.

- 2026-12-09 0022 merge authorized when green — operator approved [#23](https://github.com/pepperhorn/chordee/pull/23) conditional on CI and independent review. Updated branch to `b838f24` (only ledger changes over prior tested head). New head `8cba061cb6702c3c1cc8f11450af15f5a915694f`, exact-head review with claudeAgent/claude-sonnet-5-5 (high), fresh CI triggered.

- 2026-12-09 0022 tracked — [#23](https://github.com/pepperhorn/chordee/pull/23) at `4c9a68aa152a294a716c58adbaba8e1f7d164f19`. Hosted verify is green. Checked the downloaded sample is one 595.28 × 841.89 pt page. Return evidence covers native 4–4 / 4–4 at 18 pt margins, dense scaling, selection, and offline. Independent review awaits the same reported 20:00 Sydney quota reset as 0018 and 0019.

- 2026-12-09 0021 tracked — [#22](https://github.com/pepperhorn/chordee/pull/22) at `d37999d706487d99e2ed1474734061b92c02a6b3`. CI green and exact-head focused Chromium evidence at 320px and 390px. Full shared browser verification awaits #21 and assertion updates; no review or merge yet.

- 2026-12-09 0018 and 0019 review blocked — both Claude review runs reached the weekly usage limit before a verdict. Hosted verify passed on #20 `d807420` and #21 `afc9ef7`. Retry exact-head reviews after the reported 20:00 Australia/Sydney reset. No merge.

- 2026-12-09 0022 dispatched — operator reports PDF cuts at pages and A4 cannot fit four bars at a quarter-inch margin. Opt-in scale and matched preview/download, including S23 selected notation loss.

- 2026-12-09 0018 and 0019 exact-head reviews dispatched to claudeAgent/claude-sonnet-5-5 (high). [#21](https://github.com/pepperhorn/chordee/pull/21) at `afc9ef7acb9547c62db7f24d6150f9b036b467ba` has local Node and browser proof.

- 2026-12-09 0018 in-review — [#20](https://github.com/pepperhorn/chordee/pull/20) head `d807420aad771cce210eca81ada9c79f0dbdecd8`, hosted verify passes. Implementation reports 188 tests and focused and shared Chromium proof. Exact-head review pending.

- 2026-12-09 0021 dispatched — mobile upper adds, omission and fifth gating, augmented spelling, and Slash bass / Over. Shared browser script integration follows 0019.

- 2026-12-09 0020 planned — operator requests a speaker button and a distinct voicing on each replay. Depends on the in-flight audition and navigation changes; no second playback path.

- 2026-12-09 0019 dispatched — operator asked for matching left/right glyphs instead of an icon on one side and a text button on the other.

- 2026-12-09 0018 scope clarified — operator also reports no audition when painting a chord after Clear or N.C. Verify that writing the same chord after either silent state plays without advancing.

- 2026-12-09 0018 dispatched — investigate and fix missing chord audition after an extension is edited. Test actual playback requests; draft PR only.

- 2026-12-09 0016 merged → closed — prior operator approval applied to exact green reviewed head. Squash `1ad0ef8`; merged-main Node and full Chromium verification passed with #18 also present.

- 2026-12-09 0016 in-review — draft #19 at `19afe2dd2e5fca40ffa9fa799c40c0d36d2e8b42`; hosted verify green. Exact-head review delegated to claudeAgent/claude-sonnet-5-5 (high). Prior operator merge authorization applies.

- 2026-12-09 0017 merged → closed — prior operator approval applied to the green, reviewed head. Squash merge `f14a339` and merged-main verification passed.

- 2026-12-09 0017 in-review — draft #18 at `e23c8df9c0d13f3817e5297c82f90a8c5e940d55`; hosted verify green. Exact-head review delegated to claudeAgent/claude-sonnet-5-5 (high). Operator already authorized merge once green.

- 2026-12-09 0016 and 0017 — operator authorized merging both once each current PR head has passed independent review and hosted CI. No additional approval needed for these two items.

- 2026-12-09 0017 dispatched — hide the adjacent name when it duplicates the boxed rehearsal mark, preserve distinct names and existing document data.

- 2026-12-09 0016 dispatched — operator reported conflicting natural/altered extensions and requested degree ordering and 7sus/9sus spelling. Draft PR only.

- 2026-12-09 0015 merged → closed — operator approved PR #17. Squash merge `041b0b6` preserves reviewed app and test files. All merged-main checks passed.

- 2026-12-09 0015 ready — Sonnet [approved `bb8d6d14d3b852ab3ced74457561fffd28f7ed5c`](https://github.com/pepperhorn/chordee/pull/17#pullrequestreview-6250884670). Hosted verify, all 152 tests, the full Chromium suite and both negative baselines passed as expected. Waiting for merge approval.

- 2026-12-09 0015 in-review — draft #17 head `bb8d6d14d3b852ab3ced74457561fffd28f7ed5c` fixes both review blockers. Local 152 tests, full browser suite and hosted verify passed. Exact-head re-review delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-09 0015 changes requested — [review of `8854ec2a`](https://github.com/pepperhorn/chordee/pull/17#pullrequestreview-6250686607) reproduced dropped add2 across quality edits and loss of selected styling on disabled keys. Fix both on #17 and re-review.

- 2026-12-09 0015 in-review — draft #17 at `8854ec2ae104ff83749034754fdfa4ea01e4811e`, hosted verify green. Exact-head review delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-09 0015 expanded before dispatch — consolidate advanced controls and enforce ninth, 6/9, omission and add rules based on the operator's phone replay.

- 2026-12-09 0015 dispatched — operator phone feedback: grey out unavailable quality keys without showing a warning, and visually separate the quality row from roots and accidentals.

- 2026-12-09 0014 merged → closed — operator approved merging green PR #16. Squash merge `e93674e` preserves reviewed app and test files. Merged-main checks and mobile-entry replay passed.

- 2026-12-09 0014 ready — Sonnet [approved `2667c912c255b203a761093ccff32212964656e3`](https://github.com/pepperhorn/chordee/pull/16#pullrequestreview-6249728627). Hosted verify, 118 tests and independent browser replay passed. Waiting for merge approval.

- 2026-12-09 0014 in-review — new draft #16 head `2667c912c255b203a761093ccff32212964656e3` fixes both blockers. Local 118 tests and full browser suite passed. Exact-head re-review delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-09 0014 changes requested — [review of `ece2e6c8`](https://github.com/pepperhorn/chordee/pull/16#pullrequestreview-6249525222) reproduced hidden bass-only harmonic edits and number-only slots treated as blank in Chords display. Same implementation task to fix both before re-review.

- 2026-12-09 0014 in-review — draft #16 at `ece2e6c8c353b454f4b46d79b9219ec4a0bcb0b0`, hosted verify green. Exact-head review delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-09 0014 scope updated — operator asked for maj/min/sus/dim/7/9 as composable top-level controls, with the rest discoverable together in Extensions & bass.

- 2026-12-09 0014 dispatched — operator asked to push the interactive mobile editor concept as a real app change. Implementation route codex/gpt-6.2-sol (high). Draft PR only, no merge or deployment.

- 2026-12-09 0013 merged → closed — operator approved PR #15. Squash merge `9ef21db` preserves the reviewed app and tests. Fresh merged-main checks all passed.

- 2026-12-08 0013 ready — Sonnet approved exact head `df3db2f2111f978d808ee5b8d775759d7f6ea33a` with [no blockers](https://github.com/pepperhorn/chordee/pull/15#pullrequestreview-6237608041). Hosted verify and the independent browser suite passed. Waiting for approval to merge above the auto-merge limit.

- 2026-12-08 0013 in-review — draft #15 at `df3db2f2111f978d808ee5b8d775759d7f6ea33a`, hosted verify green. Exact-head review delegated to claudeAgent/claude-sonnet-5-5 (high).

- 2026-12-08 0013 dispatched — use the score's Petaluma accidental glyphs in the chord keypad. Implementation delegated in a T3 worktree to codex/gpt-6.2-sol (high).

- 2026-12-07 0012 merged → closed — exact reviewed `29e7e64` landed as `46b9a41` after correcting the duplicate guitar bass note.
- 2026-12-07 0011 merged → closed — exact reviewed `5ceca07` landed as `63bc77b` with the same tree.

- 2026-12-07 0010 merged → closed — independently reviewed `e3fc234` landed as `35c1d77`. The merged tree matches the tested PR.

- 2026-12-07 0009 merged → closed — independently reviewed and verified `5e0a006` landed as `59a1be2`. Exact tree matched the approved build.

- 2026-12-06 0009 dispatched — editor audit remediation on Codex gpt-6.2-sol, with a local browser retest on the exact PR head.

- 2026-12-06 0008 merged → closed — workflow setup #10 is on main.
- 2026-12-06 — initialized the shared workflow ledger with completed merges from the repo review.
