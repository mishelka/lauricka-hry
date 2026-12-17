import {readFamilySnapshot} from './read-family-snapshot.mjs';
const path="/internal/cupilupi/migration";
const bytes=text=>new TextEncoder().encode(text);
const hex=data=>Array.from(new Uint8Array(data),b=>b.toString(16).padStart(2,'0')).join('');

// Call only from the private source's existing authenticated owner route.
// The owner, canonical email, and destination/key are trusted runtime values,
// not request JSON. Return the enrollment ticket only to that owner.
export async function sendFamilySnapshot(db,{parentSession,trustedOwner,verifiedParentEmail,convexSite,secret,now=Date.now},send=fetch){
  const destination=new URL(convexSite);
  if(destination.protocol!=="https:"||!/^(?:[-a-z0-9]+\.)+convex\.site$/.test(destination.hostname)||
      destination.port||destination.username||destination.password||destination.pathname!=="/"||destination.search||destination.hash||
      !/^[a-f0-9]{64}$/.test(secret??"")||typeof verifiedParentEmail!=="string"||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(verifiedParentEmail)||verifiedParentEmail.length>254)
    throw new Error("Migration configuration is incomplete");
  const stamp=String(now());
  const manifest=await readFamilySnapshot(db,{parentSession,trustedOwner,verifiedParentEmail,now:Number(stamp)});
  if(!manifest)return null;
  const ticket=hex(crypto.getRandomValues(new Uint8Array(32)));
  const ticketHash=hex(await crypto.subtle.digest("SHA-256",bytes(ticket)));
  const body=JSON.stringify({manifest,email:verifiedParentEmail,ticketHash});
  const hmac=await crypto.subtle.importKey("raw",Uint8Array.from(secret.match(/../g),v=>parseInt(v,16)),
    {name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const signature=hex(await crypto.subtle.sign("HMAC",hmac,bytes(stamp+"\n"+path+"\n"+body)));
  const res=await send(new URL(path,destination),{method:"POST",redirect:"error",cache:"no-store",
    headers:{"Content-Type":"application/json","X-Cupilupi-Sent-At":stamp,"X-Cupilupi-Signature":signature},body});
  if(!res.ok)throw new Error("Convex rejected migration");
  const receipt=await res.json();
  if(receipt?.fingerprint!==manifest.fingerprint||receipt.childCount!==manifest.children.length)
    throw new Error("Convex snapshot did not match");
  return {ticket,childCount:receipt.childCount};
}
