import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { convexTest } from 'convex-test';
import { registerCore, sessionIdentity } from '@convex-dev/auth/test';
import { registerPassword } from '@convex-dev/auth/components/password/test';
import { registerUsername } from '@convex-dev/auth/components/username/test';
import schema from '../convex/schema';
import { api } from '../convex/_generated/api';

const modules = import.meta.glob('../convex/**/*.ts');

function fixture() {
  const instance = convexTest(schema, modules);
  registerCore(instance);
  registerPassword(instance);
  registerPassword(instance, 'portablePinPassword');
  registerUsername(instance);
  return instance;
}

beforeEach(() => { vi.stubEnv('PORTABLE_PIN_PEPPER', 'ae'.repeat(32)); vi.stubEnv('CONVEX_CLOUD_URL', 'https://pin-fixture.convex.cloud'); });
afterEach(() => vi.unstubAllEnvs());

describe('portable PIN on an isolated Convex database', () => {
  it('creates a personal PIN and reads the same saved game from a second session', async () => {
    const t = fixture();
    const credentials = { username: 'Test hráč', password: '7352' };
    const register = await t.mutation(api.auth.createPortablePinAccount, credentials);
    if (register.status !== 'complete') throw new Error('test account was not created');
    const first = t.withIdentity(sessionIdentity(register.tokens));
    const accountId = await first.query(api.gameBackups.viewer, {});
    if (!accountId) throw new Error('test account has no game profile');
    const snapshot = { player: JSON.stringify({ playerName: 'Test hráč', games: { yi: { bestStars: 5 } } }) };
    await first.mutation(api.gameBackups.save, { accountId, browserId: crypto.randomUUID(), snapshot });

    const duplicate = await t.mutation(api.auth.createPortablePinAccount, credentials);
    expect(duplicate).toMatchObject({ status: 'error', userError: { error: 'USERNAME_TAKEN' } });
    const signIn = await t.mutation(api.auth.signInWithPortablePin, credentials);
    if (signIn.status !== 'complete') throw new Error('second session did not sign in');
    const second = t.withIdentity(sessionIdentity(signIn.tokens));
    expect(await second.query(api.gameBackups.viewer, {})).toBe(accountId);
    const backups = await second.query(api.gameBackups.listForAccount, { accountId });
    expect(backups).toHaveLength(1);
    expect(await second.query(api.gameBackups.readForAccount, { accountId, backupId: backups[0].id })).toEqual(snapshot);
    expect(await t.query(api.gameBackups.readForAccount, { backupId: backups[0].id })).toBeNull();
  });

  it('enrolls a previously signed-in account without making a duplicate and changes its PIN', async () => {
    const t = fixture();
    const credentials = { username: 'fixture-migrated', password: 'fixture legacy credential only' };
    const older = await t.mutation(api.auth.signUpWithUsernamePassword, credentials);
    if (older.status !== 'complete') throw new Error('legacy test account was not created');
    const first = t.withIdentity(sessionIdentity(older.tokens));
    expect(await t.mutation(api.auth.setMyPortablePin, { pin: '7352' })).toMatchObject({ status: 'error' });
    expect(await first.mutation(api.auth.setMyPortablePin, { pin: '7352' })).toEqual({ status: 'saved' });
    const next = await t.mutation(api.auth.signInWithPortablePin, { username: credentials.username, password: '7352' });
    if (next.status !== 'complete') throw new Error('legacy account did not get a portable session');
    expect(next.tokens.userId).toBe(older.tokens.userId);
    expect(await first.mutation(api.auth.setMyPortablePin, { pin: '8136', currentPin: '4568' })).toMatchObject({ status: 'error' });
    expect(await first.mutation(api.auth.setMyPortablePin, { pin: '8136', currentPin: '7352' })).toEqual({ status: 'saved' });
    const retired = t.withIdentity(sessionIdentity(next.tokens));
    expect(await retired.query(api.gameBackups.viewer, {})).toBeNull();
    expect(await t.mutation(api.auth.signInWithUsernamePassword, credentials)).toMatchObject({ status: 'error' });
    expect(await t.mutation(api.auth.signInWithPortablePin, { username: credentials.username, password: '8136' })).toMatchObject({ status: 'complete' });
  });
  it('refuses further PIN attempts within the account lock window', async () => {
    const t = fixture();
    const username = 'fixture-lock';
    const good = { username, password: '7352' };
    expect(await t.mutation(api.auth.createPortablePinAccount, { username, password: '0000' })).toMatchObject({ status: 'error' });
    expect(await t.mutation(api.auth.createPortablePinAccount, good)).toMatchObject({ status: 'complete' });
    for (let attempt = 0; attempt < 5; attempt++) {
      expect(await t.mutation(api.auth.signInWithPortablePin, { username, password: '8136' })).toMatchObject({ status: 'error' });
    }
    expect(await t.mutation(api.auth.signInWithPortablePin, good)).toMatchObject({ status: 'error' });
  });

});
