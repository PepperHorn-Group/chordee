# Local verification

Use Node 22 (at least 22.12), matching the Docker build.

```sh
npm ci --legacy-peer-deps
npm run build
npm exec -- astro check
```

The install flag matches the existing Dockerfile. A clean install without it fails because the locked Astro PWA integration does not declare support for Astro 6.

At baseline commit `0738c9b`, the static build passes. It warns that the docs collection is empty and emits only the docs index, with no article routes. The Astro check fails on the legacy collection entry render call. Until the docs migration lands, ph-orch uses the build as its passing verification command. Run the check separately to see whether a change adds new diagnostics.

There is no automated test script or GitHub Actions workflow at this baseline. The static build does not verify browser behavior, Directus permissions, or deployed behavior. No credentials are needed for this local verification path.
