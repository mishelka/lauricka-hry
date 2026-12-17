import { v } from 'convex/values';
import { internalMutation } from './_generated/server';

export const createUser = internalMutation({
  args: { method: v.object({ name: v.union(v.literal('usernamePassword'), v.literal('portablePin'), v.literal('cupilupiParent'), v.literal('cupilupiChild')), profile: v.object({}) }) },
  returns: v.id('users'),
  handler: ctx => ctx.db.insert('users', {})
});
