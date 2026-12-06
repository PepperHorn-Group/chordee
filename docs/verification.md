# Local verification

Use Node 22 (at least 22.12), matching the Docker build.

```sh
npm ci --legacy-peer-deps
npm run build
npm exec -- astro check
```

The install flag matches the existing Dockerfile. A clean install without it fails because the locked Astro PWA integration does not declare support for Astro 6.

At the original baseline commit `0738c9b`, the static build passes. It warns that the docs collection is empty and emits only the docs index, with no article routes. The Astro check fails on the legacy collection entry render call. That baseline predates the docs fix.

After [PR #1](https://github.com/pepperhorn/chordee/pull/1), on main at `d0d8116`, the PR workflow runs the Node 22 install, `npm run check`, `npm run check:docs` (which builds the app), and `npm run test --if-present`. An isolated post-merge build verified all seven docs article routes. No test script exists on this head. The static build does not verify browser behavior, Directus permissions, or deployed behavior. No credentials are needed for this local verification path.
