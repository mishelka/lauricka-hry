// Reviewed activation message and an isolated Gmail-channel rehearsal. It
// does not mount a mail endpoint, read credentials, or send real mail.
import {activationBrand} from "./cupilupiActivationBrand";
const sender="cupilupi.slovakia@gmail.com";
const publicUrl="https://mishelka.github.io/lauricka-hry/";
const logoCid="cupilupi-activation-logo";
const gmailSendScope="https://www.googleapis.com/auth/gmail.send";
const emailPattern=/^[a-z0-9.!#$%&'*+/=?^_{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/;
const previewEmail=/^cupilupi-signup-[a-z0-9-]{1,48}@example\.invalid$/;
const proofPattern=/^[a-f0-9]{64}$/;
export const SUBJECT="Potvrď e-mail rodičovského účtu CupiLupi";
type BrandPng={base64:string;width:number;height:number};
type InterceptedPost=(url:string,options:RequestInit)=>Promise<Response>;
const tokenUrl="https://oauth2.googleapis.com/token";
const sendUrl="https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

const encode=(value:string)=>btoa(Array.from(new TextEncoder().encode(value),b=>String.fromCharCode(b)).join(""));
const fold=(value:string)=>(value.match(/.{1,76}/g)??[]).join("\r\n");
function validPng(logo:BrandPng):boolean{
  const {base64,width,height}=logo;
  if(base64.length<44||base64.length>140_000||base64.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)||
    !Number.isInteger(width)||!Number.isInteger(height)||width<1||width>1200||height<1||height>600)return false;
  try{
    const head=atob(base64.slice(0,40));
    const u32=(i:number)=>head.charCodeAt(i)*2**24+head.charCodeAt(i+1)*2**16+head.charCodeAt(i+2)*256+head.charCodeAt(i+3);
    return head.startsWith("\x89PNG\r\n\x1a\n")&&head.slice(12,16)==="IHDR"&&u32(16)===width&&u32(20)===height;
  }catch{return false;}
}

// No caller-supplied link destinations, logos from external URLs, or user
// content in the mail body. An approved PNG may be supplied by a reviewed
// release, not by the registration input or a provider response.
export function renderActivationEmail({email:raw,proof,logo=activationBrand,linkMode="release"}:{email:string;proof:string;logo?:BrandPng;linkMode?:"fixture"|"release"}){
  const email=raw.trim();
  if(raw!==email||email.length>254||!emailPattern.test(email)||!proofPattern.test(proof)||!validPng(logo))return null;
  const link=new URL(linkMode==="fixture"?"https://cupilupi-fixture.invalid/lauricka-hry/":publicUrl);
  link.hash="aktivacia="+proof;
  const width=Math.min(232,logo.width),height=Math.max(1,Math.round(width*logo.height/logo.width));
  const plain=[
    "CupiLupi",SUBJECT,"",
    "Na potvrdenie adresy otvor tento odkaz:",link.href,"",
    "Odkaz platí 24 hodín a dá sa použiť iba raz. Prihlásiš sa heslom z registrácie.",
    "Ak túto registráciu nepoznáš, túto správu môžeš ignorovať.",
  ].join("\r\n");
  const html=`<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#f4efff;color:#282140;font:16px/1.55 Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4efff"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#fff;border:1px solid #e6dcfc;border-radius:20px">
<tr><td style="padding:28px 24px">
<img src="cid:${logoCid}" width="${width}" height="${height}" alt="CupiLupi" style="display:block;max-width:100%;height:auto;margin:0 0 20px">
<h1 style="font-size:25px;line-height:1.25;color:#282140;margin:0 0 14px">Potvrď svoj e-mail</h1>
<p style="margin:0 0 20px">Potvrď adresu svojho rodičovského účtu a potom sa prihlás heslom z registrácie.</p>
<p style="margin:0 0 20px"><a href="${link.href}" style="display:inline-block;background:#524095;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:12px">Potvrdiť e-mail</a></p>
<p style="margin:0 0 8px">Odkaz platí 24 hodín a dá sa použiť iba raz.</p>
<p style="margin:0;color:#575168">Ak túto registráciu nepoznáš, túto správu môžeš ignorovať.</p>
</td></tr></table></td></tr></table></body></html>`;
  const alt="cupi-alt-"+crypto.randomUUID(),related="cupi-rel-"+crypto.randomUUID();
  const part=(type:string,value:string)=>[`Content-Type: ${type}; charset=UTF-8`,
    "Content-Transfer-Encoding: base64","",fold(encode(value))];
  const mime=[`From: CupiLupi <${sender}>`,`To: ${email}`,`Subject: =?UTF-8?B?${encode(SUBJECT)}?=`,
    "MIME-Version: 1.0",`Content-Type: multipart/alternative; boundary="${alt}"`,"",
    "--"+alt,...part("text/plain",plain),
    "--"+alt,`Content-Type: multipart/related; boundary="${related}"`,"",
    "--"+related,...part("text/html",html),
    "--"+related,'Content-Type: image/png; name="cupilupi-logo.png"',"Content-Transfer-Encoding: base64",
    `Content-ID: <${logoCid}>`,'Content-Disposition: inline; filename="cupilupi-logo.png"',"",fold(logo.base64),
    "--"+related+"--","--"+alt+"--",""].join("\r\n");
  return {subject:SUBJECT,text:plain,html,raw:encode(mime).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")};
}

// Fixture-only transport rehearsal: fixed fake credentials, a reserved
// address, and a mandatory interceptor. No default/global fetch, no provider
// config input and no production entry point.
export async function rehearseActivationGmail(input:{
  email:string;proof:string;logo:BrandPng;mode:"isolated-fixture";
},interceptedPost:InterceptedPost){
  if(input.mode!=="isolated-fixture"||!previewEmail.test(input.email)||typeof interceptedPost!=="function")return {status:"disabled" as const};
  const mime=renderActivationEmail(input);
  if(!mime)return {status:"invalid" as const};
  try{
    const token=await interceptedPost(tokenUrl,{
      method:"POST",redirect:"error",credentials:"omit",signal:AbortSignal.timeout(10000),
      body:new URLSearchParams({client_id:"cupi-fixture-client.invalid",client_secret:"not-a-real-secret",
        refresh_token:"not-a-real-refresh-token",grant_type:"refresh_token"}),
    });
    if(!token.ok)return {status:"unavailable" as const};
    const credential=await token.json();
    if(credential?.access_token!=="cupi-activation-fixture-access-token"||
       !/^Bearer$/i.test(credential.token_type??"")||credential.scope!==gmailSendScope)return {status:"unavailable" as const};
    const receipt=await interceptedPost(sendUrl,{
      method:"POST",redirect:"error",credentials:"omit",signal:AbortSignal.timeout(10000),
      headers:{Authorization:"Bearer "+credential.access_token,"Content-Type":"application/json"},
      body:JSON.stringify({raw:mime.raw}),
    });
    if(!receipt.ok)return {status:"unavailable" as const};
    const data=await receipt.json();
    return typeof data?.id==="string"&&data.id.length>0?{status:"simulated" as const}:{status:"unavailable" as const};
  }catch{return {status:"unavailable" as const};}
}
