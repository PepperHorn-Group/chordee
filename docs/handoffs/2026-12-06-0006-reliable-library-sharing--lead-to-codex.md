# Handoff 0006 — Reliable Library sharing and forks

- **Type:** dispatch
- **Scope and acceptance:** [spec](../specs/0006-reliable-library-sharing.md) · [plan](../plans/0006-reliable-library-sharing.md)
- **Branch:** `orch/0006-reliable-library-sharing`
- **Merged application baseline:** `f7298f4acff07fbd587276f8db28d9ace9d8f7dc`
- **Worktree:** T3 isolated

Correct the local HTTP success boundaries and Library actions per AC1–AC5. No live calls, application credentials, Directus permission changes, deployment, or browser automation. Never model a passed mock as authorization evidence.

- Owned link creation must reject failed/missing visibility updates and failed shortcode operations. Keep caller-visible failure truthful if multiple existing requests cannot be atomic. Don't change app-user authentication or promise database rollback.
- Owner revoke in Your Charts must use the existing owned save identity and authenticated request, confirm the requested action before reporting success, refresh Library visibility and leave the current chart/history untouched. Use fixtures to prove a non-owner resolution of that now-private record is unavailable.
- Community fork must derive its payload from the selected record rather than the editor store, and must not call the write or open a document after a rejected or empty source load. Only open the saved copy after success. Maintain normal chart opening for all plugins.
- Remove account email from Community fetch and display. Return a neutral label if no public name is present and expose unavailable separately from empty.

On merged main, `useChartStore.openLocalDocument` and `openSharedDocument` are the trusted, atomic editor transitions. `Library.tsx` currently wires `openLocalDocument` into the plugin context as `setChart`. Do not restore separate share-state mutation or edit history across document loads. Use focused adjacent Vitest fixtures, then clean install with Node 22.23.5, `npm run check`, `npm run check:docs`, `node scripts/check-pwa.mjs`, `npm test`, and diff/scope audit. Include explicit no-live evidence limits in return. Do not change own files outside the plan without reporting a concrete blocker.

Known evidence: review and fixture findings on [GBrain Chordee](https://github.com/pepperhorn/personal-brain/blob/main/projects/chordee.md). The merged document stack now enables this work; it did not change the failed-fork or email paths. No browser proof is prerequisite for this fixture-only dispatch.
