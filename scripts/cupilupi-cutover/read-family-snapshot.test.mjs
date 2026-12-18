import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFamilySnapshot, requireCurrentFamilySnapshot } from './read-family-snapshot.mjs';

const parentSession='f5'.repeat(32);
const hash=text=>createHash('sha256').update(text).digest('hex');
const now=1_000_000;
const verifiedParentEmail='parent@example.invalid';
function fixture(){
  const raw=new DatabaseSync(':memory:');
  raw.exec(`
    CREATE TABLE family_account_sessions(token_hash TEXT,account_id TEXT,expires_at INT);
    CREATE TABLE family_accounts(id TEXT,guardian_id TEXT,role TEXT,login TEXT);
    CREATE TABLE family_role_child_profiles(child_id TEXT,display_name TEXT,grade TEXT,date_of_birth TEXT,gender TEXT);
    CREATE TABLE family_role_child_progress(child_id TEXT,revision INT,progress_json TEXT);
    CREATE TABLE family_linked_tablet_profiles(parent_id TEXT,owner_id TEXT);
    CREATE TABLE family_linked_child_metadata(parent_id TEXT,owner_id TEXT,profile_key TEXT,display_name TEXT,grade TEXT,date_of_birth TEXT,gender TEXT);
    CREATE TABLE cupilupi_tablet_playtest_backup(owner_id TEXT,revision INT,progress_json TEXT);
    CREATE TABLE cupilupi_profile_settings(owner_id TEXT,scope TEXT,settings_json TEXT);
    INSERT INTO family_accounts VALUES ('parent-fixture',NULL,'parent','parent@example.invalid'),('child-fixture','parent-fixture','child','fixture-a'),('child-other','parent-other','child','unrelated-child');
    INSERT INTO family_role_child_profiles VALUES ('child-fixture','Fixture A','2',NULL,'unspecified'),('child-other','Unrelated','3',NULL,'unspecified');
    INSERT INTO family_role_child_progress VALUES ('child-fixture',4,'{"games":{"player":{"yi":{"bestStars":5}}}}'),('child-other',9,'{}');
    INSERT INTO family_linked_tablet_profiles VALUES ('parent-fixture','fixture-owner');
    INSERT INTO family_linked_child_metadata VALUES ('parent-fixture','fixture-owner','linked-fixture','Fixture B','preschool',NULL,'unspecified');
    INSERT INTO cupilupi_tablet_playtest_backup VALUES ('fixture-owner',3,'{"numbers":{"5":3}}');
    INSERT INTO cupilupi_profile_settings VALUES ('fixture-owner','tablet','{"theme":"blue"}');
  `);
  raw.prepare('INSERT INTO family_account_sessions VALUES (?,?,?)').run(hash(parentSession),'parent-fixture',now+10);
  return {raw,db:{prepare:(sql)=>({bind:(...args)=>({all:async()=>({results:raw.prepare(sql).all(Object.fromEntries(args.map((a,i)=>[String(i+1),a])))})})})}};
}

test('reads two source types consistently without including unrelated children, sessions or authentication secrets',async()=>{
  const {db}=fixture();
  const data=await readFamilySnapshot(db,{parentSession,verifiedParentEmail,trustedOwner:'fixture-owner',now});
  const {fingerprint,...body}=data;
  assert.equal(fingerprint,hash(JSON.stringify(body)));
  assert.deepEqual(data.children.map(p=>[p.sourceKind,p.revision]),[['linked-tablet',3],['account-child',4]]);
  assert.equal(JSON.parse(data.children[0].settings).theme,'blue');
  assert.equal(JSON.parse(data.children[1].progress).games.player.yi.bestStars,5);
  assert(!JSON.stringify(data).includes('Unrelated'));
  assert(!JSON.stringify(data).includes(parentSession));
});
test('refuses missing, mismatched and expired authorization and fails closed on a missing real snapshot',async()=>{
  const {db,raw}=fixture();
  assert.equal(await readFamilySnapshot(db,{parentSession,verifiedParentEmail,trustedOwner:'other-owner',now}),null);
  assert.equal(await readFamilySnapshot(db,{parentSession,verifiedParentEmail,trustedOwner:'fixture-owner',now:now+10}),null);
  assert.equal(await readFamilySnapshot(db,{parentSession:undefined,verifiedParentEmail,trustedOwner:'fixture-owner',now}),null);
  assert.equal(await readFamilySnapshot(db,{parentSession,verifiedParentEmail:'other@example.invalid',trustedOwner:'fixture-owner',now}),null);
  raw.exec("DELETE FROM family_role_child_progress WHERE child_id='child-fixture'");
  await assert.rejects(readFamilySnapshot(db,{parentSession,verifiedParentEmail,trustedOwner:'fixture-owner',now}),/Incomplete child snapshot/);
});

test('sends only to an approved Convex host and never includes the clear one-use ticket',async()=>{
  const {sendFamilySnapshot}=await import('./send-family-snapshot.mjs');
  const {db}=fixture();
  const options={parentSession,verifiedParentEmail,trustedOwner:'fixture-owner',
    convexSite:'https://synthetic-fixture.eu-west-1.convex.site',secret:'4a'.repeat(32),now:()=>now};
  let request=null;
  const deliver=async(url,input)=>{
    request={url,input};
    const msg=JSON.parse(input.body);
    return Response.json({fingerprint:msg.manifest.fingerprint,childCount:2});
  };
  const answered=await sendFamilySnapshot(db,options,deliver);
  assert.equal(answered.childCount,2);
  assert.equal(request.url.pathname,'/internal/cupilupi/migration');
  const data=JSON.parse(request.input.body);
  assert.equal(data.ticketHash,hash(answered.ticket));
  assert(!request.input.body.includes(answered.ticket));
  assert(!request.input.body.includes(parentSession));
  assert.equal(request.input.redirect,'error');
  await assert.rejects(sendFamilySnapshot(db,{...options,convexSite:'https://example.invalid'},deliver),
    /configuration is incomplete/);
});

test("a completed old-source game invalidates the previous handoff without altering either child",async()=>{
  const {db,raw}=fixture();
  const options={parentSession,verifiedParentEmail,trustedOwner:'fixture-owner',now};
  const first=await readFamilySnapshot(db,options);
  const oldTablet=first.children[0];
  raw.prepare("UPDATE family_role_child_progress SET revision=revision+1,progress_json=? WHERE child_id='child-fixture'")
    .run('{"games":{"player":{"obojake":{"bestStars":3},"yi":{"bestStars":5}}}}');
  await assert.rejects(requireCurrentFamilySnapshot(db,options,first.fingerprint),/Source family snapshot changed/);
  const fresh=await readFamilySnapshot(db,options);
  assert.notEqual(fresh.fingerprint,first.fingerprint);
  assert.deepEqual(fresh.children[0],oldTablet);
  assert.equal(fresh.children[1].revision,first.children[1].revision+1);
  assert.equal(JSON.parse(fresh.children[1].progress).games.player.obojake.bestStars,3);
  assert.deepEqual(await requireCurrentFamilySnapshot(db,options,fresh.fingerprint),fresh);
  assert.deepEqual(await readFamilySnapshot(db,options),fresh);
});
