# WIP Ledger

> Single writer: the **lead**, on the main branch only. Implementers report status through their return handoff.
> Status: proposed · specced · planned · dispatched · in-review · changes-requested · ready · merged · closed · blocked · parked
> Waiting on: `child <taskId>` · `review <taskId>` · `ci` · `human: <why>` · `lead: <next action>`. Set it on every status change. A row needs the lead when it starts with `lead`, or when it's empty and Status is dispatched, in-review, changes-requested, ready, or merged. The lead's Stop hook won't let the lead end its turn while any row needs it.
> Type: normal items have a spec and plan. Quick items have the title prefix `[quick]` (no spec or plan, a short handoff). PRs adopted by `orch-sweep` have the prefix `[pr]`.

Next ID: 0008

## Active

| K | Title | Status | Waiting on | Owner (provider/model) | Branch | PR | Worktree | T3 task/thread | Spec | Plan | Latest handoff | Updated |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0002 | [pr] Consolidate chord entry behavior | merged | lead: verify merged main | Codex via pepperhorn | `codex/chord-entry-consolidation` | [#2](https://github.com/pepperhorn/chordee/pull/2) | `/home/shaun/.t3/worktrees/chordee/t3-8963081c-3de4d6d6c2caf0dc` | [combined review](t3-thread://v2/d5eb867a-765b-4096-974a-d6cff09b8fe8/thread:delegated-task:command%3Amcp%3A3ff37c80-afef-43a7-a8b7-88dfcd51c45c%3Adelegate-task%3Achordee-0002-review-685bd13) | — | [stack plan](../plans/0002-0004-document-stack.md) | [return at 48fd409](https://github.com/pepperhorn/chordee/blob/48fd4093b1bfc746822b273ed107984f2e1e079e/docs/handoffs/2026-12-06-0002-0004-document-stack--codex-to-lead.md) | 2026-12-06 |
| 0003 | [pr] Enforce read-only document access | merged | lead: verify merged main | Codex via pepperhorn | `codex/read-only-store-enforcement` | [#3](https://github.com/pepperhorn/chordee/pull/3) | `/home/shaun/.t3/worktrees/chordee/t3-8963081c-3de4d6d6c2caf0dc` | [combined review](t3-thread://v2/d5eb867a-765b-4096-974a-d6cff09b8fe8/thread:delegated-task:command%3Amcp%3A3ff37c80-afef-43a7-a8b7-88dfcd51c45c%3Adelegate-task%3Achordee-0003-review-79be7f6) | — | [stack plan](../plans/0002-0004-document-stack.md) | [return at 48fd409](https://github.com/pepperhorn/chordee/blob/48fd4093b1bfc746822b273ed107984f2e1e079e/docs/handoffs/2026-12-06-0002-0004-document-stack--codex-to-lead.md) | 2026-12-06 |
| 0004 | [pr] Make document transitions explicit | merged | lead: verify merged main | Codex via pepperhorn | `codex/document-transitions` | [#4](https://github.com/pepperhorn/chordee/pull/4) | `/home/shaun/.t3/worktrees/chordee/t3-8963081c-3de4d6d6c2caf0dc` | [review](t3-thread://v2/d5eb867a-765b-4096-974a-d6cff09b8fe8/thread:delegated-task:command%3Amcp%3A3ff37c80-afef-43a7-a8b7-88dfcd51c45c%3Adelegate-task%3Achordee-0004-review-48fd409) | — | [stack plan](../plans/0002-0004-document-stack.md) | [return at 48fd409](https://github.com/pepperhorn/chordee/blob/48fd4093b1bfc746822b273ed107984f2e1e079e/docs/handoffs/2026-12-06-0002-0004-document-stack--codex-to-lead.md) | 2026-12-06 |
| 0006 | Reliable Library sharing and forks | dispatched | lead: delegate | Codex | `orch/0006-reliable-library-sharing` | — | T3 worktree | — | [spec](../specs/0006-reliable-library-sharing.md) | [plan](../plans/0006-reliable-library-sharing.md) | [dispatch](../handoffs/2026-12-06-0006-reliable-library-sharing--lead-to-codex.md) | 2026-12-06 |

## Done / closed

| K | Title | PR | Merged | Notes |
|---|---|---|---|---|
| 0005 | PWA registration and docs fallback | [#7](https://github.com/pepperhorn/chordee/pull/7) | `bd7c6bda61db1466d44d1727c86911fcf71b1f14` | Combined `525854b` approved and hosted verify green. Fresh merged-main PWA worker and docs artifacts passed. Browser/device proof not run. |
| 0007 | Astro 7.4.14 upgrade | [#8](https://github.com/pepperhorn/chordee/pull/8) | `bd7c6bda61db1466d44d1727c86911fcf71b1f14` via #7 | #8 first merged into #7 at `86ab2d6`. Fresh merged-main plain Node 22 npm ci, version, typecheck, 7 docs and PWA artifacts passed. Docker/Nginx smoke on the identical prior tree. No test script at this head. |
| 0001 | Astro docs and PR verification | [#1](https://github.com/pepperhorn/chordee/pull/1) | `d0d8116a2f09e84c562a287a0cb15ed801adef47` | Reviewed head `6a1ec56` and hosted verify green. Fresh Node 22 install, check and all seven docs article links passed on merged main. No package test script on this head. |

## Suggestions

> Lead-curated ideas: next steps, improvements, code efficiencies, stack changes, risks. Each needs evidence (file:line, a measurement, or a link). Status: `new` · `accepted → NNNN` · `declined: <why>` · `done`. Keep declined rows so they aren't suggested again. A PR mentioned here isn't tracked: only the PR column of Active or Done rows counts.

| S | Kind | Suggestion | Evidence | Effort (S/M/L) | Value | Source | Status |
|---|---|---|---|---|---|---|---|
| S01 | Workflow | Make a clean Node 22 install, type check, test, and build the PR baseline. Migrate the docs collection or remove the unused public routes. | `package.json:8`, `Dockerfile:5`, `src/content.config.ts:3`, `src/pages/docs/[slug].astro:15`, [verification baseline](../verification.md) | M | Checks catch failures a successful deploy build does not | Repo review at 0738c9b | accepted → 0001 |
| S02 | Correctness | Make owned share creation confirm visibility and give Library users an actual revoke action. Add failure-path fixtures. | `src/lib/cloudShare.ts:66`, `src/lib/cloudShare.ts:154`, `src/components/share/ShareDialog.tsx:155`, `src/lib/library/userLibraryPlugin.ts:53` | M | Reliable link creation and revocation | Repo review at 0738c9b | accepted → 0006 |
| S03 | Correctness | Fork only the payload fetched for the selected Community chart. Do not use the current editor chart as a fallback. | `src/components/library/Library.tsx:228`, `src/lib/library/publicLibraryPlugin.ts:109` | S | Avoid saving the wrong chart | Repo review at 0738c9b | accepted → 0006 |
| S04 | Correctness | Wire up and test the generated PWA manifest and service worker, or remove the unused integration if installability is not needed. | `src/layouts/Layout.astro:12`, `astro.config.mjs:9` | M | Make installability intentional and testable | Repo review at 0738c9b | done |
| S05 | Privacy | Replace Community author email with a public display label and distinguish a failed catalogue request from an empty catalogue. | `src/lib/library/publicLibraryPlugin.ts:18`, `src/lib/library/publicLibraryPlugin.ts:40` | S/M | Avoid exposing account email or masking permission failures | Repo review at 0738c9b | accepted → 0006 |

Last health scan: never

## Log
<!-- One line per status change, newest first: YYYY-MM-DD NNNN old→new — note -->
- 2026-12-06 0006 planned → dispatched — pinned ready baseline `f7298f4`, with atomic document-open actions and Vitest present.
- 2026-12-06 0002–0004 → merged onto main — final #2 head `685bd13` approved, hosted verify and 12 tests green. Squash `f7298f4acff07fbd587276f8db28d9ace9d8f7dc` matches that tree; local merged-main checks underway.
- 2026-12-06 0002 ready → in-review — integrated exact head `685bd13141e93eeed49d51bc96d973ce0bd5ff8c` against current main `bd7c6bd`; exact approved #3 tree. Fresh exact-head review and CI for main landing.
- 2026-12-06 0003 in-review → merged into stack — corrected `79be7f631969166754690ffc519004aa410e3d50` approved, 12 local tests and hosted verify green. Folded into #2 at `685bd13`; not on main.
- 2026-12-06 0003 changes-requested → in-review — exact standalone head `0e6bf7e` re-confirmed the New Score read-only bug and no restack regressions; combined `79be7f631969166754690ffc519004aa410e3d50` has the approved #4 tree and is receiving a fresh exact-head review.
- 2026-12-06 0004 in-review → merged into stack — exact head `48fd4093b1bfc746822b273ed107984f2e1e079e` approved and hosted verify green; squash into #3 feature branch at `79be7f6`. Not on main.
- 2026-12-06 0002 in-review → ready — exact head `7168f9536fe809dc53d89d99ebad07445dcf5779` approved against `bd7c6bd`, hosted verify green and 8 tests pass. Await top-down integration before reviewing the new combined head.
- 2026-12-06 0002–0004 dispatched → in-review — restacked against Astro 7 main at `bd7c6bd`; hosted verify is green on all three heads `7168f95` / `0e6bf7e` / `48fd409`. Local Node 22 tests passed 8, 11 and 12. Claude `claude-sonnet-5-5` high assigned to each exact head. Do not land #3 without #4.
- 2026-12-06 0005/0007 merged → closed — plain install resolved Astro `7.4.14`; typecheck (0 errors/0 warnings), 9-page build and 7 article links, manifest and worker artifact checks passed on `bd7c6bd`. Runbook now describes plain npm ci. No live verification.
- 2026-12-06 0002–0004 ready → dispatched — restack and verify against Astro 7 main; regenerate the lockfile with Vitest and retain top-down landing.
- 2026-12-06 0005/0007 in-review → merged onto main — combined #7 exact head `525854b` approved and hosted verify green; squash `bd7c6bda61db1466d44d1727c86911fcf71b1f14` has the same tree. Fresh merged-main verification started.
- 2026-12-06 0005 ready → in-review — combined PR #7 updated to `525854bb65afeaaeaa8d52f464436546dc6ef829` against main `d0d8116`. Tree is exactly the approved #8 tree; #1's reviewed head and main squash tree also match, resolving the CI add/add as the tested upgrade. Exact-head review and fresh hosted CI are required.
- 2026-12-06 0007 in-review → merged into stack — #8 head `a594196` approved, hosted verify green, independent Docker/Nginx proof passed; squash into #7 branch at `86ab2d62f240da95ac24fde51e6ea165b25e5496`. Not on main yet.
- 2026-12-06 0007 dispatched → in-review — linked draft PR #8 at `a594196d57b93939350567bdff96f29e7a00ed36`; hosted verify green. Node 22 plain install, docs and PWA artifact checks, plus a local Docker smoke test passed. Claude `claude-sonnet-5-5` high reviewing the exact head.
- 2026-12-06 0001 merged → closed — Node 22 clean archive of `d0d8116` passed type checking, 9-page build and route guard for all 7 articles. The optional npm test command did not run tests because no test script exists at this head.
- 2026-12-06 0001 in-review → merged — exact head `6a1ec56` approved and hosted `verify` passed; squash on main `d0d8116a2f09e84c562a287a0cb15ed801adef47`. Fresh merged-main verification in progress.
- 2026-12-06 0005 in-review → ready — exact head `e829744` approved. Review found live PWA registration can route uncached trailing-slash docs paths to editor. Keep PR #7 off main until 0007 includes the docs fallback fix and the combined head passes review and CI.
- 2026-12-06 0007 dispatched — Codex `gpt-6.2-sol` high started the Astro 7 upgrade and docs fallback preservation. Merge this layer into #7, then land the verified combined PR on main.
- 2026-12-06 0007 proposed → dispatched — user requested latest Astro, npm stable 7.4.14. Build on pinned docs and PWA integration, merge after both prerequisite PRs and green review.
- 2026-12-06 0001 dispatched → in-review — linked updated draft #1 at `6a1ec5615491fbe2bd6d90d6da7a9597fb4ed0a8` with passing hosted verify; Claude `claude-sonnet-5-5` high re-review.
- 2026-12-06 0005 dispatched → in-review — linked draft PR #7 at `e8297448a15f1385e730575cdc88fc58cdf4f558`; handoff confirms Node 22 artifact checks, with browser/device proof not run. Claude `claude-sonnet-5-5` high exact-head review. No hosted checks on this head.
- 2026-12-06 0006 proposed → planned — owned share verification, revocation, exact-source forks and public name privacy. Waits for the document-transition stack and Vitest.
- 2026-12-06 0005 dispatched — Codex `gpt-6.2-sol` high accepted the PWA work.
- 2026-12-06 0001 dispatched — Codex `gpt-6.2-sol` high accepted the existing PR update.
- 2026-12-06 0005 proposed → dispatched — PWA artifact wiring, disjoint from the open stack; merge after CI exists.
- 2026-12-06 0004 in-review → ready — exact head `fbb34c9` approved; atomic new-document transition resolves the intermediate #3 blocker. Re-review after stack integration.
- 2026-12-06 0003 in-review → changes-requested — exact head `1b8b41f` would leave New Score read-only after viewing a share. Keep out of main as a standalone change. Integrate #4 and verify together after 0001.
- 2026-12-06 0002 in-review → ready — exact head `29a3f08` approved; update and re-review after 0001 before landing the stack. Properties Panel Nashville display is a follow-up.
- 2026-12-06 0001 in-review → dispatched — exact head `1ba0a47` approved; user requested green merges, so add a docs completeness check and PR CI to this branch before merge.
- 2026-12-06 0004 adopted → in-review — draft PR #4 at `fbb34c9ff568e4820917ae092aad3177d0802610` against `codex/read-only-store-enforcement`; Claude `claude-sonnet-5-5` high, private exact-head review.
- 2026-12-06 0003 adopted → in-review — draft PR #3 at `1b8b41f5be0822050e4ab93141a52c1c997ba85f` against `codex/chord-entry-consolidation`; Claude `claude-sonnet-5-5` high, private exact-head review.
- 2026-12-06 0002 adopted → in-review — draft PR #2 at `29a3f0831600c82eaf2eccbdc6251e570055c614` against `main`; Claude `claude-sonnet-5-5` high, private exact-head review.
- 2026-12-06 0001 adopted → in-review — draft PR #1 at `1ba0a470b09e02fb07eff2e2d0ba15150a807598` against `main`; Claude `claude-sonnet-5-5` high, private exact-head review.
