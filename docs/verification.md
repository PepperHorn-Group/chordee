# Local verification

Use Node 22.23.5, matching CI and Docker. Astro 7.4.14 requires at least 22.23.4.

```sh
npm install --global pnpm@10.33.0
pnpm install --frozen-lockfile
pnpm run check
pnpm run check:docs
node scripts/check-pwa.mjs
pnpm test
```

`check:docs` builds the editor and checks every docs article and index link. The PWA check verifies the generated manifest, single root service worker registration, chart fallback, and docs route exclusions. Run the Vitest suite as a separate check.

The old Astro 6 workflow required `--legacy-peer-deps`; don't carry that flag forward. [PR #7](https://github.com/pepperhorn/chordee/pull/7) and [PR #8](https://github.com/pepperhorn/chordee/pull/8) restored plain lockfile installs. Fresh merged-main verification at `bd7c6bd` passed the npm checks in use at the time. The optional test command had no package test script at that head. The subsequent document stack landed at `f7298f4` with 12 Vitest tests, and the full check set passed on a clean archive of that commit. The sharing and Library changes at `8062515` passed the same clean check set with 41 tests. No credentials are needed for local verification. Artifact checks don't establish browser install behavior or live deployment behavior.
