# Plan 0001 — Astro docs and PR verification

[Spec](../specs/0001-docs-and-ci.md)

Extend PR #1 after integrating current main. Preserve the existing Astro docs migration. Add a dependency-free Node route completeness check and use it in the new CI job.

- **Owns:** `.github/workflows/ci.yml`, `scripts/check-docs.mjs`, doc-check scripts in `package.json`, and this item's return handoff. Read the content config and docs routes, but only correct them if independent verification reveals a defect.
- **Depends on:** no unmerged application PR.
- **Verification:** `npm ci --legacy-peer-deps`, `npm run check`, `npm run check:docs`, `npm run test --if-present`, `git diff --check`. In a disposable output tree remove one article and demonstrate the route check fails.
- **Merge order:** #1 before the chord-entry stack. The workflow must actually pass on the new exact head.
