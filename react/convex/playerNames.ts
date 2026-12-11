import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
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

    // Existing accounts still have names in their latest backup, not the index.
    // Keep this compatibility scan bounded below Convex's transaction read limit.
    // Registered names only need the indexed check above.
    const MAX_LEGACY_ACCOUNTS = 16;
    const legacy = await ctx.db.query('users')
      .withIndex('by_player_name', q => q.eq('playerNameKey', undefined))
      .take(MAX_LEGACY_ACCOUNTS + 1);
    if (legacy.length > MAX_LEGACY_ACCOUNTS) return { status: 'unavailable' as const };
    const oldNames = await Promise.all(legacy.filter(row => row._id !== userId).map(async row => {
      const latest = await ctx.db.query('gameBackups')
        .withIndex('by_user_updated', q => q.eq('userId', row._id)).order('desc').first();
      return nameFromSnapshot(latest?.snapshot.player)?.key;
    }));
    if (oldNames.includes(next.key)) return { status: 'duplicate' as const };

    // The indexed read and patch share a Convex transaction. Concurrent attempts
    // are serialized; one successfully committed name is seen by the next attempt.
    await ctx.db.patch(userId, { playerName: next.name, playerNameKey: next.key });
    return { status: 'saved' as const, name: next.name };
  }
});
