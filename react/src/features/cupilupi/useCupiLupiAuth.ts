import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { cupilupiApi, type LoginReply } from "./convexTransport";

export function useCupiLupiAuth() {
  const {isAuthenticated,isLoading}=useConvexAuth();
  const session=useQuery(cupilupiApi.viewer,isAuthenticated?{}:"skip");
  const {setSession,signOut}=useAuthActions();
  const signInParent=useMutation(cupilupiApi.signInParent);
  const signInChild=useMutation(cupilupiApi.signInChild);
  const enrollParent=useMutation(cupilupiApi.enrollParent);
  const accept=async(reply:LoginReply)=>{
    if(reply.status==="error")return {status:"error" as const,code:reply.userError.error};
    await setSession(reply.tokens);
    return {status:"signed_in" as const};
  };
  return {
    session:isAuthenticated?session:null,
    loading:isLoading||(isAuthenticated&&session===undefined),
    async signIn(identifier:string,secret:string) {
      const login=identifier.trim();
      return accept(login.includes("@")?await signInParent({email:login,password:secret}):
        await signInChild({login,pin:secret}));
    },
    async enroll(ticket:string,password:string){return accept(await enrollParent({ticket,password}));},
    signOut,
  };
}
