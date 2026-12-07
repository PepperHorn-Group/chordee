# WIP Ledger

> Single writer: the **lead**, on the main branch only. Implementers report status through their return handoff.
> Status: proposed · specced · planned · dispatched · in-review · changes-requested · ready · merged · closed · blocked · parked
> Waiting on: `child <taskId>` · `review <taskId>` · `ci` · `human: <why>` · `lead: <next action>`. Set it on every status change. A row needs the lead when it starts with `lead`, or when it's empty and Status is dispatched, in-review, changes-requested, ready, or merged. The lead's Stop hook won't let the lead end its turn while any row needs it.
> Type: normal items have a spec and plan. Quick items have the title prefix `[quick]` (no spec or plan, a short handoff). PRs adopted by `orch-sweep` have the prefix `[pr]`.

Next ID: 0011

## Active

| K | Title | Status | Waiting on | Owner (provider/model) | Branch | PR | Worktree | T3 task/thread | Spec | Plan | Latest handoff | Updated |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0010 | HTTP-safe Library and imported chart IDs | ready | human: approve merging PR #12 | codex/gpt-6.2-sol | `orch/0010-http-chart-ids` | [#12](https://github.com/pepperhorn/chordee/pull/12) | `t3-558fe109-62140e2b436afcc3` | thread:delegated-task:command%3Amcp%3Af34caf44-be62-42bd-8f9e-36be4a7b8735%3Adelegate-task%3Achordee-0010-http-chart-ids-impl-r1 | [spec](../specs/0010-http-chart-ids.md) | [plan](../plans/0010-http-chart-ids.md) | [return at head](https://github.com/pepperhorn/chordee/blob/e3fc234d9c88aaf2314dfd9785ddbc96195ef6e3/docs/handoffs/2026-12-07-0010-http-chart-ids--codex-to-lead.md) | 2026-12-07 |

## Done / closed

| K | Title | PR | Merged | Notes |
|---|---|---|---|---|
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
| S09 | Compatibility | Share the HTTP-safe chart UUID helper with factory Library and missing-ID parsing. | `src/lib/library/factoryLibraryPlugin.ts` and `src/lib/schema.ts` still use the secure-context UUID API. | S | Avoids the same failure in other plain HTTP preview journeys | PR #11 review | accepted → 0010 |

Last health scan: never

## Log

- 2026-12-07 0010 ready — independent review approved exact green `e3fc234`. Waiting on merge approval because the change touches chart schema defaults and exceeds the small-merge diff limit.

- 2026-12-07 0010 review retry — first reviewer failed upstream with HTTP 529 before returning a verdict. Retrying exact green `e3fc234` on the same route.

- 2026-12-07 0010 in-review — linked draft #12 at `e3fc234`, verified hosted CI green, and dispatched Claude Sonnet 5.5 review.

- 2026-12-07 0010 dispatched — accepted S09. Codex gpt-6.2-sol implements HTTP-safe local sample and imported chart IDs. Lead ledger remains local pending landing.

- 2026-12-07 0009 merged → closed — independently reviewed and verified `5e0a006` landed as `59a1be2`. Exact tree matched the approved build.

- 2026-12-06 0009 dispatched — editor audit remediation on Codex gpt-6.2-sol, with a local browser retest on the exact PR head.

- 2026-12-06 0008 merged → closed — workflow setup #10 is on main.
- 2026-12-06 — initialized the shared workflow ledger with completed merges from the repo review.
