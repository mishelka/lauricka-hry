import { v } from 'convex/values';

export const playEventFields = {
  eventId: v.string(),
  game: v.string(),
  kind: v.union(v.literal('completed'), v.literal('practice')),
  playedAt: v.number(),
  level: v.optional(v.number()),
  stars: v.optional(v.number()),
  previousBestStars: v.optional(v.number()),
};
