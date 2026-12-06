# WIP Ledger

> Single writer: the **lead**, on the main branch only. Implementers report status through their return handoff.
> Status: proposed · specced · planned · dispatched · in-review · changes-requested · ready · merged · closed · blocked · parked
> Waiting on: `child <taskId>` · `review <taskId>` · `ci` · `human: <why>` · `lead: <next action>`. Set it on every status change. A row needs the lead when it starts with `lead`, or when it's empty and Status is dispatched, in-review, changes-requested, ready, or merged. The lead's Stop hook won't let the lead end its turn while any row needs it.
> Type: normal items have a spec and plan. Quick items have the title prefix `[quick]` (no spec or plan, a short handoff). PRs adopted by `orch-sweep` have the prefix `[pr]`.

Next ID: 0010

## Active

| K | Title | Status | Waiting on | Owner (provider/model) | Branch | PR | Worktree | T3 task/thread | Spec | Plan | Latest handoff | Updated |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0009 | Editor UI audit fixes | in-review | review node:delegated-task:command%3Amcp%3A614f91b8-cfd3-418a-9dc0-823de407b1a0%3Adelegate-task%3Achordee-0009-review-5e0a006-mobile-quality | codex/gpt-6.2-sol | `orch/0009-editor-ui-audit-fixes` | [#11](https://github.com/pepperhorn/chordee/pull/11) | `t3-0f7af983-fdfb6458e8fe8c92` | thread:delegated-task:command%3Amcp%3Afb3e3967-fe9c-41d6-b1da-ad8ab79a9c1c%3Adelegate-task%3Achordee-0009-95-impl-r1 | [spec](../specs/0009-editor-ui-audit-fixes.md) | [plan](../plans/0009-editor-ui-audit-fixes.md) | [quality return](https://github.com/pepperhorn/chordee/blob/5e0a006a2dc58f04c50025a913fbeb2b1a44ec11/docs/handoffs/2026-12-07-0009-mobile-chord-quality--codex-to-lead.md) | 2026-12-07 |

## Done / closed

| K | Title | PR | Merged | Notes |
|---|---|---|---|---|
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

Last health scan: never

## Log

- 2026-12-07 0009 mobile quality corrected at `5e0a006`. Exact-head CI is green, Claude Sonnet 5.5 review dispatched, and the lead is replaying the fix before merging.

- 2026-12-07 0009 quality fix dispatched — resumed the Codex implementation on `4f027e3`; the superseded review and watch are stopped.

- 2026-12-07 0009 held from merge — phone report and 390px replay confirm that quality buttons disable after chord entry.

- 2026-12-07 0009 unparked — operator requested merge. Final exact head `4f027e3` is green and sent for independent review.

- 2026-12-07 0009 parked — 19/20 met on final head `4f027e3`. Independent review approved `6c47b1e`; final names and focus fixes pass exact-head checks and browser replay. Draft and dev preview retained.

- 2026-12-07 0009 in-review — round 2 head `6c47b1e` passed hosted verify. Claude Sonnet 5.5 independent review dispatched. Lead retests the exact build and refreshes the tailnet dev preview.

- 2026-12-07 0009 scope clarified — fix and test New Chart on the user’s non-secure Tailscale HTTP preview.

- 2026-12-07 0009 dispatched round 2 on Codex gpt-6.2-sol from the exact draft head `969c3b3`. Main records remain local to avoid a deploy trigger.

- 2026-12-07 0009 reopened — operator approved the 19/20 pass on draft #11, with no merge or deployment.

- 2026-12-06 0009 parked — final head `969c3b3` met the 17/20 target and passed the short-phone regression, original four viewports, and green CI. User requested the feature PR without deployment.

- 2026-12-06 0009 retest — exact PR head `241db14` scored 17/20 (85%) against the 11/20 baseline. Four viewport replays passed. Node 22 verify, seven docs routes, PWA guard and 41 tests passed. Awaiting review, no merge or release.

- 2026-12-06 0009 in-review — PR #11 head `241db14` green on GitHub. Claude Sonnet 5.5 independent review dispatched. Lead runs the same-scope UI retest on this head.

- 2026-12-06 0009 retest target — operator requests at least 16/20 using the same Impeccable rubric and sampled editor workflows.

- 2026-12-06 0009 scope clarified — exclude optional PDF JavaScript from the first worker install without changing editor or docs routing.

- 2026-12-06 0009 dispatched — editor audit remediation on Codex gpt-6.2-sol, with a local browser retest on the exact PR head. Planning and ledger commits stay local pending release approval because main may trigger the Coolify webhook.

- 2026-12-06 0008 merged → closed — workflow setup #10 is on main.
- 2026-12-06 — initialized the shared workflow ledger with completed merges from the repo review.
