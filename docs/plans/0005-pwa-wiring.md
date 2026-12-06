# Plan 0005 — PWA wiring

[Spec](../specs/0005-pwa-wiring.md)

- **Base:** current main at `0738c9b64d060d2753a5a6b3df4de3bdeef3b3e1`. No code overlap with #1 or #2–#4.
- **Owns:** `astro.config.mjs`, `src/layouts/Layout.astro`, `src/pages/index.astro` only if needed for wiring, and `scripts/check-pwa.mjs`. Own return handoff.
- **Verification:** use Node 22 and `npm ci --legacy-peer-deps`; run `npm run build`, `node scripts/check-pwa.mjs`, and `git diff --check`. Show the check fails on a copy or fixture missing the registration.
- **Merge order:** after #1 provides CI, integrate [0007](0007-astro-7-upgrade.md) so the newly registered worker does not substitute the editor for uncached docs navigations. Verify and review that combined head before merging to main.
