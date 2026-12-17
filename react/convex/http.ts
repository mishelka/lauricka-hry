import { httpRouter, makeFunctionReference } from "convex/server";
import { httpAction } from "./_generated/server";

declare const process:{env:Record<string,string|undefined>};
const router=httpRouter();
const pathname="/internal/cupilupi/migration";
const hex32=/^[a-f0-9]{64}$/;
const limit=650_000;
const enc=new TextEncoder();
const response=(status:number,result:object)=>Response.json(result,{status,headers:{
  "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer",
}});
const error=(status:number)=>response(status,{error:"migration_unavailable"});
const fromHex=(value:string)=>Uint8Array.from(value.match(/../g)??[],v=>parseInt(v,16));
const receiveMigration=makeFunctionReference<"mutation">("cupilupiEnrollment:receiveFamilyMigration");

router.route({path:pathname,method:"POST",handler:httpAction(async(ctx,request)=>{
  // No browser CORS, cookies, or wider deploy credentials. This scoped key must
  // be absent on all ordinary deployments until the owner-approved transfer.
  const key=process.env.CUPILUPI_MIGRATION_KEY;
  if(!key||!hex32.test(key))return error(404);
  const url=new URL(request.url);
  const stamp=request.headers.get("X-Cupilupi-Sent-At")??"";
  const tag=request.headers.get("X-Cupilupi-Signature")??"";
  if(url.search||request.headers.get("Origin")||!hex32.test(tag)||!/^\d{13}$/.test(stamp)||
    Math.abs(Date.now()-Number(stamp))>120_000||request.headers.get("Content-Type")!=="application/json")
    return error(403);
  const stream=request.body?.getReader();
  if(!stream)return error(400);
  const decoder=new TextDecoder("utf-8",{fatal:true});
  let text="", size=0;
  try {
    for(;;){
      const next=await stream.read();
      if(next.done)break;
      size+=next.value.byteLength;
      if(size>limit){await stream.cancel();return error(413);}
      text+=decoder.decode(next.value,{stream:true});
    }
    text+=decoder.decode();
    const hmac=await crypto.subtle.importKey("raw",fromHex(key),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    if(!await crypto.subtle.verify("HMAC",hmac,fromHex(tag),enc.encode(stamp+"\n"+pathname+"\n"+text)))return error(403);
    const input=JSON.parse(text);
    const receipt=await ctx.runMutation(receiveMigration,input);
    return response(200,receipt);
  }catch{return error(400);}
})});
export default router;
