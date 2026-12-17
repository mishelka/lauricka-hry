import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { convexTest } from 'convex-test';
import { registerCore, sessionIdentity } from '@convex-dev/auth/test';
import { registerPassword } from '@convex-dev/auth/components/password/test';
import { registerUsername } from '@convex-dev/auth/components/username/test';
import schema from '../convex/schema';
import { api } from '../convex/_generated/api';
import { saveOwnedProgress } from '../src/account/ownedBackup.js';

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
  it('confirms the legacy home backup via the real owned Convex mutation even with an unchanged cache', async () => {
    const t = fixture();
    const credentials = { username: 'backup-home-fixture', password: '7352' };
    const register = await t.mutation(api.auth.createPortablePinAccount, credentials);
    if (register.status !== 'complete') throw new Error('test account was not created');
    const owner = t.withIdentity(sessionIdentity(register.tokens));
    const accountId = await owner.query(api.gameBackups.viewer, {});
    if (!accountId) throw new Error('test account has no game profile');
    const browserId = crypto.randomUUID();
    const snapshot = { player: JSON.stringify({ playerName: 'Test hráč', games: { yi: { bestStars: 5 } } }) };
    const save = vi.fn(args => owner.mutation(api.gameBackups.save, args));
    let stillOwner = false;
    const options = { accountId, browserId, stillOwns: () => stillOwner, readSnapshot: () => snapshot,
      save, lastSaved: JSON.stringify(snapshot) };
    expect(await saveOwnedProgress({ ...options, force: true })).toEqual({ state: 'not_ready' });
    expect(save).not.toHaveBeenCalled();
    stillOwner = true;
    expect(await saveOwnedProgress(options)).toEqual({ state: 'unchanged' });
    expect(save).not.toHaveBeenCalled();
    const result = await saveOwnedProgress({ ...options, force: true });
    expect(result).toMatchObject({ state: 'saved', updatedAt: expect.any(Number) });
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ accountId, browserId, snapshot });
    const [backup] = await owner.query(api.gameBackups.listForAccount, { accountId });
    expect(backup).toMatchObject({ browserId, updatedAt: result.updatedAt });
    expect(await owner.query(api.gameBackups.readForAccount, { accountId, backupId: backup.id })).toEqual(snapshot);
    expect(await t.query(api.gameBackups.readForAccount, { backupId: backup.id })).toBeNull();

    await expect(saveOwnedProgress({ ...options, force: true, save: async () => undefined }))
      .rejects.toThrow('Zálohu nepotvrdil server.');
    await expect(saveOwnedProgress({ ...options, force: true, save: async () => {
      stillOwner = false;
      return result.updatedAt;
    } })).resolves.toEqual({ state: 'not_ready' });
  });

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

  it('lets a family member sign in twice using separate private links, without replacing the existing account', async () => {
    const t = fixture();
    const username = 'fixture-family';
    const old = await t.mutation(api.auth.signUpWithUsernamePassword, { username, password: 'legacy fixture credential only' });
    if (old.status !== 'complete') throw new Error('test profile was not created');
    const first = t.withIdentity(sessionIdentity(old.tokens));
    const accountId = await first.query(api.gameBackups.viewer, {});
    if (!accountId) throw new Error('no game profile');
    const snapshot = { player: '{"games":{"yi":{"bestStars":5}}}' };
    await first.mutation(api.gameBackups.save, { accountId, browserId: crypto.randomUUID(), snapshot });
    async function hash(value: unknown) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(value)));
      return Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
    }
    const testPin = '0752';
    const tokens = ['a7'.repeat(32), 'b2'.repeat(32), 'c3'.repeat(32)];
    const records = await Promise.all(tokens.map(async (token, i) => ({
      username, expiresAt: Date.now() + (i === 2 ? -10000 : 60000),
      tokenDigest: await hash(['lauricka-family-token-v1', token]),
      proofDigest: await hash(['lauricka-family-proof-v1', token, username, testPin])
    })));
    vi.stubEnv('FAMILY_GAME_INVITES', JSON.stringify(records));
    expect(await t.mutation(api.auth.signInWithFamilyInvite, { username, password: testPin })).toMatchObject({ status: 'error' });
    expect(await t.mutation(api.auth.signInWithFamilyInvite, { username, password: tokens[2] + ':' + testPin })).toMatchObject({ status: 'error' });
    expect(await t.mutation(api.auth.signInWithFamilyInvite, { username, password: tokens[0] + ':2345' })).toMatchObject({ status: 'error' });
    for (const token of tokens.slice(0, 2)) {
      const input = { username, password: token + ':' + testPin };
      const result = await t.mutation(api.auth.signInWithFamilyInvite, input);
      if (result.status !== 'complete') throw new Error('family sign in failed');
      expect(result.tokens.userId).toBe(old.tokens.userId);
      const phone = t.withIdentity(sessionIdentity(result.tokens));
      const [saved] = await phone.query(api.gameBackups.listForAccount, { accountId });
      expect(await phone.query(api.gameBackups.readForAccount, { accountId, backupId: saved.id })).toEqual(snapshot);
      expect(await t.mutation(api.auth.signInWithFamilyInvite, input)).toMatchObject({ status: 'error' });
    }
  });

});
