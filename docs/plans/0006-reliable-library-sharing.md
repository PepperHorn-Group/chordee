# Plan 0006 — Reliable Library sharing and forks

[Spec](../specs/0006-reliable-library-sharing.md)

Wait for the reviewed document-transition stack to land. Build on the explicit trusted document-open API and Vitest. Use one implementer for the shared Library surfaces.

- **Owns:** `src/lib/cloudShare.ts`, `src/lib/library/{librarySchema,registry,publicLibraryPlugin,userLibraryPlugin}.ts`, `src/components/library/Library.tsx`, affected share messages in `src/components/share/ShareDialog.tsx`, and adjacent focused tests. Change caller error handling in the PDF dialog only if tests show the existing boundary doesn't surface errors.
- **Depends on:** 0001 and the 0002–0004 stack. Before dispatch pin the merged main SHA and record the specific API verified on that base.
- **Verify:** Node 22, the standard install, type check, docs and application build, full tests, and mocked HTTP cases for AC1–AC5. Code or mocked proof is not a live Directus permissions test.
- **Merge order:** after the document stack, with exact-head cross-model approval and green hosted verification.
