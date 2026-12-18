# CupiLupi cutover

Deploy the game UI on GitHub Pages; use Convex for accounts, settings and
progress. Do not copy the private trial artifact wholesale onto public Pages.
It includes internal pages and private migration code. No profile rows,
credentials, session tokens or binding values in source or build artifacts.

Publish the archive under /old/ using the existing legacy Convex connection,
and preserve the existing namespace. Do not replace /react/ or the project
root until the new site passes authenticated family tests.

Authorize the data transfer from the existing parent identity. Bring the
linked tablet profile and account child profile under the same verified
parent, keeping their distinct IDs, revisions, settings and progress. Run the
copy server-to-server. Do not copy session tokens or recovery challenges.
A dedicated staging inbox validates the bytes and refuses conflicting
retries; it is not a sign-in or live progress API.

Before promotion, re-check current source revisions and compare the
destination readback, verify access isolation, sign-in, save, reload, child
switching and old bookmarks. Keep the existing source and rollback intact.

## Isolated cloud preview

The cutover branch's preview workflow reads only the GitHub Actions secret
`CUPILUPI_CONVEX_PREVIEW_DEPLOY_KEY`. It accepts a Convex preview-scoped
key, never the existing deployment key. It neither uploads Pages files nor
copies any family data. Without the secret, tests still run but deployment
is explicitly skipped. Use a project with an isolated preview deployment
and no real profiles. After deployment, run a generated fixture on this
preview and verify account isolation, resume after reload and revision-safe
writes; an Actions run without the preview deploy step is not verification.

After the pin-locked CLI completes its named preview deployment, CI checks
the unauthenticated session and parent profile queries against the URL
printed by that exact successful command. No user or deployment credential
is sent by the smoke test. An unrecognized CLI result, unavailable function,
or unexpected response fails the check; a missing key is explicitly marked
as not deployed. This is a guest baseline, not authenticated family testing.

