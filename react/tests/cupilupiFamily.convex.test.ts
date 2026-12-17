import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import { anyApi } from "convex/server";
import { registerCore, sessionIdentity } from "@convex-dev/auth/test";
import { registerPassword } from "@convex-dev/auth/components/password/test";
import { registerUsername } from "@convex-dev/auth/components/username/test";
import { createHash } from "node:crypto";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
const snapshot = {
  sourceParent:"fixture-source-guardian",
  children:[
    {sourceKey:"fixture-a",sourceKind:"account-child",revision:2,
      profile:'{"name":"Fixture A"}',progress:'{"words":{"stars":10}}',settings:null},
    {sourceKey:"fixture-b",sourceKind:"linked-tablet",revision:4,
      profile:'{"name":"Fixture B"}',progress:'{"numbers":{"stars":6}}',settings:'{"theme":"blue"}'},
  ],
};
const fingerprint=createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
beforeEach(() => {
  vi.stubEnv("PORTABLE_PIN_PEPPER", "ae".repeat(32));
  vi.stubEnv("CONVEX_CLOUD_URL", "https://family-fixture.convex.cloud");
});
afterEach(() => vi.unstubAllEnvs());

describe("Convex family progress boundaries", () => {
  it("preserves both revisions, only exposes them to the bound guardian, and refuses rebinding", async () => {
    const t=convexTest(schema,modules);
    registerCore(t);
    registerPassword(t);
    registerPassword(t,"portablePinPassword");
    registerUsername(t);
    const owner=await t.mutation(anyApi.auth.createPortablePinAccount,{username:"fixture guardian",password:"7352"});
    const other=await t.mutation(anyApi.auth.createPortablePinAccount,{username:"fixture unrelated",password:"3749"});
    if (owner.status!=="complete" || other.status!=="complete") throw new Error("Missing fixture identity");
    const guardian=t.withIdentity(sessionIdentity(owner.tokens));
    const stranger=t.withIdentity(sessionIdentity(other.tokens));
    const guardianId=owner.tokens.userId;
    const sourceParent=snapshot.sourceParent;
    await t.mutation(anyApi.cupilupiImport.stageFamily,{...snapshot,fingerprint});
    await expect(t.mutation(anyApi.cupilupiFamily.promoteFamily,{guardianId,sourceParent,fingerprint:"0".repeat(64)}))
      .rejects.toThrow("Invalid migration receipt");
    expect(await guardian.query(anyApi.cupilupiFamily.guardianChildren,{})).toEqual([]);
    const promoted=await t.mutation(anyApi.cupilupiFamily.promoteFamily,{guardianId,sourceParent,fingerprint});
    expect(promoted.status).toBe("promoted");
    const children=await guardian.query(anyApi.cupilupiFamily.guardianChildren,{});
    expect(children).toHaveLength(2);
    for(const child of children){
      const recorded=snapshot.children.find(f=>f.profile===child.profile)!;
      expect(child.settings).toBe(recorded.settings);
      const arg={childId:child.id};
      expect(await guardian.query(anyApi.cupilupiFamily.childProgress,arg)).toEqual({revision:recorded.revision,progress:recorded.progress});
      expect(await stranger.query(anyApi.cupilupiFamily.childProgress,arg)).toBeNull();
      expect(await t.query(anyApi.cupilupiFamily.childProgress,arg)).toBeNull();
    }
    expect(await stranger.query(anyApi.cupilupiFamily.guardianChildren,{})).toEqual([]);
    expect(await t.mutation(anyApi.cupilupiFamily.promoteFamily,{guardianId,sourceParent,fingerprint}))
      .toEqual({status:"unchanged",familyId:promoted.familyId});
    await expect(t.mutation(anyApi.cupilupiFamily.promoteFamily,{guardianId:other.tokens.userId,sourceParent,fingerprint}))
      .rejects.toThrow("Source family already bound");
  });
});
