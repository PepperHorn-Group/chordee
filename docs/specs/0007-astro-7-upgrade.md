# 0007 — Upgrade to Astro 7.4.14

- **Status:** approved by user request
- **Plan:** [0007-astro-7-upgrade](../plans/0007-astro-7-upgrade.md)

Upgrade Chordee from its locked Astro 6.2.0 to the npm stable tag as verified on 2026-12-06, Astro 7.4.14. Preserve the docs recovery and PWA registration already under review.

- **AC1:** The resolved lockfile and runtime report Astro 7.4.14. Declare Astro's Node floor (22.23.4 or later) and keep CI and the Docker build on a compatible Node version.
- **AC2:** A clean Node 22 install runs with plain `npm ci`. Use a released Astro 7-compatible PWA adapter. Update the React integration or checker only as needed for Astro 7 compatibility. Remove obsolete peer workarounds from CI and Docker once plain install and the build are proven.
- **AC3:** Type check and a production build pass. The docs check verifies all article routes and index links. The built editor loads one manifest and one worker registration, and the PWA artifact check still verifies the intended root fallback. Preserve app behavior and host routing.
- **AC4:** The upgraded CI job actually passes on the exact reviewed head, including package tests if present. No live secrets, deployment, Directus calls, unrelated package refresh, or replacement of application features.

[Release](https://github.com/withastro/astro/releases/tag/astro%407.4.14) · [Astro 7 upgrade guide](https://docs.astro.build/en/guides/upgrade-to/v7/)
