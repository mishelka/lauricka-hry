# CupiLupi cutover

Deploy the game UI on GitHub Pages; use Convex for accounts, settings and
progress. Do not copy the private trial artifact wholesale onto public Pages.
It includes internal pages and private migration code. No profile rows,
credentials, session tokens or binding values in source or build artifacts.

Keep the old game at /react/ on its existing legacy Convex connection and
preserve its namespace and the existing /old/ compatibility path. The old
home gets an explicit link to the new sign-in at the project root, never an
automatic redirect. Keep the link disabled in legacy builds until release.
Do not replace the root until authenticated family tests and real-data
validation pass.

Authorize the data transfer from the existing parent identity. Bring the
linked tablet profile and account child profile under the same verified
parent, keeping their distinct IDs, revisions, settings and progress. Run the
copy server-to-server. Do not copy session tokens or recovery challenges.
A dedicated staging inbox validates the bytes and refuses conflicting
retries; it is not a sign-in or live progress API.

Before promotion, re-check current source revisions and compare the
destination readback, verify access isolation, sign-in, save, reload, child
switching and old bookmarks. Keep the existing source and rollback intact.

For a late source save, compare the current owner-private fingerprint to
the expected pre-handoff receipt. If it differs, do not use the older code.
An operator may use the internal `replaceUnpromotedStage` for exactly the
same source children, with the old fingerprint as a compare-and-swap
guard. No already-promoted family can be replaced. Issue a new one-use
grant on the fresh snapshot and recheck the readback; the old grant is
no longer valid. Rehearse this with synthetic data. This does not lock the
source across services: the real cutover needs a short verified quiet
interval or a source-side write fence before the final handoff.


## Isolated cloud preview

The cutover workflow accepts a preview-scoped Convex key, never the existing
deployment key. It neither uploads Pages files nor copies real family
data. The isolated CI test uses two generated child profiles and a generated
guardian. It verifies one-use enrollment, actual authenticators, separate
progress, write denial for other roles, stale-write refusal, and persistence
after login. It checks readback of promoted data against the staged
fingerprint, including both profiles, progress, revisions and settings.
Any changed copy is reported without rewriting the destination.

## Known launch gates

- The current frontend assembly is intentionally a non-publishable fixture;
  finish a reviewed public build from the approved app surfaces. No private
  Site bundles or results may be copied unreviewed into the public repo.
- Parent enrollment with a one-use transfer ticket is tested. Password
  change and one-use recovery now have isolated backend and browser coverage;
  real Gmail delivery is still disabled and unverified in Convex. Ordinary
  new registration, activation and adding children still need end-to-end
  coverage. Sessions currently live in memory; do not persist tokens where
  the same-origin old game can read them. Verify supported Safari behavior
  instead of calling re-login automatic.
- The production deployment is separate from the temporary preview. The
  old game remains on its current deployment. Configure the new production
  runtime before migration, deploy the authenticated transfer adapter in the
  private source, and keep a rollback route. Use read-only original snapshot
  checks and the staged/promoted receipt for both children before switching
  the Pages root. Never use preview as the destination for real profiles.
- Exercises absent from the partial child fixture, unreviewed game rewards,
  account operations, and missing audio/UX verification must not disappear
  silently from a release.

## Parent passwords

The Convex password flow uses the signed-in parent's current password for
changes; recovery is initially restricted to the configured existing
verified mailbox. Reset codes are single-use, stored hashed, expire in
15 minutes, and are not put in a query string or browser storage. Both
successful paths revoke that parent's existing sessions without touching
child accounts or their progress. The test browser exercises request,
fragment handling, reset, change and sign-out at 360/810/1280 px with
mocked network. No production mail or mailbox credentials are included.

For an approved Gmail setup, set the Convex-only
`CUPILUPI_PARENT_RESET_ENABLED`, `CUPILUPI_RESET_RECIPIENT`,
`CUPILUPI_PUBLIC_URL`, `CUPILUPI_GMAIL_FROM` and scoped OAuth values
`CUPILUPI_GMAIL_CLIENT_ID`, `CUPILUPI_GMAIL_CLIENT_SECRET`,
`CUPILUPI_GMAIL_REFRESH_TOKEN`. Never pass those values to GitHub Pages,
logs, or client assets. Enable the password-mail link in the release build
only after reviewing the verified production configuration and return URL.
The fixture flags `--password` and `--password-mail` are not release approval.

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

**Vybrané slová po B, M, P, R, S, V a Z** use the original authored
nine-level games, prompts, explanations and five-star unlock. Each letter
retains a distinct original progress record. The B browser regression
plays all eleven first-level prompts; the M–Z regression plays all 48
first-level prompts, verifies that no other letter is changed, checks
archived counts, and confirms stars/unlock after re-login and grade 3
visibility. Repetition and Block Out rewards are still not in the fixture.

