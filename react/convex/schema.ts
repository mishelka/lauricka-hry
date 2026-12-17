import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { gameSnapshot } from './snapshotFields';
import { playEventFields } from './playHistoryFields';

import { cupilupiFamilyTables } from './cupilupiFamilyFields';
import { cupilupiImportTable } from './cupilupiImportFields';
export default defineSchema({
  ...cupilupiFamilyTables,
  cupilupiImportInbox: cupilupiImportTable,
  users: defineTable({}),
  familyInvites: defineTable({ digest: v.string(), failures: v.number(), used: v.boolean() }).index('by_digest', ['digest']),
  portablePins: defineTable({
    userId: v.id('users'),
    attempts: v.array(v.number())
  }).index('by_user', ['userId']),
  playHistory: defineTable({ ...playEventFields, userId: v.id('users'), receivedAt: v.number() })
    .index('by_user_event', ['userId', 'eventId']).index('by_user_played', ['userId', 'playedAt']),
  gameBackups: defineTable({
    userId: v.id('users'),
    browserId: v.string(),
    updatedAt: v.number(),
    snapshot: gameSnapshot
  }).index('by_user_browser', ['userId', 'browserId']).index('by_user_updated', ['userId', 'updatedAt'])
});
