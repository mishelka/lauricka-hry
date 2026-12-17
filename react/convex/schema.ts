import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { gameSnapshot } from './snapshotFields';
import { playEventFields } from './playHistoryFields';

export default defineSchema({
  users: defineTable({}),
  familyInvites: defineTable({ digest: v.string(), failures: v.number(), used: v.boolean() }).index('by_digest', ['digest']),
  portablePins: defineTable({
    userId: v.id('users'),
    attempts: v.array(v.number())
  }).index('by_user', ['userId']),
  playHistory: defineTable({ ...playEventFields, userId: v.id('users'), receivedAt: v.number() })
    .index('by_user_event', ['userId', 'eventId']).index('by_user_played', ['userId', 'playedAt']),
  cupiPairMailboxes: defineTable({
    pairId:v.string(),codeHash:v.string(),readHash:v.string(),expiresAt:v.number(),
    backupId:v.optional(v.id('gameBackups')),sourceOwner:v.optional(v.id('users')),
    browserId:v.optional(v.string()),sourceUpdatedAt:v.optional(v.number())
  }).index('by_pair',['pairId']).index('by_code',['codeHash']).index('by_expiry',['expiresAt']),
  cupiPairAttempts: defineTable({
    userId:v.id('users'),startedAt:v.number(),count:v.number()
  }).index('by_user',['userId']),
  gameBackups: defineTable({
    userId: v.id('users'),
    browserId: v.string(),
    updatedAt: v.number(),
    snapshot: gameSnapshot
  }).index('by_user_browser', ['userId', 'browserId']).index('by_user_updated', ['userId', 'updatedAt'])
});
