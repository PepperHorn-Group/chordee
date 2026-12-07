# 0012 — Resolve sounding extension notes

- **Depends on:** none. Start from current main after #12.
- **Owns:** `src/lib/voicings/bridge.ts`, nearby voicing helpers/tests as
  needed, and `src/lib/plugins/playback/audio-engine.ts` with a focused
  sampler-contract test. Owns own handoffs. No keypad or browser runner edits.
- **Approach:** use the full stored chord when resolving the played tones.
  Preserve actual octave information for compound extensions, respect the
  existing chord vocabulary, and reconcile or skip unsuitable presets.
  Feed the resulting notes to the existing instrument and bass engine.
- **Verify:** Node 22.23.5, plain npm ci, `npm run check && npm run check:docs && node scripts/check-pwa.mjs && npm test`.
  Test the exact user chord, corresponding upper-extension qualities without
  separate tokens, variants, instrument/range bounds, older basic voicings
  and explicit slash bass. Document the tested MIDI and remaining audio limits.
  See the [spec](../specs/0012-play-chord-extensions.md).
