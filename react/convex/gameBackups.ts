import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { gameSnapshot } from './snapshotFields';

export const viewer = query({
  args: {},
  returns: v.union(v.id('users'), v.null()),
  handler: ctx => getAuthUserId(ctx)
});

export const save = mutation({
  args: { accountId: v.id('users'), browserId: v.string(), snapshot: gameSnapshot },
  returns: v.number(),
  handler: async (ctx, { accountId, browserId, snapshot }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null || userId !== accountId) throw new Error('Účet sa zmenil.');
    if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/.test(browserId)) throw new Error('Neplatný identifikátor prehliadača.');

    const old = await ctx.db.query('gameBackups')
      .withIndex('by_user_browser', q => q.eq('userId', userId).eq('browserId', browserId)).unique();
    const merged = { ...old?.snapshot, ...snapshot };
    if (new TextEncoder().encode(JSON.stringify(merged)).length > 512 * 1024) throw new Error('Záloha je príliš veľká.');
    if (old && Object.entries(snapshot).every(([key, value]) => old.snapshot[key as keyof typeof snapshot] === value)) {
      return old.updatedAt;
    }

    const updatedAt = Date.now();
    if (old) await ctx.db.patch('gameBackups', old._id, { snapshot: merged, updatedAt });
    else await ctx.db.insert('gameBackups', { userId, browserId, snapshot: merged, updatedAt });
    return updatedAt;
  }
});
