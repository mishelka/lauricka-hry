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

export const listForAccount = query({
  args: { accountId: v.optional(v.id('users')) },
  returns: v.array(v.object({ id: v.id('gameBackups'), browserId: v.string(), updatedAt: v.number() })),
  handler: async (ctx, { accountId }) => {
    const userId = await getAuthUserId(ctx);
    if (accountId && userId !== accountId) throw new Error('Účet sa zmenil.');
    if (!userId) return [];
    const backups = await ctx.db.query('gameBackups')
      .withIndex('by_user_updated', q => q.eq('userId', userId)).order('desc').take(20);
    return backups
      .map(backup => ({ id: backup._id, browserId: backup.browserId, updatedAt: backup.updatedAt }));
  }
});

export const readForAccount = query({
  args: { backupId: v.id('gameBackups'), accountId: v.optional(v.id('users')) },
  returns: v.union(gameSnapshot, v.null()),
  handler: async (ctx, { backupId, accountId }) => {
    const userId = await getAuthUserId(ctx);
    if (accountId && userId !== accountId) throw new Error('Účet sa zmenil.');
    if (!userId) return null;
    const backup = await ctx.db.get(backupId);
    return backup?.userId === userId ? backup.snapshot : null;
  }
});
