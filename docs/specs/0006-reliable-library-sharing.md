# 0006 — Reliable Library sharing and forks

- **Status:** approved for the review fixes
- **Plan:** [0006-reliable-library-sharing](../plans/0006-reliable-library-sharing.md)

A denied visibility update must not show a success link. Owners need the revoke action the app promises. A Community fork must save only the selected document. A public author label must not use an account email.

- **AC1:** A missing owned save, denied visibility update, or failed shortcode change produces a clear error and no success link in Share or PDF export. Successful operations retain their existing link format. Use only the existing app-user authorization, and do not label a multi-request flow atomic.
- **AC2:** In Your Charts, a signed-in owner can make a shared chart private. Show success only once confirmed, update the Library state, and preserve the currently open editor document. A later non-owner resolve must reject the now-private save in fixtures. Report live backend access unverified.
- **AC3:** Fork only a validated payload from the requested Community record. On a missing, denied, malformed, or unavailable source, leave the active document and personal Library unchanged and show the failure. On success open the saved independent copy.
- **AC4:** The Community query doesn't request email. Use a public name or a neutral label, and distinguish a failed catalogue request from a successful empty response.
- **AC5:** Independent tests use synthetic fixture responses and make no live writes, log no credentials, and cover errors, success, and current-document preservation.

Out of scope: backend policy changes, collaborative editing, changing sharing roles, installing live secrets, or accepting client-side flags as server authorization.
