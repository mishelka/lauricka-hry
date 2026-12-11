import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { gameSnapshot } from './snapshotFields';

export default defineSchema({
  users: defineTable({}),
  portablePins: defineTable({
    userId: v.id('users'),
    attempts: v.array(v.number())
  }).index('by_user', ['userId']),
  gameBackups: defineTable({
    userId: v.id('users'),
    browserId: v.string(),
    updatedAt: v.number(),
    snapshot: gameSnapshot
  }).index('by_user_browser', ['userId', 'browserId']).index('by_user_updated', ['userId', 'updatedAt'])
});
