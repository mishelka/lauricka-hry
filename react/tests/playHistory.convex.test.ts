import { expect, it, vi } from 'vitest';
import { convexTest } from 'convex-test';
import { registerCore, sessionIdentity } from '@convex-dev/auth/test';
import { registerPassword } from '@convex-dev/auth/components/password/test';
import { registerUsername } from '@convex-dev/auth/components/username/test';
import schema from '../convex/schema';
import { api } from '../convex/_generated/api';

const modules = import.meta.glob('../convex/**/*.ts');
const options = { cursor: null, numItems: 10 };

it('records each real event once and exposes only the signed-in account history', async () => {
  vi.stubEnv('PORTABLE_PIN_PEPPER', 'ae'.repeat(32));
  vi.stubEnv('CONVEX_CLOUD_URL', 'https://pin-fixture.convex.cloud');
  try {
    const t = convexTest(schema, modules);
    registerCore(t);
    registerPassword(t);
    registerPassword(t, 'portablePinPassword');
    registerUsername(t);
    async function signUp(username: string) {
      const result = await t.mutation(api.auth.createPortablePinAccount, { username, password: '7352' });
      if (result.status !== 'complete') throw Error('Could not create fixture');
      const caller = t.withIdentity(sessionIdentity(result.tokens));
      const accountId = await caller.query(api.gameBackups.viewer, {});
      if (!accountId) throw Error('No fixture id');
      return { caller, accountId };
    }
    const a = await signUp('Historia A');
    const b = await signUp('Historia B');
    const event = { eventId: crypto.randomUUID(), game: 'vybraneP', kind: 'completed' as const,
      playedAt: Date.now() - 3_600_000, level: 3, stars: 4, previousBestStars: 2 };
    const args = { accountId: a.accountId, events: [event] };
    await expect(t.mutation(api.playHistory.record, args)).rejects.toThrow();
    await expect(b.caller.mutation(api.playHistory.record, args)).rejects.toThrow();
    expect(await a.caller.mutation(api.playHistory.record, args)).toEqual([event.eventId]);
    await a.caller.mutation(api.playHistory.record, args);
    const invalid = { ...event, eventId: crypto.randomUUID(), stars: 99 };
    await a.caller.mutation(api.playHistory.record, { accountId: a.accountId, events: [invalid] });
    expect((await a.caller.query(api.playHistory.list, { paginationOpts: options })).page).toEqual([event]);
    expect((await a.caller.query(api.playHistory.list, { paginationOpts: options, since: Date.now() })).page).toEqual([]);
    expect((await b.caller.query(api.playHistory.list, { paginationOpts: options })).page).toEqual([]);
    expect((await t.query(api.playHistory.list, { paginationOpts: options })).page).toEqual([]);
    expect(await a.caller.query(api.gameBackups.listForAccount, { accountId: a.accountId })).toEqual([]);
  } finally { vi.unstubAllEnvs(); }
});
