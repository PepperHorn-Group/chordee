# 0012 — Respect upper extensions during chord playback

Status: approved for implementation on user report.

The editor stores chord extensions. The playback resolver reads only root
and quality, and library presets can skip pitches encoded in an upper
extension quality. Match the notes sent to the player to the written chord.

## Acceptance

- The default piano audition of Ebmaj7b9 includes the flat ninth (Fb, played
  at the pitch of E above the octave). Verify explicit sharp eleventh, flat
  and sharp ninth together, and 13th examples. Take extension spellings from
  the existing parser and keypad. Do not change notation or chord storage.
- Keep compound tensions above the root where range allows. Alterations
  replace their corresponding unaltered degree when present, double
  alterations such as `b9#9` keep both notes, and omissions are honored.
- A selected repeat voicing must not silently fall back to a preset that
  loses the written extension. Keep explicit tensions when trimming guitar
  voicings within the instrument's existing range and note limit wherever
  possible. Preserve ordinary chord voicings and slash-bass handling.
- Assert actual MIDI notes dispatched to the sampler using a local fake,
  for both instruments and repeated voicing selection. Keep the existing
  verification green. No live audio service, deployment or physical
  sound claim is required.

Source: operator playback report. GBrain: `projects/chordee`.
