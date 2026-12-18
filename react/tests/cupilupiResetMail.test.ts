import {describe,expect,it,vi} from "vitest";
import {resetMailConfig,sendParentResetMail} from "../convex/cupilupiResetMail";

const sample={
  CUPILUPI_PARENT_RESET_ENABLED:"1",CUPILUPI_GMAIL_FROM:"cupilupi.slovakia@gmail.com",
  CUPILUPI_PUBLIC_URL:"https://mishelka.github.io/lauricka-hry/",CUPILUPI_RESET_RECIPIENT:"parent@example.invalid",
  CUPILUPI_GMAIL_CLIENT_ID:"mock-client",CUPILUPI_GMAIL_CLIENT_SECRET:"mock-secret",CUPILUPI_GMAIL_REFRESH_TOKEN:"mock-refresh",
};
const proof="ab".repeat(32);
describe("CupiLupi parent recovery email",()=>{
  it("uses only the configured mailbox, Gmail send scope and a private URL fragment",async()=>{
    const send=vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({access_token:"mock-bearer",token_type:"Bearer",scope:"https://www.googleapis.com/auth/gmail.send"}))
      .mockResolvedValueOnce(Response.json({id:"mock-accepted"}));
    const cfg=resetMailConfig(sample)!;
    expect(await sendParentResetMail(cfg,{email:sample.CUPILUPI_RESET_RECIPIENT,proof},send)).toBe(true);
    expect(send.mock.calls.map(([url,opts])=>[url,opts?.redirect])).toEqual([
      ["https://oauth2.googleapis.com/token","error"],["https://gmail.googleapis.com/gmail/v1/users/me/messages/send","error"],
    ]);
    const opts=send.mock.calls[1][1]!;
    const raw=Buffer.from(JSON.parse(opts.body as string).raw,"base64url").toString("utf8");
    expect(raw).toContain("To: parent@example.invalid");
    expect(raw).not.toContain("mock-bearer");
    const plain=raw.split("\r\n\r\n")[2].split("\r\n--")[0].replace(/\r\n/g,"");
    expect(Buffer.from(plain,"base64").toString("utf8")).toContain("https://mishelka.github.io/lauricka-hry/#reset="+proof);
  });
  it("does not deliver to an unintended recipient or accept a different public host or provider scope",async()=>{
    const cfg=resetMailConfig(sample)!;
    const send=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({access_token:"mock",token_type:"Bearer",scope:"unrelated"}));
    expect(resetMailConfig({...sample,CUPILUPI_PUBLIC_URL:"https://other.invalid/"})).toBeNull();
    expect(resetMailConfig({...sample,CUPILUPI_PARENT_RESET_ENABLED:"0"})).toBeNull();
    expect(await sendParentResetMail(cfg,{email:"other@example.invalid",proof},send)).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(await sendParentResetMail(cfg,{email:cfg.recipient,proof},send)).toBe(false);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
