import { getAuthUserId } from '@convex-dev/auth/server';
import { paginationOptsValidator } from 'convex/server';
import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { playEventFields } from './playHistoryFields';

const games = new Set([
  'adaptivneOpakovanie', 'nasobenie5', 'delenie5', 'ratanie', 'pyramidGarden',
  'yi', 'obojake', 'slovaYi', 'cudzie', 'doplnovacky_dtnl', 'doplnovacky_b',
  'vybraneB', 'vybraneM', 'vybraneP', 'vybraneR', 'vybraneS', 'vybraneV', 'vybraneZ',
  'vybraneOpakovanie', 'blockOut',
]);
const validStars = (value: number | undefined) => value === undefined ||
  (Number.isInteger(value) && value >= 0 && value <= 5);

export const record = mutation({
  args: { accountId: v.id('users'), events: v.array(v.object(playEventFields)) },
  returns: v.array(v.string()),
  handler: async (ctx, { accountId, events }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId || userId !== accountId) throw new Error('Účet sa zmenil.');
    if (events.length > 32) throw new Error('Príliš veľa udalostí.');
    const receivedAt = Date.now();
    const seen = new Set<string>();
    for (const event of events) {
      if (seen.has(event.eventId)) continue;
      seen.add(event.eventId);
      if (!/^(?:[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}|practice:[a-zA-Z0-9_]+:\d{4}-\d{2}-\d{2})$/.test(event.eventId) ||
          !games.has(event.game) || !Number.isSafeInteger(event.playedAt) ||
          event.playedAt <= 0 || event.playedAt > receivedAt + 5 * 60_000 ||
          (event.level !== undefined && (!Number.isInteger(event.level) || event.level < 1 || event.level > 100)) ||
          !validStars(event.stars) || !validStars(event.previousBestStars)) continue;
      const previous = await ctx.db.query('playHistory').withIndex('by_user_event',
        q => q.eq('userId', userId).eq('eventId', event.eventId)).unique();
      if (!previous) await ctx.db.insert('playHistory', { userId, receivedAt, ...event });
    }
    // Acknowledge discarded malformed items as well, so they cannot stall later valid events.
    return [...seen];
  },
});

export const list = query({
  args: { paginationOpts: paginationOptsValidator, since: v.optional(v.number()) },
  handler: async (ctx, { paginationOpts, since }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { page: [], isDone: true, continueCursor: '' };
    const result = await ctx.db.query('playHistory').withIndex('by_user_played',
      q => q.eq('userId', userId).gte('playedAt', since ?? 0)).order('desc').paginate(paginationOpts);
    return {
      ...result,
      page: result.page.map(({ userId: _userId, _id, _creationTime, receivedAt: _receivedAt, ...event }) => event),
    };
  },
});
