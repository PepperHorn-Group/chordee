# Plan 0007 — Astro 7 upgrade

[Spec](../specs/0007-astro-7-upgrade.md)

Implement on a dedicated upgrade branch based on the pinned PWA wiring head e8297448a15f1385e730575cdc88fc58cdf4f558 and integrate the pinned docs and CI head 6a1ec5615491fbe2bd6d90d6da7a9597fb4ed0a8 so both artifact guards can run now. These are reviewed separately. Keep upgrade commits distinguishable from the two prerequisites. Initially target the PWA branch, then refresh the stack after #1 lands. Keep the previously unregistered worker off main until the combined head preserves docs navigation. Do not mutate either existing PR branch.

- **Owns:** `package.json`, `package-lock.json`, `.github/workflows/ci.yml`, `Dockerfile` build dependencies/runtime compatibility, and only the Astro config, integration markup, content migration, or verification script edits needed for Astro 7. Own return handoff.
- **Versions:** npm stable metadata confirms Astro 7.4.14 (Node >=22.23.4), @vite-pwa/astro 2.0.5 (supports Astro 7), @astrojs/react 7.1.9 and @astrojs/check 0.9.12. Keep direct dependency edits minimal. Do not upgrade unrelated packages.
- **Verify:** clean plain `npm ci` on Node 22.23.5 or later in the Node 22 line, resolved package versions and dependency tree, `npm run check`, `npm run check:docs`, `node scripts/check-pwa.mjs`, `npm run test --if-present`, and `git diff --check`. Run a local container build if available and practical without credentials. Report if any coverage is only artifact-level.
- **Merge order:** #1 first, then the upgrade into #7, then #7 to main. Require exact-head review and hosted CI at each integration step. Integrate the updated manifest and lockfile when restacking #2–#4. No direct deployment.
