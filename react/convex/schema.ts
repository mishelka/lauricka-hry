import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { gameSnapshot } from './snapshotFields';

export default defineSchema({
  users: defineTable({
    playerName: v.optional(v.string()),
    playerNameKey: v.optional(v.string())
  }).index('by_player_name', ['playerNameKey']),
  gameBackups: defineTable({
    userId: v.id('users'),
    browserId: v.string(),
    updatedAt: v.number(),
    snapshot: gameSnapshot
  }).index('by_user_browser', ['userId', 'browserId']).index('by_user_updated', ['userId', 'updatedAt'])
});
