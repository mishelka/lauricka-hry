# Player migration to portable PIN

Implement in a separate branch and deploy/test first against a dedicated Convex dev deployment. Never derive a player credential from an account name or a shared PIN.

## State transitions
- Existing local progress without a confirmed account: keep the current profile intact and playable; offer setting an individual PIN. Prefill the local player's name when valid, allow user to edit if it is taken, and do not assign an existing account solely because its username matches.
- Existing legacy authenticated account: only a live session on the existing account can enroll a portable PIN. Enrollment is explicit and one-time; it never creates a replacement users row or writes progress. Keep existing sessions and the legacy hashed credential operational; do not erase browser link data by releasing new UI. A signed-out legacy browser with its stored device secret can continue its existing PIN flow and then opt in.
- New registration: reserve the username atomically in the existing authUsername component and create a user with a specifically chosen PIN. Confirm authentication before triggering any progress upload. First hydration uses the current automaticProgress guard.
- Fresh devices: sign in with name and PIN; use stable user ID to hydrate an existing server snapshot before enabling an upload. Never initialize progress from local data for an existing account on a fresh browser.
- Profile: allow changing the display name independently from authentication, and change the portable PIN only with a live session and verification of the current PIN. PIN changes revoke other sessions and leave both stable IDs and saved progress untouched. Clarify in UI when a name is fixed as the sign-in name if changing it is not implemented.
- Default button flow offers PIN only; no long-password button or new-device code. Retain the legacy backend until its remaining account/recovery paths are accounted for. A never-enrolled legacy account without a live session or linked browser must not be silently recovered from its display name.

## Authentication controls
Mount a separate password component for portable PINs while keeping the legacy component. Hash HMAC-SHA-256 of a versioned encoding of stable user ID and PIN, using a distinct non-client 256-bit pepper, via the component's salted Argon2id function. Allocate durable per-account throttling with a bounded sliding window and backoff (for example 5 failed attempts per 24 hours), on the server before expensive verification. Bound resource use at the service level as well; don't persist rows for arbitrary unknown names. Do not log PINs, HMAC inputs/outputs, or tokens. Fail closed if server secret missing. Reject trivially guessable choices for new portable PINs. Enrollment and change must be transactional; older clients must not overwrite enrollment. The four-digit PIN remains a low-entropy credential, unsuitable for protecting sensitive data.

## Verification
Dedicated test accounts only: local progress migration + defer; same-name collision; existing session enrolls (old snapshot bytes unchanged); legacy linked account signs in; fresh correct PIN hydrates; invalid PIN does not hydrate/write; rate limit survives reload, concurrency and expiry; PIN change requires prior PIN, revokes other sessions, and does not change owner ID or snapshot; production frontend only after backend and server environment are verified.

## Release conditions
- `npm run test:pin` exercises the real auth components and game backup functions in an isolated in-memory database; it never uses the live deployment.
- Keep `VITE_ENABLE_PORTABLE_PIN` disabled on the published frontend until the new server functions are deployed with a single persistent, randomly generated 32-byte `PORTABLE_PIN_PEPPER` (64 hex characters; server environment only). Do not rotate or remove the pepper without a credential migration plan.
- Verify the live frontend's configured Convex deployment explicitly. Its current URL points to a deployment labeled Development in Convex. Do not select the default production deployment or switch the URL as part of this release.
- Smoke-test a new fixture with two sessions and an enrolled legacy fixture; do not sign out an existing player for testing. Keep the existing backend routes for cached clients. Older password-only accounts require an established signed-in session or a separate verified recovery path before enrollment.
