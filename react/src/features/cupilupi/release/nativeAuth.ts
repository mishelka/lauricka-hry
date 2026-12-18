import {AuthClient,InMemoryStorage} from "@convex-dev/auth/browser";
import type {SpaAuthApi} from "@convex-dev/auth/browser";
import {ConvexHttpClient} from "convex/browser";
import {makeFunctionReference} from "convex/server";
import {cupilupiApi,createScopedChildProgress,type CupiSession,type ChildProfileEdit} from "../convexTransport";

type Session=NonNullable<CupiSession>;
const refresh=makeFunctionReference<"mutation",{refreshToken:string},Awaited<ReturnType<SpaAuthApi["refreshSession"]>>>("auth:refreshSession");
const revoke=makeFunctionReference<"mutation",{refreshToken:string},null>("auth:signOut");
declare const __CUPILUPI_RELEASE__:boolean;
declare const __CUPILUPI_CONVEX_ORIGIN__:string;
const beginsPreviewEmail=/^cupilupi-signup-[a-z0-9-]{1,48}@example\.invalid$/;
export function acceptsNativeSignupAddress(email:string){
  return __CUPILUPI_RELEASE__?
    email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)&&!email.endsWith(".invalid"):
    beginsPreviewEmail.test(email);
}
export const hexProof=/^[0-9a-f]{64}$/;

export function makeNativeAuth(origin:string,storage=new InMemoryStorage()){
  // Runtime metadata cannot redirect this bundle away from its pinned Convex host.
  if(origin!==__CUPILUPI_CONVEX_ORIGIN__)throw new Error("Unapproved CupiLupi environment");
  const createClient=()=>new ConvexHttpClient(origin,{logger:false});
  const unauth=createClient();
  const auth=new AuthClient({mode:"spa",storage,storageNamespace:"CupiLupiNativeRoot",
    authApi:{refreshSession:refreshToken=>unauth.mutation(refresh,{refreshToken}),
      signOut:async refreshToken=>{await unauth.mutation(revoke,{refreshToken});}}});
  const ready=auth.init();
  let active:Session|null=null,epoch=0,signing=false;
  async function scoped(){
    await ready;
    const token=await auth.fetchAccessToken({forceRefreshToken:false});
    if(!token||!active)throw new Error("Session no longer available");
    const client=createClient();client.setAuth(token);
    const observed=epoch,account=active;
    return {client,account,inScope:()=>observed===epoch&&active?.id===account.id};
  }
  return {
    async login(identifier:string,secret:string,role:Session["role"]):Promise<Session|null>{
      await ready;
      if(signing||active)return null;
      signing=true;const observed=epoch;
      try{
        const reply=role==="parent"?await unauth.mutation(cupilupiApi.signInParent,{email:identifier,password:secret}):
          await unauth.mutation(cupilupiApi.signInChild,{login:identifier,pin:secret});
        if(reply.status!=="complete")return null;
        const discard=()=>unauth.mutation(revoke,{refreshToken:reply.tokens.refreshToken}).catch(()=>null);
        const client=createClient();client.setAuth(reply.tokens.accessToken);
        let account:CupiSession;
        try{account=await client.query(cupilupiApi.viewer,{});}catch(e){await discard();throw e;}
        if(account?.role!==role||account.id!==reply.tokens.userId||observed!==epoch){await discard();return null;}
        await auth.setSession(reply.tokens);
        if(observed!==epoch){await auth.signOut().catch(()=>null);return null;}
        return active=account;
      }finally{signing=false;}
    },
    async logout(){
      const stale=active;active=null;epoch++;
      if(stale)await auth.signOut();
    },
    async children(){
      const session=await scoped();
      if(session.account.role!=="parent")throw new Error("Not the parent");
      const roster=await session.client.query(cupilupiApi.children,{});
      if(!session.inScope())throw new Error("Session changed");
      return roster;
    },
    async addChild(input:ChildProfileEdit&{requestId:string;guardianPassword:string}){
      const session=await scoped();
      if(session.account.role!=="parent"||!session.inScope())return {status:"forbidden"} as const;
      const result=await session.client.mutation(cupilupiApi.addChild,input);
      if(!session.inScope())return {status:"forbidden"} as const;
      return result;
    },
    async updateChild(input:ChildProfileEdit&{childId:string;guardianPassword:string}){
      const session=await scoped();
      if(session.account.role!=="parent"||!session.inScope())return {status:"forbidden"} as const;
      const result=await session.client.mutation(cupilupiApi.editChild,input);
      if(!session.inScope())return {status:"forbidden"} as const;
      return result;
    },
    async setChildPin(input:{childId:string;login:string;pin:string;guardianPassword:string}){
      const session=await scoped();
      if(session.account.role!=="parent"||!session.inScope())return {status:"error",userError:{error:"FORBIDDEN"}} as const;
      const result=await session.client.mutation(cupilupiApi.setChildPin,input);
      if(!session.inScope())return {status:"error",userError:{error:"FORBIDDEN"}} as const;
      return result;
    },
    childProgressPort(account:Extract<Session,{role:"child"}>){
      const observed=epoch;
      const check=(id:string)=>observed===epoch&&active?.role==="child"&&active.id===account.id&&active.childId===id;
      return createScopedChildProgress(account,{
        async read(id){
          if(!check(id))return null;
          const session=await scoped();
          if(!session.inScope()||!check(id))return null;
          return session.client.query(cupilupiApi.progress,{childId:id});
        },
        async save(id,revision,progress){
          if(!check(id))return {status:"forbidden"};
          const session=await scoped();
          if(!session.inScope()||!check(id))return {status:"forbidden"};
          return session.client.mutation(cupilupiApi.saveProgress,{childId:id,expectedRevision:revision,progress});
        },
      },()=>observed===epoch?active:null);
    },
    async ownProgress(){
      const session=await scoped();
      if(session.account.role!=="child")throw new Error("Not the child");
      const progress=await session.client.query(cupilupiApi.progress,{childId:session.account.childId});
      if(!session.inScope())throw new Error("Session changed");
      return progress;
    },
    async signup(email:string,password:string,browserSecret:string){
      await ready;
      if(active||!acceptsNativeSignupAddress(email)||!hexProof.test(browserSecret))return false;
      const result=await unauth.mutation(cupilupiApi.beginParentSignup,{email,password,browserSecret});
      return result.status==="accepted";
    },
    async activate(proof:string,confirmation:{browserSecret?:string;password?:string}){
      await ready;
      if(active||!hexProof.test(proof))return false;
      const result=await unauth.mutation(cupilupiApi.activateParentSignup,{proof,...confirmation});
      return result.status==="activated";
    },
  };
}

export type NativeAuth=ReturnType<typeof makeNativeAuth>;
