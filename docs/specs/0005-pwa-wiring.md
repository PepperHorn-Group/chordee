# 0005 — Wire up the Chordee PWA

- **Status:** approved for the review fixes
- **Plan:** [0005-pwa-wiring](../plans/0005-pwa-wiring.md)

The build already emits the Chordee manifest and service worker, but the editor does not advertise the manifest or register the worker. Keep the existing intended PWA and wire these files into the editor.

- **AC1:** The built editor HTML links the generated manifest and loads exactly one worker registration path. The registered worker is the generated one, at the existing app scope.
- **AC2:** An artifact check verifies the files and wiring, and fails when the manifest or registration is removed. The hosted Nginx routing and ordinary online editor navigation remain unchanged.
- **AC3:** The worker's navigation fallback is bound to a valid precached editor URL. Do not promise offline cloud saves, authentication, full fonts, or uncached charts.

Use the existing integration and its documented registration mechanism. No dependency/lockfile edits, CI changes, backend writes, credentials or deployment. Device install and browser replay remain separate proof if no browser work is requested.
