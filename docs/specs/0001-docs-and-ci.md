# 0001 — Astro docs and PR verification

- **Status:** approved for the merge-when-green workflow
- **Plan:** [0001-docs-and-ci](../plans/0001-docs-and-ci.md)

The current build can pass with no docs article routes. Repair the Astro 6 content loader and require a reproducible check for PRs before merging the draft stack.

- **AC1:** The clean build emits the docs index and one rendered article for each source document. The route check fails if any expected article or index link is absent.
- **AC2:** One GitHub Actions job on pull requests uses Node 22, installs the committed lockfile using the same peer-dependency mode as the Docker build, type-checks, builds and checks docs, and runs package tests whenever the test script exists.
- **AC3:** The PR check uses no application credentials and neither edits nor triggers deployment configuration.

Keep the current peer override explicit. Dependency compatibility upgrades, runtime permissions, and deployment are out of scope.
