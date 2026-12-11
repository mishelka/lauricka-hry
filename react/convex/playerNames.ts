import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { internalMutation, mutation, query } from './_generated/server';
import { nameFromSnapshot, normalizePlayerName } from './playerNameRules.js';

export const current = query({
  args: { accountId: v.id('users') },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, { accountId }) => {
    if (await getAuthUserId(ctx) !== accountId) return null;
    return (await ctx.db.get(accountId))?.playerName ?? null;
  }
});

export const rename = mutation({
  args: { accountId: v.id('users'), name: v.string() },
  returns: v.union(
    v.object({ status: v.literal('saved'), name: v.string() }),
    v.object({ status: v.union(v.literal('duplicate'), v.literal('invalid'), v.literal('unavailable')) })
  ),
  handler: async (ctx, { accountId, name }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId || userId !== accountId) return { status: 'unavailable' as const };
    const next = normalizePlayerName(name);
    if (!next) return { status: 'invalid' as const };
    const user = await ctx.db.get(userId);
    if (!user) return { status: 'unavailable' as const };
    if (user.playerName === next.name) return { status: 'saved' as const, name: next.name };

    const existing = await ctx.db.query('users')
      .withIndex('by_player_name', q => q.eq('playerNameKey', next.key))
      .filter(q => q.neq(q.field('_id'), userId)).first();
    if (existing) return { status: 'duplicate' as const };

    // Fail closed only before the one-time index migration has finished.
    const unmigrated = await ctx.db.query('users')
      .withIndex('by_player_name', q => q.eq('playerNameKey', undefined)).first();
    if (unmigrated) return { status: 'unavailable' as const };

    // The indexed read and patch share a Convex transaction. Concurrent attempts
    // are serialized; one successfully committed name is seen by the next attempt.
    await ctx.db.patch(userId, { playerName: next.name, playerNameKey: next.key });
    return { status: 'saved' as const, name: next.name };
  }
});

// Run in small batches before releasing the UI. Index legacy names without
// touching game snapshots or changing what existing players currently see.
export const indexLegacy = internalMutation({
  args: {},
  returns: v.object({ processed: v.number(), remaining: v.boolean() }),
  handler: async ctx => {
    const batchSize = 8;
    const pending = await ctx.db.query('users')
      .withIndex('by_player_name', q => q.eq('playerNameKey', undefined)).take(batchSize + 1);
    await Promise.all(pending.slice(0, batchSize).map(async user => {
      const latest = await ctx.db.query('gameBackups')
        .withIndex('by_user_updated', q => q.eq('userId', user._id)).order('desc').first();
      await ctx.db.patch(user._id, { playerNameKey: nameFromSnapshot(latest?.snapshot.player)?.key ?? '' });
    }));
    return { processed: Math.min(batchSize, pending.length), remaining: pending.length > batchSize };
  }
});