With a known seeded test child in the **same** isolated preview, use its ID
only in `CUPILUPI_PREVIEW_SYNTHETIC_CHILD_ID` and run
`node scripts/cupilupi-cutover/smoke-preview.mjs <fresh successful preview deploy log> --synthetic-child`.
This additionally requires a guest read to return null and the attempted
unauthenticated save of deliberately invalid fixture data to return
`forbidden` before validation. Never use an ID from a live deployment.
See [Convex preview deployments](https://docs.convex.dev/production/multiple-deployments)
and the [public Functions HTTP API](https://docs.convex.dev/http-api).

## Parent shell fixture (not a release artifact)

Assemble from the confirmed private v77 client checkout using
`scripts/cupilupi-cutover/assemble-parent-preview.mjs` and a single ES
module bundle of `react/src/features/cupilupi/pagesBridge.ts`. Never copy
the original Site wholesale, the private HTML, or arbitrary asset paths.
The assembler picks the existing form and profile styles and only the
selected assets, removes the local demonstration path, and emits a
non-publishable manifest. The module redirects the parent's ordinary
account and progress requests to Convex while leaving window.fetch and all
unrelated modules alone. The baseline shell can optionally mount the child fixture; guarded parent
profile edits and child coverage are described below. It keeps credentials in memory while the
production same-origin storage model is being reviewed.

Run the offline Playwright fixture with a browser executable and the
assembled directory built with `https://synthetic-fixture.convex.cloud`.
It intercepts requests without starting a server, verifies the v77 parent
styles and scoped Convex read at 360/810/1280 pixels, and ensures seeded
legacy storage is neither displayed nor overwritten by the new shell.
The archive and final redirects still need an integrated release test
with old bookmarks and the independent recording shortcut.

For the offline archive half of this check, pass an optional fourth command-line
argument (after the preview bundle and browser executable) pointing to a
separate legacy build with `CUPILUPI_LEGACY_BASE=/lauricka-hry/old/` and
`VITE_ENABLE_CONVEX_BACKUP=false`. The fixture proves that the parent
preview does not change the seeded record and that /old/ reads its saved
four-star result and routes to /old/yi. It does not emulate final Pages
redirect behavior or the live archive's authenticated cloud backup.

## Partial child fixture (also not a release artifact)

Build with `node scripts/cupilupi-cutover/build-child-preview.mjs <reviewed
Glass checkout> <new child bundle dir>`. The assembler accepts this bundle
as its optional last argument and mounts the existing Čísielka/Písmenká
components only after a verified child session. The games use an in-memory,
serialized, revision-checked store; the bundle removes the unscoped storage
functions and fails shut if a store is missing. Do not expose this fixture on
Pages: the full child catalog, durable session strategy, complete parent
operations and live cloud checks are still required.

`test-child-preview.py` plays an actual round in both components against a
mocked Convex endpoint, then reloads, reauthenticates and saves again. It
checks persisted synthetic progress, no reads or changes to the seeded
legacy record, and no browser-stored credentials. Testing audio behavior is
not the same as validating pronunciation or Safari media autoplay.

For PP 4.1 and PP 5.1, run `test-child-preview.py … --letter-unlock`.
The original Glass game unlocked lowercase on the last eligible uppercase
letter, not on completion of every persisted letter. After save and new
login, lowercase was available and old accented scores stayed attached
to their original letter and form. Backend progress rules independently
reject lowercase changes before the unlock and accept them afterward.
The HUPS-inspired order is a default, not a curriculum requirement.
Audio replacement, native Safari and live Convex are not covered by this
synthetic regression.

The preschool fixture also mounts the existing Plus/Mínus and Mini kvietky
components. Their authored screens and arithmetic-stage rules remain in use;
build overlays remove fallback browser progress and pass a verified child
store explicitly. An offline browser run with `--math` completes 10 real
examples, plants a synthetic seed, solves two examples through a watering
step, verifies retained facts and unchanged legacy state, and rechecks the
number and letter games. These are not claims about real profiles, device
media playback, the whole school catalog, or production release readiness.


For grade 2 and above, the fixture offers the original **Mäkké či tvrdé?**
and **Mäkké, tvrdé, obojaké** quizzes from the same grade catalog.
The game score uses the authenticated child’s `games.player` record; a lower
score or a second render never overwrites the saved best. Existing level
history, other games and the archived pyramid checkpoint are preserved.
The reviewed quiz uses the same prompts, answers, scoring and reward screen,
but mounts inline instead of starting the legacy app. The child bundle does
not import legacy persistence and keeps sound preferences in memory.
An offline browser run with `--school` finishes both real quizzes and checks
their scores on reauthentication plus the untouched synthetic legacy seed.
This still leaves the rest of the school catalog, durable sign-in, and
live Convex verification open.

## Parent child-profile edits

The fixture now connects the existing parent editor to Convex. The server
allows only display name, optional birth date, grade and gender. It verifies
ownership and the current parent password in the same transaction and uses
the existing password verification limits. No unlock token, archive write,
child credential change, or progress revision is issued. A separate
`--edit` browser regression selects the actual month picker, verifies an
incorrect password leaves the child's profile unchanged, then saves all four
fields at 360/810/1280 px. The synthetic Convex test also rejects an
unauthenticated request, a child, another parent, a non-leap birth date and
a rate-limited attempt; only the intended child's profile changes.

## One-use parent transfer form

Pass `--enrollment` to the fixture assembler to add a private test entry to
the existing sign-in screen. The operator uses an already-issued one-use
code and picks a new password; this is not open registration. The form
submits to Convex without putting the code in a URL. The client confirms
the returned session is for the expected account and role before retaining
it in memory. The form clears the values on submission, and the transfer
does not write credentials to shared-origin browser storage.

Run `test-parent-preview.py <bundle> <browser> --enrollment` to verify the
parent receives both synthetic profiles, wrong and consumed codes return
no profiles, ordinary login still works, and the archive storage is
unchanged at 360/810/1280 px. This does not create real accounts or
provision credentials, and a real rehearsal still requires the isolated
Convex preview and authorized source-side code issuance. Normal fixture
builds leave the enrollment entry off.

### Multi-level school games

The partial grade-3 fixture also starts the original **Cudzie slová** and
**Doplň i/y** activities. They preserve legacy per-level plays and extra
archived level records, unlock levels only from saved stars and use no
development unlock hook. The server merges best stars and existing level
history monotonically for child writes. Any future authorized reset must
be a separate guardian operation, not a side effect of saving a round.

`--levels` completes both authored first levels in the browser, verifies
the saved score and preserved archive, and confirms the next level stays
unlocked after reauthentication. The fixture still does not contain the
full school catalog.

The written math options use the authored **Plus a mínus do 20** and **Plus
a mínus do 100** rounds. The existing grade catalog admits only the
appropriate range (3 original entries at indices 0–2, 7 at indices
3–9). A grade change does not erase earlier results. Isolated
`--written` browser regression solves all five examples in both rounds,
including an answer of exactly 100; the numeric keypad stays in view
at 360×640 portrait and 850×430 landscape in this fixture. After a
simulated downgrade only the lower route is offered, with older and
higher-level scores preserved. This does not verify native Safari.

**Násobenie do 5** and **Delenie do 5** use the original questions,
hints, level rules and keypad. Results are committed to their existing
per-child level IDs. Both share the original adaptive answer algorithm
and update the child's existing multiplication/division fact evidence.
A correct answer after a mistake cannot earn first-attempt credit, and
zero questions still count in the round but do not enter the 1–10 adaptive
table. Old mastered facts, completed levels and play-count history are
preserved. The isolated build intentionally does not start the legacy
Block Out reward or smiley store; those still need a separate integration.
`--facts` tests full rounds, a wrong answer and correction, correct
evidence counts, reload, and the unchanged legacy browser record.

**Krát a deleno** uses the original adaptive round sampler with the same
child's shared fact history and retains the best round score. It does not
start the legacy player, local smiley collection, or data reset. The
`--adaptive` regression does a ten-question round with a previously
mastered fact skipped, confirms newly mastered evidence after signing in
again, verifies the fully mastered screen makes no writes, and hides the
game below grade 3. This is an isolated fixture, not a public release.

**Vybrané slová po B** uses the authored nine levels, original prompts,
hints and rules, and the original five-star unlock. Only the B module is
available in this fixture and is labeled accordingly. It is offered from
grade 3. New scores use the existing child's `games.player.vybraneB`
without modifying other Vybrané slová records, archived level counts, or
play history. `--words-b` plays all eleven first-level prompts, verifies
five-star unlock and the saved record after a new login, and checks that
the game is absent in grade 2. Block Out and later letters are not bundled.

**i/y po d, t, n, l** mounts the original three-level grade 2 game and
its authored consonant filter. `--dtnl` completes a six-word round through
the normal UI, verifies five-star unlock after a new login, and checks
grade 1 exclusion and grade 2–3 availability. Results use the existing
`games.player.glass_dtnl_zaklady` lane, without combining it with the
different `doplnovacky_dtnl` game or altering archived counts.

## Offline Pages URL rehearsal

Use `assemble-route-rehearsal.mjs <sealed synthetic frontend> <legacy /old/
build with all cloud flags off> <new rehearsal directory>` and run
`test-route-rehearsal.py <rehearsal directory> <Chromium executable>`.
This creates literal static entry documents and a custom 404 under a
synthetic origin; redirect scripts refuse to run on production hosts.
The rehearsal preserves the existing public pointer to the private audio
studio without opening it or copying its contents.

The browser verified `/react`, `/react/`, and `/react/index.html` reach
the new sign-in screen with old query/fragment removed; a deep and an
HTML bookmark open the archived game; the compiled archive shows the
seeded score while the root never reads it. Unknown paths and missing
assets stay 404. The test covers browser navigation through the
assembled files, not GitHub's serving behavior; it emulates directory
normalization and [the Pages custom 404](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site).
No publication workflow includes this fixture. Actual Pages smoke
tests remain necessary before switching the real URLs.
