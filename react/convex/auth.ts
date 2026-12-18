import { emailAddress } from './cupilupiEnrollment';
import {hashPassword as hashSignupPassword,verifyPassword as verifySignupPassword} from "password-hash-wasm/argon2id";
import { digestSignupProof,hexProof,newMailProof,registrationRemovalAt,signupPreviewOn,signupTtl,simulateSignupRef,syntheticSignupEmail,takeSignupSlot } from './cupilupiSignupPreview';
import { promoteFamilyRows } from './cupilupiFamily';
import { setupConvexAuth } from '@convex-dev/auth/server';
import { setupUsernamePassword } from '@convex-dev/auth/methods/username-password/server';
import { components, internal } from './_generated/api';

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;
export const { signUpWithUsernamePassword, signInWithUsernamePassword } = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername
}).attachUserCallbacks({ createUser: internal.users.createUser });

import { getAuthUserId } from '@convex-dev/auth/server';
import { v, type ObjectType, type PropertyValidators } from 'convex/values';
import type { RegisteredMutation } from 'convex/server';
import { query, type MutationCtx } from './_generated/server';

declare const process: { env: Record<string, string | undefined> };
type Tokens = { accessToken: string; refreshToken: string; refreshTokenExpiresAt: number; userId: string };
type PortableCtx = MutationCtx & { convexAuth: {
  completeSignUp(args: { profile: Record<string, never>; authenticatedBy: typeof components.portablePinPassword | typeof components.authPassword }): Promise<Tokens>;
  completeSignIn(args: { userId: string; profile: Record<string, never>; authenticatedBy: typeof components.portablePinPassword | typeof components.authPassword }): Promise<Tokens>;
  signUpWithoutSession(args:{profile:Record<string,never>}):Promise<{userId:string}>;
  revokeOtherSessions(): Promise<number>;
}};
type BindPortable = (config: { name: 'portablePin' | 'cupilupiParent' | 'cupilupiChild'; createUser: typeof internal.users.createUser }) => {
  authMutation<Args extends PropertyValidators, Result>(spec: {
    args: Args; handler: (ctx: PortableCtx, args: ObjectType<Args>) => Promise<Result>;
  }): RegisteredMutation<'public', ObjectType<Args>, Promise<Result>>;
};

// The installed Auth 2.1 runtime supports this builder; its declaration
// intentionally does not promise stability. Fail closed if it ever changes.
const bind = (auth as typeof auth & { bindMethod?: BindPortable }).bindMethod;
if (typeof bind !== 'function') throw new Error('Unsupported auth package version.');
const portable = bind({ name: 'portablePin', createUser: internal.users.createUser });
const portableStore = components.portablePinPassword;
const usernames = components.authUsername;
const credentials = { username: v.string(), password: v.string() };
const day = 24 * 60 * 60 * 1000;
const maxAttempts = 5;

function isPin(pin: string) { return /^[0-9]{4}$/.test(pin); }
function weak(pin: string) { return /^(\d)\1{3}$/.test(pin) || ['1234', '4321', '0123', '9876', '1212', '1112', '2580', '1010'].includes(pin); }
function isUsername(name: string) { return name === name.trim() && /^[\p{L}\p{N}_ -]{1,60}$/u.test(name); }
const error = <T extends string>(code: T) => ({ status: 'error' as const, userError: { error: code } });

