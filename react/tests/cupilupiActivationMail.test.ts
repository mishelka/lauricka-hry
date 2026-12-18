import {describe,expect,it,vi} from "vitest";
import {createHash} from "node:crypto";
import {activationBrand} from "../convex/cupilupiActivationBrand";
import {renderActivationEmail,rehearseActivationGmail,SUBJECT} from "../convex/cupilupiActivationMail";

const fixture={
  mode:"isolated-fixture" as const,
  email:"cupilupi-signup-mail@example.invalid",
  proof:"a3".repeat(32),
  // One-pixel PNG used solely to exercise embedded MIME; not a brand asset.
  logo:{base64:"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR42mNgAAAAAgAB48oijwAAAABJRU5ErkJggg==",width:1,height:1},
};
const tokenUrl="https://oauth2.googleapis.com/token",sendUrl="https://gmail.googleapis.com/gmail/v1/users/me/messages/send";
const scope="https://www.googleapis.com/auth/gmail.send",session="cupi-activation-fixture-access-token";
const link="https://mishelka.github.io/lauricka-hry/#aktivacia="+fixture.proof;
const fromBase64=(value:string)=>Buffer.from(value,"base64").toString("utf8");

describe("CupiLupi activation mail fixture",()=>{
  it("renders Slovak MIME, an inline image, and exactly one pinned confirmation link",()=>{
    const message=renderActivationEmail(fixture);
    if(!message)throw new Error("Missing test MIME");
    expect(message.subject).toBe(SUBJECT);
    expect(message.text).toContain(link);
    expect(message.html.match(/<a\b[^>]+href="[^"]+"/g)).toHaveLength(1);
    expect(message.html).toContain(`href="${link}"`);
    expect(message.html).toContain('src="cid:cupilupi-activation-logo"');
    expect(message.html).not.toMatch(/<img[^>]+src="https?:|example\.invalid|\?aktivacia=/i);
    expect(message.raw).toMatch(/^[a-zA-Z0-9_-]+$/);
    const mime=Buffer.from(message.raw,"base64url").toString("utf8");
    expect(mime).toContain("From: CupiLupi <cupilupi.slovakia@gmail.com>\r\nTo: "+fixture.email);
    expect(mime).toContain("multipart/alternative");
    expect(mime).toContain("multipart/related");
    expect(mime).toContain("Content-ID: <cupilupi-activation-logo>");
    const decodedSubject=mime.match(/Subject: =\?UTF-8\?B\?([^?]+)\?=/)?.[1];
    expect(fromBase64(decodedSubject??"")).toBe(SUBJECT);
    const parts=Array.from(mime.matchAll(/Content-Transfer-Encoding: base64\r\n(?:[^\r]+\r\n)*?\r\n([\s\S]+?)\r\n--/g),
      x=>x[1].replace(/\r\n/g,""));
    expect(parts).toHaveLength(3);
    expect(parts).toContain(fixture.logo.base64);
    expect(parts.map(fromBase64)).toContain(message.html);
  });
  it("uses the reviewed full wordmark as an inline PNG without remote images",()=>{
    const png=Buffer.from(activationBrand.base64,"base64");
    expect(createHash("sha256").update(png).digest("hex")).toBe(activationBrand.sha256);
    expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([745,220]);
    const message=renderActivationEmail({email:fixture.email,proof:fixture.proof});
    expect(message?.html).toContain('src="cid:cupilupi-activation-logo" width="232" height="69" alt="CupiLupi"');
    const mime=Buffer.from(message?.raw??"","base64url").toString("utf8").replace(/\r\n/g,"");
    expect(mime).toContain(activationBrand.base64);
  });
  it("rejects header injection, malformed proofs, and unverifiable image metadata",()=>{
    expect(renderActivationEmail({...fixture,email:fixture.email+"\r\nBcc: other@example.invalid"})).toBeNull();
    expect(renderActivationEmail({...fixture,proof:fixture.proof+"&return=https://example.invalid"})).toBeNull();
    expect(renderActivationEmail({...fixture,logo:{...fixture.logo,width:900}})).toBeNull();
    expect(renderActivationEmail({...fixture,logo:{...fixture.logo,base64:"not-an-image"}})).toBeNull();
  });
  it("checks the exact Gmail OAuth scope and writes only through the synthetic interceptor",async()=>{
    const post=vi.fn(async (url:string,opts:RequestInit)=>{
      expect(opts.redirect).toBe("error");
      expect(opts.credentials).toBe("omit");
      if(url===tokenUrl){
        expect((opts.body as URLSearchParams).get("grant_type")).toBe("refresh_token");
        expect((opts.body as URLSearchParams).get("refresh_token")).toBe("not-a-real-refresh-token");
        return Response.json({access_token:session,token_type:"Bearer",scope});
      }
      expect(url).toBe(sendUrl);
      expect(new Headers(opts.headers).get("Authorization")).toBe("Bearer "+session);
      expect(JSON.parse(String(opts.body)).raw).toMatch(/^[a-zA-Z0-9_-]+$/);
      return Response.json({id:"synthetic-receipt"});
    });
    expect(await rehearseActivationGmail(fixture,post)).toEqual({status:"simulated"});
    expect(post).toHaveBeenCalledTimes(2);
    post.mockClear();
    expect(await rehearseActivationGmail({...fixture,email:"someone@example.com"},post)).toEqual({status:"disabled"});
    expect(post).not.toHaveBeenCalled();
    const wrongScope=vi.fn(async ()=>Response.json({access_token:session,token_type:"Bearer",scope:scope+" https://mail.google.com/"}));
    expect(await rehearseActivationGmail(fixture,wrongScope)).toEqual({status:"unavailable"});
    expect(wrongScope).toHaveBeenCalledTimes(1);
  });
});