**i/y po d, t, n, l** mounts the original three-level grade 2 game and
its authored consonant filter. `--dtnl` completes a six-word round through
the normal UI, verifies five-star unlock after a new login, and checks
grade 1 exclusion and grade 2–3 availability. Results use the existing
`games.player.glass_dtnl_zaklady` lane, without combining it with the
different `doplnovacky_dtnl` game or altering archived counts.

**Doplňovačky d, t, n, l and B** keep their separate grade 3 menu and
authored 13- and 9-level word groups. The `--fill-variants` rehearsal
answers every word from the first level of each original group, verifies
independent five-star unlock and readback after re-login, preserves the
archived level counts, and keeps grade 2's distinct d/t/n/l introduction
available without showing the grade 3 menu.

## Offline Pages URL rehearsal

Use `assemble-route-rehearsal.mjs <sealed synthetic frontend> <legacy /react/
build with all cloud flags off and VITE_CUPILUPI_NEW_GAME_LINK=true> <legacy
/old/ build with cloud flags off> <new rehearsal directory>` and run
`test-route-rehearsal.py <rehearsal directory> <Chromium executable>`.
The old home stays at `/react/`; clicking the explicit link opens the new
sign-in. Known legacy deep URLs and the existing `/old/` archive are kept.
Unknown paths and missing assets stay 404. The public audio studio pointer
is reproduced without opening it or copying its private contents.
This is a non-publishable fixture; actual Pages and Safari checks remain
necessary before switching the real root.

## Adding a child after rollout

The staged Convex mutation requires the signed-in parent and their current password,
creates an independent empty profile, and leaves saved child progress intact. A
retry uses the same opaque request ID. PIN enrollment remains a separate parent
action. The capability is off unless explicitly enabled; exercise it only on the
isolated synthetic preview until the complete release is verified.
Before a real cutover, leave it off for the baseline migration receipt and readback.
The old site's password-based child form is not the final CupiLupi PIN workflow.

The non-publishable parent assembly can use `--add-child` for the reviewed
profile form (no password for a child). `test-parent-preview.py … --add-child`
checks 360, 810 and 1280 px, date parts, wrong parent password, one idempotent
retry after a dropped response, both profile cards, setting a PIN separately
through Access Management, and untouched legacy storage. These browser
checks intercept requests with synthetic data; the deployed Convex mutation
is verified separately. Nothing here enables the form in GitHub Pages
production or supplies a production/Safari release check.

## Parent registration preview

This is an isolated backend exercise, not a feature enabled in production.
The switch is off unless explicitly enabled and accepts only reserved
`cupilupi-signup-…@example.invalid` fixture addresses. Delivery builds a
sample message but makes no network request. Activation proves possession
of the one-use mail link **and** the registering browser secret (or the chosen
password on another device); a mail preview/scanner cannot activate an
account. There is no sign-in before activation. Resend invalidates the first
link, expired links cannot activate, and an existing parent email or a pending
family migration is not linked or overwritten. A new approved signup has an
empty independent family record.

Before any non-fixture rollout, finish the verified Gmail sender and final
branded template, production anti-abuse limits, and production scheduling.
Do not enable real signups by renaming the preview switch.

The prior draft implementation provisioned an app user and a Convex Auth
password immediately. The installed v2.1 password component exposes set and
verify but no password-deletion mutation. The revised preview instead holds
an app-owned draft and a salted Argon2id verifier, using the same pinned
password-hash library as Convex Auth. A mail link confirms the address; only
the first successful, explicitly password-backed sign-in creates the actual
account, family and long-lived credential, and removes that draft in the same
transaction. No recoverable password or account credential is kept pending.
A daily bounded job only removes draft/app throttle rows after their deadlines.
A draft can be retained at most six calendar months before cleanup, without
extension on a resend; the email proof is valid for just 24 hours. Old fixture
tables remain untouched; before production migration confirm no provisional
credential was created by the superseded prototype. Its deployment never
enabled real signup or delivery.

