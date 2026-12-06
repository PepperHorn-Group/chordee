# Handoff 0002–0004 — Reconcile the document stack

- **Type:** dispatch
- **Plan:** [0002–0004 document stack](../plans/0002-0004-document-stack.md)
- **Merged Astro 7 main:** `bd7c6bda61db1466d44d1727c86911fcf71b1f14`
- **Pinned feature heads:**
  - [#2](https://github.com/pepperhorn/chordee/pull/2) `codex/chord-entry-consolidation` at `29a3f0831600c82eaf2eccbdc6251e570055c614`
  - [#3](https://github.com/pepperhorn/chordee/pull/3) `codex/read-only-store-enforcement` at `1b8b41f5be0822050e4ab93141a52c1c997ba85f`
  - [#4](https://github.com/pepperhorn/chordee/pull/4) `codex/document-transitions` at `fbb34c9ff568e4820917ae092aad3177d0802610`
- **Worktree:** T3 isolated

Check all remote pins. Merge main into #2, then updated #2 into #3, then updated #3 into #4. Keep the existing PR bases. Use non-force pushes for existing branch heads and stop for unexpected overlap. The only predicted conflict is the #2 lockfile. Keep the Astro 7 lock as regeneration baseline and keep the merged Vitest scripts and dependency. Do not replace existing app code for the integration.

On #4, add a focused regression test if the existing test only asserts flags: load a view-only shared document, prove chart mutation is blocked, open a new local document via the same trusted action as the New Score dialog, and prove it accepts an edit with cleared share state and no prior document history. If equivalent coverage already exists, show it instead. No exploratory edits outside these paths / test coverage.

Verify each applicable head on Node 22.23.5 with plain `npm ci`, `npm run check`, `npm run check:docs`, `node scripts/check-pwa.mjs`, `npm test` and `git diff --check`. Record exact local head and observed checks without polling. Retain `astro@7.4.14` and `@vite-pwa/astro@2.0.5`. Include all three PRs, SHAs, base SHAs, scope audit and pass/fail evidence in the return. Run orch-deslop for authored changes, then reverify. Do not mark ready, merge, deploy, run browser tools, touch backend/credentials, or push to main.

Previous exact-head findings: #2 approved (minor Properties Panel Nashville label deferred), #3 requests changes if shipped alone (new blank document remains read-only), #4 approved and fixes through atomic open transitions. Top-down stack landing is lead-owned. Existing drafts and their place in the stack are recorded on the [GBrain Chordee page](https://github.com/pepperhorn/personal-brain/blob/main/projects/chordee.md).
