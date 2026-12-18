// Fixed provider and first release address. Staging never enables live mail.
const sender="cupilupi.slovakia@gmail.com";
const gmailSendScope="https://www.googleapis.com/auth/gmail.send";
const publicUrl="https://mishelka.github.io/lauricka-hry/";
const mailbox=/^[a-z0-9.!#$%&'*+/=?^_{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
type Config={clientId:string;clientSecret:string;refreshToken:string;recipient:string;};
export function resetMailConfig(env:Record<string,string|undefined>):Config|null{
  const {CUPILUPI_GMAIL_CLIENT_ID:clientId,CUPILUPI_GMAIL_CLIENT_SECRET:clientSecret,
    CUPILUPI_GMAIL_REFRESH_TOKEN:refreshToken,CUPILUPI_RESET_RECIPIENT:rawRecipient}=env;
  const recipient=rawRecipient?.trim().toLowerCase();
  if(env.CUPILUPI_PARENT_RESET_ENABLED!=="1"||env.CUPILUPI_PUBLIC_URL!==publicUrl||
     env.CUPILUPI_GMAIL_FROM!==sender||!recipient||recipient.length>254||!mailbox.test(recipient)||
     !clientId||!clientSecret||!refreshToken||[clientId,clientSecret,refreshToken].some(v=>v.length>4096))return null;
  return {clientId,clientSecret,refreshToken,recipient};
}
const encode=(value:string)=>btoa(Array.from(new TextEncoder().encode(value),b=>String.fromCharCode(b)).join(""));
const fold=(value:string)=>(value.match(/.{1,76}/g)??[]).join("\r\n");
function rawResetMessage(email:string,proof:string){
  const link=new URL(publicUrl);
  link.hash="reset="+proof;
  const subject="CupiLupi: Obnov heslo k rodičovskému účtu";
  const boundary="cupilupi-"+crypto.randomUUID();
  const plain="Na nastavenie nového hesla použi tento odkaz: "+link.href+
    "\r\nOdkaz platí 15 minút a dá sa použiť iba raz. Ak si o obnovu nežiadala, správu môžeš ignorovať.";
  const html='<html lang="sk"><meta charset="utf-8"><body style="font-family:Arial;background:#eeeafd;color:#262044;padding:24px"><main style="background:white;padding:24px;border-radius:20px;max-width:500px;margin:auto"><h1>CupiLupi</h1><h2>Obnov heslo k rodičovskému účtu</h2><p><a style="color:#332573" href="'+link.href+'">Nastaviť nové heslo</a></p><p>Odkaz platí 15 minút a dá sa použiť iba raz.</p><p>Ak si o obnovu nežiadala, správu môžeš ignorovať.</p></main></body></html>';
  const mime=[`From: CupiLupi <${sender}>`,`To: ${email}`,`Subject: =?UTF-8?B?${encode(subject)}?=`,
    "MIME-Version: 1.0",`Content-Type: multipart/alternative; boundary="${boundary}"`,"",
    ...([["text/plain",plain],["text/html",html]] as const).flatMap(([type,value])=>[
      "--"+boundary,`Content-Type: ${type}; charset=UTF-8`,"Content-Transfer-Encoding: base64","",fold(encode(value))]),
    "--"+boundary+"--",""].join("\r\n");
  return encode(mime).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
}
export async function sendParentResetMail(config:Config,{email,proof}:{email:string;proof:string},send:typeof fetch){
  if(email!==config.recipient||email.length>254||!mailbox.test(email)||!/^[a-f0-9]{64}$/.test(proof))return false;
  const token=await send("https://oauth2.googleapis.com/token",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(10000),
    body:new URLSearchParams({client_id:config.clientId,client_secret:config.clientSecret,
      refresh_token:config.refreshToken,grant_type:"refresh_token"}),
  });
  if(!token.ok)return false;
  const credential=await token.json();
  if(typeof credential?.access_token!=="string"||!credential.access_token||
     !/^Bearer$/i.test(credential.token_type??"")||credential.scope&&credential.scope.trim()!==gmailSendScope)return false;
  const receipt=await send("https://gmail.googleapis.com/gmail/v1/users/me/messages/send",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(10000),
    headers:{Authorization:"Bearer "+credential.access_token,"Content-Type":"application/json"},
    body:JSON.stringify({raw:rawResetMessage(email,proof)}),
  });
  if(!receipt.ok)return false;
  const data=await receipt.json();
  return typeof data?.id==="string"&&data.id.length>0;
}
