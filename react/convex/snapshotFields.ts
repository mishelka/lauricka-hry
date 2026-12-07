import { v } from 'convex/values';

// Store the original versioned payloads so old saves and level-specific fields round-trip.
export const gameSnapshot = v.object({
  player: v.optional(v.string()),
  pyramid: v.optional(v.string()),
  sounds: v.optional(v.string()),
  mathMenu: v.optional(v.string()),
  slovakMenu: v.optional(v.string()),
  selectedWordsMenu: v.optional(v.string()),
  yiStarsV1: v.optional(v.string()),
  yiStars: v.optional(v.string()),
  obojakeStarsV1: v.optional(v.string()),
  obojakeStars: v.optional(v.string()),
  ratanieStarsV1: v.optional(v.string()),
  ratanieStars: v.optional(v.string()),
  slovaLevelsV1: v.optional(v.string()),
  slovaLevels: v.optional(v.string()),
  slovaGameV1: v.optional(v.string()),
  slovaGame: v.optional(v.string())
});