Sources: [Convex Auth email/password](https://docs.convex.dev/auth/convex-auth/methods/email-password)
and the installed version's `src/components/password/public.ts` exports.

The reviewed parent fixture accepts `--signup` and is still marked
non-publishable. Run `test-parent-signup-preview.py` against its output at the
same time as the existing parent form regressions. The signup test covers
360/810/1280 px, mismatched passwords, mailbox-confirmation and login,
automatic activation in the same live document, and re-entry of the
**original** password in a new tab or browser. The link fragment is removed
before calling Convex, the fixture opts out of referrers, and the signup
browser proof is kept in memory only. There is no password or signup secret in
local/session storage, no material from a real mailbox, and no new claim of
Safari, real mail delivery, or production readiness.

## Activation email delivery rehearsal

The activation renderer uses the selected full CupiLupi wordmark **01, side by
side** as a metadata-stripped inline PNG (no remote image or tracking pixel),
a Slovak multipart plain-text/HTML layout, one CTA, and a one-use activation
fragment on the pinned Pages root. The preview renders the same message
against the reserved synthetic host and does not send it. Isolated Gmail
tests use a reserved recipient, dummy credential strings and an injected
transport; they check the exact send-only scope, URL, recipient and MIME
format described in the [Gmail sending guide](https://developers.google.com/workspace/gmail/api/guides/sending).
There is no production activation sender action connected to this rehearsal.
Before rollout, verify the approved sender and real delivery with a separately
authorized test only after the stable release activation endpoint is ready.

## Exact Pages artifact gate

The production workflow currently still builds the old redirecting root;
green offline rehearsal is not a Pages release. The new
`package-release-pages.mjs` accepts a reviewed root distribution with a
source-revision-bound file manifest, exact approved Convex origin and strict
content checks. It prepares the actual candidate directory: new root, old
`/react/` with the opt-in link, independent `/old/`, old shortcuts, safe 404
routing and the existing recorder pointer. It rejects the root redirection,
preview/private fixtures, changed files, symlinks and missing legacy
opt-in. Tests use harmless made-up input bytes to check packaging itself.
Choose the same candidate directory for the release browser smoke and
`upload-pages-artifact`; never copy a different build after testing. No
production workflow or Pages root is switched here. The production-owned
full CupiLupi web entry and real auth/progress checks are still required.

The staged Pages workflow now keeps its legacy layout by default. Only an
explicitly approved exact commit revision selects the candidate mode. That
mode requires the checked-in production root builder, assembles
`public-release`, and runs the offline browser smoke on that same directory
before allowing its upload. If the builder or smoke does not pass, the release
is not uploaded. No revision variable has been set by this work.
`test-pages-release-candidate.py` opens the candidate through intercepted
requests at the real project path. It checks the signed-out root, the explicit
legacy link, legacy score and direct bookmarks, the private-recorder pointer
without fetching it, and dummy activation in a fresh browser context. A dry
run at 360/810/1280 px used throwaway new-root markup and the reviewed old
app builds to verify the gate, not to qualify the missing new production UI.
The throwaway new-root markup is never a commit, uploaded artifact or fallback.

## Repository-native root review

`cd react && npx vite build --config vite.cupilupi-root.config.mjs` now builds
an authored CupiLupi entry from this repository, without using the deployed
private Site, copying its bundle or mounting any real-user fixture. The
root currently gives distinct parent and child logins, a scoped roster or
own progress read, and a fresh-window email confirmation form. It refuses to
bind to a different or live Convex URL during this review. An offline test
`test-native-root-preview.py` at 360/810/1280 px exercises activation, both
roles, wrong-role rejection, sign-out and separation from legacy storage.

This authored entry is still incomplete. Before it can satisfy the exact
Pages gate, wire the release-capable approved Convex entry, full game
catalog and progress flows, full reviewed parent navigation/Profile features
and actual account email delivery. Its present test output is never a
deployable root, and the original game remains the public default.

Two original school games are now mounted by the native source entry:
Mäkké či tvrdé? and Mäkké, tvrdé, obojaké (eligible from grade 2). The native
build replaces their exact legacy-storage calls and uses only the signed-in
child's revision-checked Convex port. The old application still gets its
unchanged original source. The offline browser test completes both real
authored quizzes, then signs in again and verifies the score. It also
asserts pre-existing numbers, other school progress, and the old browser's
save remain unchanged. Other grades and games are still being connected;
this source review must not be uploaded as the production root.

The native source also includes the author's Preschool Plus/Mínus round,
adapted from reviewed Glass game source with the existing scoped arithmetic
store (no copied private Site assets or saved progress). Its ten problems
run at preschool level, save only to that child, and preserve the existing
numbers, letters and school results. The native browser smoke covers the two
school rounds and a complete separate preschool round at 360/810/1280 px.
Other preschool games and native parent management still need wiring before
the actual release candidate can qualify.

The repository-native parent profile now opens the roster, creates a child
only after password confirmation, edits the name, numeric date parts,
grade and gender, and sets a first child PIN in a separate form. No avatar
details, session credentials or imported progress are read from browser
storage. The offline browser verifies rejection of a wrong password, a
retry after an unobserved write with no duplicate child, the exact edited
date and the separate PIN, with all earlier synthetic role/game checks.
Changing a previously set PIN and a complete account/security screen are
separate remaining release tasks.
