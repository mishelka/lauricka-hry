// Server-only adapter for the established, private source deployment.
// No credentials, source identities or endpoints belong in a public bundle.
// trustedOwner must be resolved from the platform's authenticated owner gate.
const selectSnapshot = `
WITH guardian AS (
  SELECT p.id FROM family_account_sessions s
  JOIN family_accounts p ON p.id=s.account_id
  JOIN family_linked_tablet_profiles l ON l.parent_id=p.id AND l.owner_id=?3
  WHERE s.token_hash=?1 AND s.expires_at>?2 AND p.role='parent' AND p.login=?4
)
SELECT g.id AS sender, 'r-'||c.id AS source_key, 'account-child' AS source_kind,
  cp.display_name,cp.grade,cp.date_of_birth,cp.gender,b.revision,b.progress_json,settings.settings_json
FROM guardian g
JOIN family_accounts c ON c.guardian_id=g.id AND c.role='child'
LEFT JOIN family_role_child_profiles cp ON cp.child_id=c.id
LEFT JOIN family_role_child_progress b ON b.child_id=c.id
LEFT JOIN cupilupi_profile_settings settings ON settings.owner_id=?3 AND settings.scope='child:'||c.id
UNION ALL
SELECT g.id, 'l-'||m.profile_key, 'linked-tablet',
  m.display_name,m.grade,m.date_of_birth,m.gender,b.revision,b.progress_json,settings.settings_json
FROM guardian g
JOIN family_linked_tablet_profiles l ON l.parent_id=g.id AND l.owner_id=?3
JOIN family_linked_child_metadata m ON m.parent_id=g.id AND m.owner_id=l.owner_id
LEFT JOIN cupilupi_tablet_playtest_backup b ON b.owner_id=l.owner_id
LEFT JOIN cupilupi_profile_settings settings ON settings.owner_id=l.owner_id AND settings.scope='tablet'
ORDER BY source_key
`;
function order(value) {
  if (Array.isArray(value)) return value.map(order);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key=>[key,order(value[key])]));
}
const object = value => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid snapshot data');
  return JSON.stringify(order(value));
};
async function digest(text) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),
    b=>b.toString(16).padStart(2,'0')).join('');
}
export async function readFamilySnapshot(db, { parentSession, trustedOwner, verifiedParentEmail, now=Date.now() }) {
  // Parent session and platform ownership are independent checks. The single,
  // read-only statement gives both children the same database snapshot.
  const email=typeof verifiedParentEmail==="string"?verifiedParentEmail.trim().normalize("NFC").toLowerCase():"";
  if (email.length>254||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return null;
  if (!db?.prepare || !/^[a-f0-9]{64}$/.test(parentSession??'') ||
    typeof trustedOwner!=='string' || !trustedOwner || trustedOwner.length>160 ||
    !Number.isSafeInteger(now)) return null;
  const {results}=await db.prepare(selectSnapshot).bind(await digest(parentSession),now,trustedOwner,email).all();
  if (!results?.length) return null;
  if (results.length>12 || results.filter(x=>x.source_kind==='linked-tablet').length!==1 ||
      !results.some(x=>x.source_kind==='account-child')) throw new Error('Incomplete family snapshot');
  const sourceParent=results[0].sender;
  const seen=new Set();
  const children=results.map(row=>{
    if (row.sender!==sourceParent || !/^[\w-]{1,160}$/.test(row.source_key) || seen.has(row.source_key) ||
        typeof row.display_name!=='string' || !row.display_name || !['preschool','1','2','3'].includes(row.grade) ||
        !Number.isSafeInteger(row.revision) || row.revision<1) throw new Error('Incomplete child snapshot');
    seen.add(row.source_key);
    return {
      sourceKey:row.source_key,sourceKind:row.source_kind,revision:row.revision,
      profile:object({displayName:row.display_name,grade:row.grade,dateOfBirth:row.date_of_birth??null,gender:row.gender??'unspecified'}),
      progress:object(JSON.parse(row.progress_json)),
      settings:row.settings_json==null?null:object(JSON.parse(row.settings_json)),
    };
  });
  const doc={sourceParent,children};
  const json=JSON.stringify(doc);
  if(new TextEncoder().encode(json).length>600_000) throw new Error('Family snapshot exceeds limit');
  return {...doc,fingerprint:await digest(json)};
}

// Read-only final source check. A stale snapshot is not promoted, and no
// source row is changed. Cross-store finalization still needs a quiet interval
// or an independently implemented write fence.
export async function requireCurrentFamilySnapshot(db,options,expectedFingerprint) {
  if(!/^[a-f0-9]{64}$/.test(expectedFingerprint??""))throw new Error("Invalid expected snapshot");
  const current=await readFamilySnapshot(db,options);
  if(!current||current.fingerprint!==expectedFingerprint)throw new Error("Source family snapshot changed; re-stage before promotion");
  return current;
}
