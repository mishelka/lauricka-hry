// Server-only adapter for an owner-private source behind verified Sites Dispatch.
// Not mounted by the public Pages build. An operator must enable it explicitly.
import {sendFamilySnapshot} from "./send-family-snapshot.mjs";

export const privateMigrationPath="/api/family/migrate-to-convex";
const safeHeaders={
  "Cache-Control":"private, no-store",
  "Referrer-Policy":"no-referrer",
  "X-Content-Type-Options":"nosniff",
  "X-Robots-Tag":"noindex",
};
const json=(value,status,extra={})=>Response.json(value,{status,headers:{...safeHeaders,...extra}});
const email=(raw)=>typeof raw==="string"?raw.trim().normalize("NFC").toLowerCase():"";
const validEmail=(value)=>value.length<=254&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
const ownerId=(value)=>typeof value==="string"&&/^[a-z0-9._:@-]{1,160}$/i.test(value);
const sessionToken=(value)=>typeof value==="string"&&/^[a-f0-9]{64}$/.test(value);
function strictOrigin(input,name){
  const url=new URL(input);
  if(url.protocol!=="https:"||url.username||url.password||url.port||url.pathname!=="/"||url.search||url.hash)
    throw new TypeError("Invalid "+name+" origin");
  return url.origin;
}
export function createPrivateFamilyMigration({sourceSite,targetSite,resolveTrustedIdentity,readParentSession,migrate=sendFamilySnapshot}){
  const permittedSource=strictOrigin(sourceSite,"source");
  const permittedTarget=strictOrigin(targetSite,"destination");
  if(!/^(?:[-a-z0-9]+\.)+convex\.site$/.test(new URL(permittedTarget).hostname)||
     typeof resolveTrustedIdentity!=="function"||typeof readParentSession!=="function"||typeof migrate!=="function")
    throw new TypeError("Private migration requires a verified owner resolver, parent session reader and Convex destination");
  return async function handle(request,env){
    const url=new URL(request.url);
    if(url.pathname!==privateMigrationPath)return null;
    if(url.origin!==permittedSource||url.search||env.CUPILUPI_CONVEX_MIGRATION_ENABLED!=="1")
      return json({error:"not_found"},404);
    if(request.method!=="POST")return json({error:"method_not_allowed"},405,{Allow:"POST"});
    if(request.headers.get("Origin")!==permittedSource||request.body!==null)
      return json({error:"forbidden"},403);
    const expected=email(env.FAMILY_OWNER_EMAIL),recipient=email(env.CUPILUPI_CANONICAL_RECIPIENT_EMAIL)||expected;
    const secret=env.CUPILUPI_MIGRATION_KEY,db=env.TABLET_DB;
    if(!validEmail(expected)||!validEmail(recipient)||!db?.prepare||
       !/^[a-f0-9]{64}$/.test(secret??"")||env.CUPILUPI_MIGRATION_TARGET!==permittedTarget)
      return json({error:"unavailable"},503);
    try {
      const who=await resolveTrustedIdentity(request);
      const token=await readParentSession(request);
      if(!ownerId(who?.id)||email(who.email)!==expected||
         (env.FAMILY_OWNER_ID&&who.id!==env.FAMILY_OWNER_ID)||!sessionToken(token))
        return json({error:"forbidden"},403);
      const result=await migrate(db,{parentSession:token,trustedOwner:who.id,
        verifiedParentEmail:recipient,convexSite:permittedTarget,secret});
      if(!result)return json({error:"forbidden"},403);
      if(!sessionToken(result.ticket)||!Number.isInteger(result.childCount)||result.childCount<1||result.childCount>12)
        return json({error:"unavailable"},503);
      return json({ticket:result.ticket,childCount:result.childCount},200);
    } catch {return json({error:"unavailable"},503);}
  };
}
