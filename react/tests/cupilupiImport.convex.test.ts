import { describe, it, expect } from "vitest";
import { convexTest } from "convex-test";
import { anyApi } from "convex/server";
import { createHash } from "node:crypto";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
const snapshot = {
  sourceParent: "fixture-guardian",
  children: [
    {sourceKey:"fixture-child-a",sourceKind:"account-child",revision:2,
      profile:'{"name":"Fixture A"}',progress:'{"words":{"stars":10}}',settings:null},
    {sourceKey:"fixture-child-b",sourceKind:"linked-tablet",revision:4,
      profile:'{"name":"Fixture B"}',progress:'{"numbers":{"stars":6}}',settings:'{"theme":"blue"}'},
  ],
};
const digest = (data: typeof snapshot) => createHash("sha256").update(JSON.stringify(data)).digest("hex");
describe("private Convex migration inbox", () => {
  it("stages both source types atomically and is safe to retry", async () => {
    const t = convexTest(schema, modules);
    const fingerprint = digest(snapshot);
    expect(await t.mutation(anyApi.cupilupiImport.stageFamily, {...snapshot,fingerprint}))
      .toEqual({status:"staged",fingerprint,childCount:2});
    expect(await t.mutation(anyApi.cupilupiImport.stageFamily, {...snapshot,children:[...snapshot.children].reverse(),fingerprint}))
      .toEqual({status:"unchanged",fingerprint,childCount:2});
    expect(await t.query(anyApi.cupilupiImport.stagedReceipt,{sourceParent:snapshot.sourceParent}))
      .toEqual({fingerprint,childCount:2});
    expect(await t.query(anyApi.cupilupiImport.stagedReceipt,{sourceParent:"other-guardian"})).toBeNull();
  });
  it("rejects a conflicting retry and leaves the first copy untouched", async () => {
    const t = convexTest(schema, modules);
    const fingerprint = digest(snapshot);
    await t.mutation(anyApi.cupilupiImport.stageFamily,{...snapshot,fingerprint});
    const changed = {...snapshot,children:snapshot.children.map((row,index)=>index?row:{...row,revision:3})};
    await expect(t.mutation(anyApi.cupilupiImport.stageFamily,{...changed,fingerprint:digest(changed)}))
      .rejects.toThrow("Migration already staged");
    expect(await t.query(anyApi.cupilupiImport.stagedReceipt,{sourceParent:snapshot.sourceParent}))
      .toEqual({fingerprint,childCount:2});
  });
  it("rejects a mismatched fingerprint and duplicate child keys before any write", async () => {
    const t = convexTest(schema, modules);
    const fingerprint = "0".repeat(64);
    await expect(t.mutation(anyApi.cupilupiImport.stageFamily,{...snapshot,fingerprint}))
      .rejects.toThrow("Migration manifest mismatch");
    await expect(t.mutation(anyApi.cupilupiImport.stageFamily,{...snapshot,
      children:[snapshot.children[0],snapshot.children[0]],fingerprint})).rejects.toThrow("Invalid child record");
    expect(await t.query(anyApi.cupilupiImport.stagedReceipt,{sourceParent:snapshot.sourceParent})).toBeNull();
  });
});
