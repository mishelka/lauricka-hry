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