async function pinDigest(userId: string, pin: string, domain='portable-pin-v1') {
  const pepper = process.env.PORTABLE_PIN_PEPPER;
  if (!pepper || !/^[0-9a-f]{64}$/i.test(pepper)) throw new Error('PIN service is not configured.');
  const bytes = Uint8Array.from(pepper.match(/../g)!, pair => parseInt(pair, 16));
  const key = await crypto.subtle.importKey('raw', bytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(JSON.stringify([domain, userId, pin])));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export const createPortablePinAccount = portable.authMutation({
  args: credentials,
  handler: async (ctx, { username, password: pin }) => {
    if (!isUsername(username)) return error('INVALID_USERNAME');
    if (!isPin(pin) || weak(pin)) return error('WEAK_PIN');
    if (await ctx.runQuery(usernames.public.getUserIdByUsername, { username }) !== null) return error('USERNAME_TAKEN');
    const tokens = await ctx.convexAuth.completeSignUp({ profile: {}, authenticatedBy: portableStore });
    const userId = ctx.db.normalizeId('users', tokens.userId);
    if (!userId) throw new Error('Could not create game profile.');
    const name = await ctx.runMutation(usernames.public.setUsername, { userId, username });
    if (!name.success) throw new Error('Could not reserve username.');
    const result = await ctx.runMutation(portableStore.public._internal_dangerous_setPassword, {
      userId, password: await pinDigest(userId, pin), minimumLength: 10
    });
    if (!result.success) throw new Error('Could not set PIN.');
    await ctx.db.insert('portablePins', { userId, attempts: [] });
    return { status: 'complete' as const, tokens };
  }
});

export const signInWithPortablePin = portable.authMutation({
  args: credentials,
  handler: async (ctx, { username, password: pin }) => {
    const invalid = () => error('INVALID_CREDENTIALS');
    if (!isUsername(username) || !isPin(pin)) return invalid();
    const found = await ctx.runQuery(usernames.public.getUserIdByUsername, { username });
    const userId = found && ctx.db.normalizeId('users', found);
    if (!userId) return invalid();
    const row = await ctx.db.query('portablePins').withIndex('by_user', q => q.eq('userId', userId)).unique();
    if (!row) return invalid();
    const now = Date.now();
    const attempts = row.attempts.filter(time => time > now - day);
    if (attempts.length >= maxAttempts) return invalid();
    const result = await ctx.runMutation(portableStore.public.verifyPassword, { userId, password: await pinDigest(userId, pin) });
    if (!result.success) {
      await ctx.db.patch(row._id, { attempts: [...attempts, now] });
      return invalid();
    }
    await ctx.db.patch(row._id, { attempts: [] });
    const tokens = await ctx.convexAuth.completeSignIn({ userId, profile: {}, authenticatedBy: portableStore });
    return { status: 'complete' as const, tokens };
  }
});

export const setMyPortablePin = portable.authMutation({
  args: { pin: v.string(), currentPin: v.optional(v.string()) },
  handler: async (ctx, { pin, currentPin }) => {
    const id = await getAuthUserId(ctx, components.auth);
    const userId = id && ctx.db.normalizeId('users', id);
    if (!userId) return error('NOT_LOGGED_IN');
    if (!isPin(pin) || weak(pin)) return error('WEAK_PIN');
    const username = await ctx.runQuery(usernames.public.getUsername, { userId });
    if (!username) return error('INVALID_USERNAME');
    const row = await ctx.db.query('portablePins').withIndex('by_user', q => q.eq('userId', userId)).unique();
    if (row) {
      if (!currentPin || !isPin(currentPin)) return error('INVALID_CREDENTIALS');
      const now = Date.now();
      const attempts = row.attempts.filter(time => time > now - day);
      if (attempts.length >= maxAttempts) return error('INVALID_CREDENTIALS');
      const result = await ctx.runMutation(portableStore.public.verifyPassword, { userId, password: await pinDigest(userId, currentPin) });
      if (!result.success) {
        await ctx.db.patch(row._id, { attempts: [...attempts, now] });
        return error('INVALID_CREDENTIALS');
      }
    }
    const result = await ctx.runMutation(portableStore.public._internal_dangerous_setPassword, { userId, password: await pinDigest(userId, pin), minimumLength: 10 });
    if (!result.success) throw new Error('Could not set PIN.');
    if (row) {
      await ctx.db.patch(row._id, { attempts: [] });
      // A linked browser must not be able to sign in again using a superseded
      // legacy PIN. The library does not expose a credential-delete function.
      const retired = await ctx.runMutation(components.authPassword.public._internal_dangerous_setPassword, {
        userId, password: crypto.randomUUID() + crypto.randomUUID(), minimumLength: 10
      });
      if (!retired.success) throw new Error('Could not retire the previous credential.');
      await ctx.convexAuth.revokeOtherSessions();
    } else await ctx.db.insert('portablePins', { userId, attempts: [] });
    return { status: 'saved' as const };
  }
});

export const myPinProfile = query({
  args: {},
  returns: v.union(v.null(), v.object({ username: v.string(), hasPin: v.boolean() })),
  handler: async ctx => {
    const id = await getAuthUserId(ctx, components.auth);
    const userId = id && ctx.db.normalizeId('users', id);
    if (!userId) return null;
    const username = await ctx.runQuery(usernames.public.getUsername, { userId });
    const row = await ctx.db.query('portablePins').withIndex('by_user', q => q.eq('userId', userId)).unique();
    return typeof username === 'string' ? { username, hasPin: row !== null } : null;
  }
});

async function inviteHash(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function sameDigest(left: string, right: string) {
  if (!/^[0-9a-f]{64}$/.test(right)) return false;
  let diff = 0;
  for (let i = 0; i < 64; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

type FamilyInvite = { tokenDigest: string; proofDigest: string; username: string; expiresAt: number };

export const signInWithFamilyInvite = portable.authMutation({
  args: credentials,
  handler: async (ctx, { username, password }) => {
    const invalid = () => error('INVALID_CREDENTIALS');
    const parts = /^([0-9a-f]{64}):([0-9]{4})$/.exec(password);
    if (!parts) return invalid();
    const [, token, pin] = parts;
    let invitations: FamilyInvite[];
    try {
      const parsed = JSON.parse(process.env.FAMILY_GAME_INVITES ?? '[]');
      if (!Array.isArray(parsed) || parsed.length > 10) return invalid();
      invitations = parsed.filter(x => x && typeof x.tokenDigest === 'string' &&
        typeof x.proofDigest === 'string' && typeof x.username === 'string' &&
        typeof x.expiresAt === 'number' && Number.isFinite(x.expiresAt));
    } catch { return invalid(); }
    const now = Date.now();
    const digest = await inviteHash(JSON.stringify(['lauricka-family-token-v1', token]));
    const invitation = invitations.find(item => sameDigest(digest, item.tokenDigest));
    if (!invitation || now >= invitation.expiresAt) return invalid();

    const record = await ctx.db.query('familyInvites').withIndex('by_digest', q => q.eq('digest', digest)).unique();
    if (record?.used || (record?.failures ?? 0) >= maxAttempts) return invalid();
    const normalized = username.trim().toLowerCase();
    const expected = await inviteHash(JSON.stringify(['lauricka-family-proof-v1', token, normalized, pin]));
    if (normalized !== invitation.username || !sameDigest(expected, invitation.proofDigest)) {
      if (record) await ctx.db.patch(record._id, { failures: record.failures + 1 });
      else await ctx.db.insert('familyInvites', { digest, failures: 1, used: false });
      return invalid();
    }
    const found = await ctx.runQuery(usernames.public.getUserIdByUsername, { username: normalized });
    const userId = found && ctx.db.normalizeId('users', found);
    if (!userId || !(await ctx.db.get(userId))) return invalid();
    if (record) await ctx.db.patch(record._id, { used: true });
    else await ctx.db.insert('familyInvites', { digest, failures: 0, used: true });
    const tokens = await ctx.convexAuth.completeSignIn({ userId, profile: {}, authenticatedBy: portableStore });
    return { status: 'complete' as const, tokens };
  }
});

const cupilupiParent=bind({name:"cupilupiParent",createUser:internal.users.createUser});
const parentPassword=components.authPassword;
const validParentPassword=(password:string)=>password.length>=12&&password.length<=128;

// The one-use ticket was scoped to a verified D1 source parent, email and
// snapshot digest. Do not send it in a query string or persist it in the UI.
export const enrollCupiLupiParent=cupilupiParent.authMutation({
  args:{ticket:v.string(),password:v.string()},
  handler:async(ctx,{ticket,password})=>{
    const invalid=()=>error("INVALID_ENROLLMENT");
    if (!/^[a-f0-9]{64}$/.test(ticket) || !validParentPassword(password)) return invalid();
    const ticketHash=await inviteHash(ticket);
    const grant=await ctx.db.query("cupilupiParentEnrollment")
      .withIndex("by_ticket",q=>q.eq("ticketHash",ticketHash)).unique();
    const now=Date.now();
    if(!grant||grant.usedAt!==undefined||now>=grant.expiresAt)return invalid();
    const staged=await ctx.db.query("cupilupiImportInbox")
      .withIndex("by_source_parent",q=>q.eq("sourceParent",grant.sourceParent)).unique();
    if(staged?.fingerprint!==grant.fingerprint)return invalid();
    if(await ctx.db.query("cupilupiParentLogin").withIndex("by_email",q=>q.eq("email",grant.email)).unique())return invalid();
    if(await ctx.db.query("cupilupiFamilies").withIndex("by_source_parent",q=>q.eq("sourceParent",grant.sourceParent)).unique())return invalid();

    const tokens=await ctx.convexAuth.completeSignUp({profile:{},authenticatedBy:parentPassword});
    const userId=ctx.db.normalizeId("users",tokens.userId);
    if(!userId)throw new Error("Cannot enroll account");
    const saved=await ctx.runMutation(parentPassword.public._internal_dangerous_setPassword,
      {userId,password,minimumLength:12});
    if(!saved.success)throw new Error("Cannot enroll account");
    await promoteFamilyRows(ctx,{guardianId:userId,sourceParent:grant.sourceParent,fingerprint:grant.fingerprint});
    await ctx.db.insert("cupilupiParentLogin",{email:grant.email,userId,failures:0,windowStart:now});
    await ctx.db.patch(grant._id,{usedAt:now});
    return {status:"complete" as const,tokens};
  },
});

// Only synthetic preview addresses. Neither a real mail sender nor the Pages
// registration form can invoke a real signup through this fixture.
export const beginCupiLupiParentSignup=cupilupiParent.authMutation({
  args:{email:v.string(),password:v.string(),browserSecret:v.string()},
  handler:async(ctx,{email:raw,password,browserSecret})=>{
    const accepted={status:"accepted" as const};
    const email=syntheticSignupEmail(raw);
    if(!signupPreviewOn()||!email||!validParentPassword(password)||!hexProof.test(browserSecret))return accepted;
    const browserHash=await digestSignupProof("browser",browserSecret);
    const now=Date.now();
    const active=await ctx.db.query("cupilupiParentLogin").withIndex("by_email",q=>q.eq("email",email)).unique();
    const grant=(await ctx.db.query("cupilupiParentEnrollment").withIndex("by_email",q=>q.eq("email",email)).filter(q=>q.and(q.eq(q.field("usedAt"),undefined),q.gt(q.field("expiresAt"),now))).first());
    if(active||grant)return accepted;
    const prior=await ctx.db.query("cupilupiSignupDrafts").withIndex("by_browser",q=>q.eq("browserHash",browserHash)).unique();
    if(prior&&(prior.email!==email||prior.confirmedAt!==undefined||prior.removeAt<=now))return accepted;
    if(!await takeSignupSlot(ctx,email,now))return accepted;
    const proof=newMailProof(),emailProofHash=await digestSignupProof("mail",proof);
    if(prior){
      if(!await verifySignupPassword(password.normalize("NFC"),prior.passwordHash))return accepted;
      await ctx.db.patch(prior._id,{emailProofHash,expiresAt:now+signupTtl,failures:0});
    }else{
      const passwordHash=await hashSignupPassword(password.normalize("NFC"));
      await ctx.db.insert("cupilupiSignupDrafts",{email,browserHash,emailProofHash,passwordHash,expiresAt:now+signupTtl,
        removeAt:registrationRemovalAt(now),failures:0});
    }
    await ctx.scheduler.runAfter(0,simulateSignupRef,{email,proof});
    return accepted;
  },
});

export const activateCupiLupiParentSignup=cupilupiParent.authMutation({
  args:{proof:v.string(),browserSecret:v.optional(v.string()),password:v.optional(v.string())},
  handler:async(ctx,{proof,browserSecret,password})=>{
    const invalid={status:"invalid" as const};
    if(!signupPreviewOn()||!hexProof.test(proof))return invalid;
    const digest=await digestSignupProof("mail",proof),now=Date.now();
    const pending=await ctx.db.query("cupilupiSignupDrafts").withIndex("by_email_proof",q=>q.eq("emailProofHash",digest)).unique();
    if(!pending||pending.confirmedAt!==undefined||pending.expiresAt<=now||pending.removeAt<=now||pending.failures>=6||
       !syntheticSignupEmail(pending.email))return invalid;
    const browserVerified=!!browserSecret&&hexProof.test(browserSecret)&&
      await digestSignupProof("browser",browserSecret)===pending.browserHash;
    // A mail scanner or mail link alone cannot opt a recipient into an account
    // created by someone else. Another browser must confirm the same password.
    if(!browserVerified){
      if(!password||!validParentPassword(password))return invalid;
      if(!await verifySignupPassword(password.normalize("NFC"),pending.passwordHash)){
        await ctx.db.patch(pending._id,{failures:pending.failures+1});
        return invalid;
      }
    }
    const active=await ctx.db.query("cupilupiParentLogin").withIndex("by_email",q=>q.eq("email",pending.email)).unique();
    const grant=(await ctx.db.query("cupilupiParentEnrollment").withIndex("by_email",q=>q.eq("email",pending.email)).filter(q=>q.and(q.eq(q.field("usedAt"),undefined),q.gt(q.field("expiresAt"),now))).first());
    if(active||grant)return invalid;
    const confirmed=await ctx.db.query("cupilupiSignupDrafts").withIndex("by_email_and_confirmation",
      q=>q.eq("email",pending.email).gt("confirmedAt",0)).filter(q=>q.gt(q.field("removeAt"),now)).first();
    if(confirmed)return invalid;
    await ctx.db.patch(pending._id,{confirmedAt:now});
    return {status:"activated" as const};
  },
});

export const signInCupiLupiParent=cupilupiParent.authMutation({
  args:{email:v.string(),password:v.string()},
  handler:async(ctx,{email:raw,password})=>{
    const invalid=()=>error("INVALID_CREDENTIALS");
    const email=emailAddress(raw);
    if(!email||!validParentPassword(password))return invalid();
    const row=await ctx.db.query("cupilupiParentLogin").withIndex("by_email",q=>q.eq("email",email)).unique();
    if(!row){
      if(!signupPreviewOn()||!syntheticSignupEmail(email))return invalid();
      const now=Date.now(),draft=await ctx.db.query("cupilupiSignupDrafts").withIndex("by_email_and_confirmation",
        q=>q.eq("email",email).gt("confirmedAt",0)).filter(q=>q.gt(q.field("removeAt"),now)).first();
      if(!draft)return invalid();
      const grant=await ctx.db.query("cupilupiParentEnrollment").withIndex("by_email",q=>q.eq("email",email))
        .filter(q=>q.and(q.eq(q.field("usedAt"),undefined),q.gt(q.field("expiresAt"),now))).first();
      if(grant)return invalid();
      const recent=draft.loginWindow!==undefined&&draft.loginWindow+15*60_000>now;
      const failures=recent?draft.loginFailures??0:0;
      if(failures>=5)return invalid();
      if(!await verifySignupPassword(password.normalize("NFC"),draft.passwordHash)){
        await ctx.db.patch(draft._id,{loginFailures:failures+1,loginWindow:recent?draft.loginWindow:now});
        return invalid();
      }
      const tokens=await ctx.convexAuth.completeSignUp({profile:{},authenticatedBy:parentPassword});
      const userId=ctx.db.normalizeId("users",tokens.userId);
      if(!userId)throw new Error("Cannot finalize confirmed signup");
      const stored=await ctx.runMutation(parentPassword.public._internal_dangerous_setPassword,
        {userId,password,minimumLength:12});
      if(!stored.success)throw new Error("Cannot finalize confirmed signup");
      await ctx.db.insert("cupilupiFamilies",{guardianId:userId,sourceParent:"native-signup:"+userId,importFingerprint:"new-family"});
      await ctx.db.insert("cupilupiParentLogin",{email,userId,failures:0,windowStart:now});
      await ctx.db.delete(draft._id);
      return {status:"complete" as const,tokens};
    }
    const now=Date.now(), autoUnlock=row.windowStart+15*60_000<=now;
    const failures=autoUnlock?0:row.failures;
    if(failures>=8)return invalid();
    const result=await ctx.runMutation(parentPassword.public.verifyPassword,{userId:row.userId,password});
    if(!result.success){
      await ctx.db.patch(row._id,{failures:failures+1,windowStart:autoUnlock?now:row.windowStart});
      return invalid();
    }
    await ctx.db.patch(row._id,{failures:0,windowStart:now});
    const tokens=await ctx.convexAuth.completeSignIn({userId:row.userId,profile:{},authenticatedBy:parentPassword});
    return {status:"complete" as const,tokens};
  },
});

const cupilupiChild=bind({name:"cupilupiChild",createUser:internal.users.createUser});
const childLogin=(value:string)=>{
  const login=value.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9_.-]{2,31}$/.test(login)?login:null;
};
const rateWindow=15*60_000;

export const updateCupiLupiChildProfile=cupilupiParent.authMutation({
  args:{
    childId:v.id("cupilupiChildren"),guardianPassword:v.string(),
    displayName:v.string(),dateOfBirth:v.union(v.string(),v.null()),
    grade:v.union(v.literal("preschool"),v.literal("1"),v.literal("2"),v.literal("3")),
    gender:v.union(v.literal("unspecified"),v.literal("girl"),v.literal("boy")),
  },
  handler:async(ctx,{childId,guardianPassword,displayName:raw,dateOfBirth,grade,gender})=>{
    const guardianId=await getAuthUserId(ctx);
    const denied=()=>({status:"forbidden" as const});
    if(!guardianId)return denied();
    const child=await ctx.db.get(childId);
    if(!child||(await ctx.db.get(child.familyId))?.guardianId!==guardianId)return denied();
    const guardian=await ctx.db.query("cupilupiParentLogin")
      .withIndex("by_user",q=>q.eq("userId",guardianId)).unique();
    if(!guardian)return denied();

    const displayName=raw.trim();
    if(raw.length>100||!displayName||displayName.length>24||/[\u0000-\u001f\u007f-\u009f]/u.test(raw))
      return {status:"invalid" as const};
    if(dateOfBirth!==null){
      const nowDate=new Date().toISOString().slice(0,10);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)||dateOfBirth<"1900-01-01"||dateOfBirth>nowDate)
        return {status:"invalid" as const};
      const date=new Date(dateOfBirth+"T00:00:00Z");
      if(!Number.isFinite(date.valueOf())||date.toISOString().slice(0,10)!==dateOfBirth)
        return {status:"invalid" as const};
    }
    const prior:unknown=JSON.parse(child.profile);
    if(!prior||typeof prior!=="object"||Array.isArray(prior))return {status:"invalid" as const};

    const now=Date.now(),reset=guardian.windowStart+rateWindow<=now,failures=reset?0:guardian.failures;
    if(!validParentPassword(guardianPassword))return {status:"password" as const};
    if(failures>=8)return {status:"rate" as const};
    const checked=await ctx.runMutation(parentPassword.public.verifyPassword,{userId:guardianId,password:guardianPassword});
    if(!checked.success){
      if(checked.userError.error==="RATE_LIMITED")return {status:"rate" as const};
      await ctx.db.patch(guardian._id,{failures:failures+1,windowStart:reset?now:guardian.windowStart});
      return {status:"password" as const};
    }
    await ctx.db.patch(guardian._id,{failures:0,windowStart:now});
    const profile=JSON.stringify({...prior,displayName,dateOfBirth,grade,gender});
    const credential=await ctx.db.query("cupilupiChildLogin")
      .withIndex("by_child",q=>q.eq("childId",childId)).unique();
    await ctx.db.patch(childId,{profile});
    return {status:"saved" as const,child:{id:childId,profile,settings:child.settings,sourceKind:child.sourceKind,pinUsername:credential?.login??null}};
  },
});

export const setCupiLupiChildPin=cupilupiChild.authMutation({
  args:{childId:v.id("cupilupiChildren"),login:v.string(),pin:v.string(),guardianPassword:v.string()},
  handler:async(ctx,{childId,login:raw,pin,guardianPassword})=>{
    const denied=()=>error("INVALID_CREDENTIALS");
    const guardianId=await getAuthUserId(ctx);
    const login=childLogin(raw);
    if(!guardianId||!login||!isPin(pin)||weak(pin)||!validParentPassword(guardianPassword))return denied();
    const child=await ctx.db.get(childId);
    if(!child||(await ctx.db.get(child.familyId))?.guardianId!==guardianId) return denied();
    const parent=await ctx.db.query("cupilupiParentLogin").withIndex("by_user",q=>q.eq("userId",guardianId)).unique();
    if(!parent)return denied();
    const now=Date.now(),reset=parent.windowStart+rateWindow<=now,failures=reset?0:parent.failures;
    if(failures>=8)return denied();
    const checked=await ctx.runMutation(parentPassword.public.verifyPassword,{userId:guardianId,password:guardianPassword});
    if(!checked.success){
      await ctx.db.patch(parent._id,{failures:failures+1,windowStart:reset?now:parent.windowStart});
      return denied();
    }
    await ctx.db.patch(parent._id,{failures:0,windowStart:now});
    if(child.childUserId||await ctx.db.query("cupilupiChildLogin").withIndex("by_login",q=>q.eq("login",login)).unique())
      return error("CHILD_LOGIN_ALREADY_BOUND");
    const recorded=await ctx.convexAuth.signUpWithoutSession({profile:{}});
    const userId=ctx.db.normalizeId("users",recorded.userId);
    if(!userId)throw new Error("Cannot provision child");
    const saved=await ctx.runMutation(portableStore.public._internal_dangerous_setPassword,
      {userId,password:await pinDigest(userId,pin,"cupilupi-child-pin-v1"),minimumLength:10});
    if(!saved.success)throw new Error("Cannot provision child");
    await ctx.db.insert("cupilupiChildLogin",{login,childId,userId,failures:0,windowStart:now});
    await ctx.db.patch(childId,{childUserId:userId,childConsentAt:now});
    return {status:"saved" as const};
  },
});

export const signInCupiLupiChild=cupilupiChild.authMutation({
  args:{login:v.string(),pin:v.string()},
  handler:async(ctx,{login:raw,pin})=>{
    const invalid=()=>error("INVALID_CREDENTIALS");
    const login=childLogin(raw);
    if(!login||!isPin(pin))return invalid();
    const row=await ctx.db.query("cupilupiChildLogin").withIndex("by_login",q=>q.eq("login",login)).unique();
    if(!row)return invalid();
    const child=await ctx.db.get(row.childId);
    if(!child||child.childUserId!==row.userId||child.childConsentAt===undefined)return invalid();
    const now=Date.now(),reset=row.windowStart+day<=now,failures=reset?0:row.failures;
    if(failures>=maxAttempts)return invalid();
    const verified=await ctx.runMutation(portableStore.public.verifyPassword,
      {userId:row.userId,password:await pinDigest(row.userId,pin,"cupilupi-child-pin-v1")});
    if(!verified.success){
      await ctx.db.patch(row._id,{failures:failures+1,windowStart:reset?now:row.windowStart});
      return invalid();
    }
    await ctx.db.patch(row._id,{failures:0,windowStart:now});
    const tokens=await ctx.convexAuth.completeSignIn({userId:row.userId,profile:{},authenticatedBy:portableStore});
    return {status:"complete" as const,tokens};
  },
});

export const cupilupiSession=query({
  args:{},
  handler:async ctx=>{
    const userId=await getAuthUserId(ctx);
    if(!userId)return null;
    const guardian=await ctx.db.query("cupilupiParentLogin").withIndex("by_user",q=>q.eq("userId",userId)).unique();
    if(guardian)return {role:"parent" as const,id:userId,email:guardian.email};
    const child=await ctx.db.query("cupilupiChildren").withIndex("by_child_user",q=>q.eq("childUserId",userId)).unique();
    if(!child||child.childConsentAt===undefined)return null;
    return {role:"child" as const,id:userId,childId:child._id,profile:child.profile,settings:child.settings};
  },
});
