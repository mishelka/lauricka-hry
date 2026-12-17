import { getAuthUserId } from '@convex-dev/auth/server';
import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { components } from './_generated/api';

declare const process: { env: Record<string, string | undefined> };

const hex64 = /^[a-f0-9]{64}$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const text = new TextEncoder();
const digest = async (value: string) => Array.from(
  new Uint8Array(await crypto.subtle.digest('SHA-256',text.encode(value))),
  n=>n.toString(16).padStart(2,'0')
).join('');
const fromHex = (value: string) => Uint8Array.from(value.match(/../g)??[], c=>parseInt(c,16));
const pin = '{"kty":"EC","x":"M6JCzbkMYw8A0X4gw1ufgibhO4Ri_njNSlRYbYRQsBg","y":"UnihlH2yTgXKWaljPh1ntVZl7lp8c-lHRXGHn2NhZiI","crv":"P-256"}';
const bridgeKey = () => process.env.CUPILUPI_PAIR_VERIFY_KEY || pin;
const cap = 600_000;
const prefix='cupilupi-legacy-mailbox-v1';

export const available = query({
  args:{},
  handler:async ctx => Boolean(bridgeKey() && await getAuthUserId(ctx))
});

// Caller may create a mailbox only with a fresh signature from the exact
// CupiLupi guardian service. Code and parent read proof are never stored raw.
export const openMailbox = mutation({
  args: {id:v.string(),codeHash:v.string(),readHash:v.string(),issued:v.number(),expires:v.number(),signature:v.string()},
  handler:async (ctx,{id,codeHash,readHash,issued,expires,signature})=>{
    const pub=bridgeKey(), now=Date.now();
    if(!pub||!uuid.test(id)||!hex64.test(codeHash)||!hex64.test(readHash)||!/^[a-f0-9]{128}$/.test(signature)||
      !Number.isSafeInteger(issued)||!Number.isSafeInteger(expires)||issued>now+5_000||
      now>=expires||expires-issued<1||expires-issued>cap)return false;
    const key=await crypto.subtle.importKey('jwk',JSON.parse(pub),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,fromHex(signature),text.encode(JSON.stringify([prefix,id,codeHash,readHash,issued,expires]))))return false;
    const existing=await ctx.db.query('cupiPairMailboxes').withIndex('by_pair',q=>q.eq('pairId',id)).unique();
    if(existing)return existing.codeHash===codeHash&&existing.readHash===readHash&&existing.expiresAt===expires;
    const collision=await ctx.db.query('cupiPairMailboxes').withIndex('by_code',q=>q.eq('codeHash',codeHash)).unique();
    if(collision)return false;
    const expired=await ctx.db.query('cupiPairMailboxes').withIndex('by_expiry',q=>q.lt('expiresAt',now-60_000)).take(15);
    for(const row of expired)await ctx.db.delete('cupiPairMailboxes',row._id);
    await ctx.db.insert('cupiPairMailboxes',{pairId:id,codeHash,readHash,expiresAt:expires});
    return true;
  },
});

// This never writes the user's backup. The original signed-in device
// supplies its browser ID, and the server derives the account from auth.
export const claimFromPhone = mutation({
  args:{code:v.string(),browserId:v.string()},
  handler:async(ctx,{code,browserId})=>{
    const owner=await getAuthUserId(ctx), now=Date.now();
    if(!bridgeKey()||!owner||!uuid.test(browserId))return {status:'phone_not_ready'};
    const username=await ctx.runQuery(components.authUsername.public.getUsername,{userId:owner});
    if(typeof username==='string'&&/testfigma/i.test(username.normalize('NFKC').replace(/[^a-z0-9]/gi,'')))
      return {status:'wrong_account'};
    const attempt=await ctx.db.query('cupiPairAttempts').withIndex('by_user',q=>q.eq('userId',owner)).unique();
    const within=attempt && now-attempt.startedAt<cap;
    if(within && attempt.count>=5)return {status:'try_later'};
    if(attempt)await ctx.db.patch('cupiPairAttempts',attempt._id,{startedAt:within?attempt.startedAt:now,count:within?attempt.count+1:1});
    else await ctx.db.insert('cupiPairAttempts',{userId:owner,startedAt:now,count:1});
    if(!/^[2-9A-HJ-NP-Z]{8}$/.test(code))return {status:'unavailable'};
    const codeHash=await digest(JSON.stringify([prefix,'code',code]));
    const row=await ctx.db.query('cupiPairMailboxes').withIndex('by_code',q=>q.eq('codeHash',codeHash)).unique();
    if(!row||row.expiresAt<=now)return {status:'code_inactive'};
    if(row.backupId)return row.sourceOwner===owner?{status:'pending_parent_confirmation'}:{status:'code_inactive'};
    const here=await ctx.db.query('gameBackups').withIndex('by_user_browser',q=>q.eq('userId',owner).eq('browserId',browserId)).unique();
    // A reinstall or successful restore can change the local browser id.
    // Consider only readable backups indexed under the authenticated account.
    // The parent must preview and explicitly approve before creating a copy.
    const owned=here&&Object.keys(here.snapshot).length?[]:
      await ctx.db.query('gameBackups').withIndex('by_user_updated',q=>q.eq('userId',owner)).order('desc').take(20);
    const backup=here&&Object.keys(here.snapshot).length?here:owned.find(x=>Object.keys(x.snapshot).length);
    if(!backup||backup.userId!==owner)return {status:'backup_not_found'};
    await ctx.db.patch('cupiPairMailboxes',row._id,{backupId:backup._id,sourceOwner:owner,browserId:backup.browserId,sourceUpdatedAt:backup.updatedAt});
    return {status:'pending_parent_confirmation'};
  }
});

// Only the CupiLupi server possesses this 256-bit read proof, which is not
// the short code. Readback is bound to the exact selected unchanged backup.
export const readMailbox = query({
  args:{id:v.string(),proof:v.string()},
  handler:async(ctx,{id,proof})=>{
    if(!bridgeKey()||!uuid.test(id)||!hex64.test(proof))return null;
    const row=await ctx.db.query('cupiPairMailboxes').withIndex('by_pair',q=>q.eq('pairId',id)).unique();
    if(!row||row.expiresAt<=Date.now()||await digest(JSON.stringify([prefix,'read',proof]))!==row.readHash)return null;
    if(!row.backupId)return {status:'waiting'};
    const backup=await ctx.db.get('gameBackups',row.backupId);
    if(!backup||backup.userId!==row.sourceOwner||backup.browserId!==row.browserId||backup.updatedAt!==row.sourceUpdatedAt)
      return {status:'source_changed'};
    return {status:'ready',id,backupId:backup._id,owner:backup.userId,browserId:backup.browserId,updatedAt:backup.updatedAt,snapshot:backup.snapshot};
  }
});
