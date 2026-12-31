# Local editor browser regression check

Use Node 22.23.5 and a built editor. Install the pinned optional browser runner
outside the checkout. This does not change the application dependencies or CI.
The PDF comparison needs Poppler's `pdfinfo` and `pdftoppm` on PATH.

```sh
pnpm install --frozen-lockfile
pnpm run check:docs
runner_dir=$(mktemp -d)
npm install --prefix "$runner_dir" --no-save --package-lock=false playwright@1.64.1
"$runner_dir/node_modules/.bin/playwright" install chromium
CHORDEE_BROWSER_MODULES="$runner_dir/node_modules" \
CHORDEE_BROWSER_PROOF="$(mktemp -d)" \
node scripts/check-editor-browser.mjs
```

The runner serves `dist` on port 5293 with HTTP caching disabled. It uses fresh
Chromium contexts, blocks external requests, and serves the read-only chart from
an intercepted local fixture. For offline checks the server drops connections
while the browser keeps its installed worker and Cache Storage. A separate
online context or normal preview cannot substitute for the warm offline reload.

The check saves request logs, the two unsigned downloads, rendered PNG pages and
JSON evidence under `CHORDEE_BROWSER_PROOF` (default
`/tmp/chordee-editor-browser`). Use a fresh directory for each run. Set
`CHORDEE_DIST` for an alternate built directory or `CHORDEE_BROWSER_PORT` if
5293 is busy. To open the static test server for a manual local preview, use
`node scripts/check-editor-browser.mjs --serve`.

The New Chart replay also uses an actual non-loopback HTTP origin where Chromium
has `getRandomValues` but no `randomUUID`. It uses the machine’s first non-loopback
IPv4 address by default. Set `CHORDEE_HTTP_HOST` to use a particular local
interface, or pass `--http-only` to run just this replay on a separate build.

Use `--mobile-entry-only` on a candidate build to replay the mobile chord
editor at 320×568, 375×667 and 390×844 (touch, DPR 2). The replay checks the
populated score and all primary key rectangles before and after Next, captures
screenshots, and exports the typed and keypad results as JSON. The default
suite also runs this replay alongside desktop, read-only and offline checks.

For 0014's broken baseline, build commit
`152179dc9420e7a2aeb9663c7fcee35f2bdb5234` separately and point
`CHORDEE_DIST` to its `dist`. Run this version of the runner with
`--mobile-entry-baseline`. It verifies the editable score loaded and records
the expected failure of the same mobile-field and slash-bass presence
assertion used for the candidate.

Use `--mobile-review-fixes` to replay the two PR #16 review fixes at 320×568:
edits after a bass walk, and edits of a Nashville-only slot in Chords display.
For the broken comparison, build `ece2e6c8c353b454f4b46d79b9219ec4a0bcb0b0`
separately, set `CHORDEE_DIST` to that build, and run
`--mobile-review-fixes-baseline`. It checks that both old symptoms are
reproduced. The default suite includes the fixed replay and compact desktop
parity.

Use `--mobile-partials-only` for the 0015 replay. It checks the populated
320×568 and 390×844 dock in light, dark and high contrast, then replays the
advanced options, typed-conflict and Undo journeys. It saves the computed
colours, screenshots and exported chords to the proof directory. For the
before comparison, set `CHORDEE_DIST` to a build of
`f16bfd292fdc039e832c5e2112ad18dcc3e63911` and pass
`--mobile-partials-baseline`. The default suite includes the candidate replay.

Use `--mobile-partials-review` to replay add2 tap order, staged draft entry, and
imported add2 quality. It also compares pressed and unpressed disabled keys on
a local read-only share fixture and an imported 6/9 chord. Set `CHORDEE_DIST`
to the build of `8854ec2ae104ff83749034754fdfa4ea01e4811e` and pass
`--mobile-partials-review-baseline` to reproduce both review findings. The
candidate replay is included in the default suite.

Use `--mobile-partials-extended` for 0016 at 320×568 and 390×844. It checks
upper-degree order and replacements, one-step Undo, unmodified imports and
rejected text, suspended builder and typed entry, JSON and Markdown exports, and
the notation rendered into the 390px PDF.
The default suite also runs it. For the before comparison, set `CHORDEE_DIST`
to a build of `44a31c637ef7696355ea267da88c565723e0eef6` and pass
`--mobile-partials-extended-baseline` to reproduce both conflicting degrees,
the old order, and the unavailable seventh.
