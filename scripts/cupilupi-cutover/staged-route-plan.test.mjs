import test from "node:test";
import assert from "node:assert/strict";
import { archivedFallback, plannedRedirect } from "./staged-route-plan.mjs";

test("the legacy /react entry is not redirected to the new game",()=>{
  assert.equal(plannedRedirect("/lauricka-hry/react"),"/lauricka-hry/react/");
  assert.equal(plannedRedirect("/lauricka-hry/react/"),null);
  assert.equal(plannedRedirect("/lauricka-hry/react/index.html"),null);
  assert.equal(plannedRedirect("/lauricka-hry"),"/lauricka-hry/");
});
test("existing shorthand and archive addresses stay available",()=>{
  assert.equal(plannedRedirect("/lauricka-hry/obojake.html"),"/lauricka-hry/react/obojake");
  assert.equal(plannedRedirect("/lauricka-hry/old"),"/lauricka-hry/old/");
  assert.equal(plannedRedirect("/lauricka-hry/old/"),null);
  assert.equal(plannedRedirect("/lauricka-hry/react/doplnovacky/dtnl"),null);
});
test("known deep links keep their original legacy or archive base",()=>{
  for (const base of ["react","old"]) {
    assert.equal(archivedFallback("/lauricka-hry/"+base+"/yi"),
      "/lauricka-hry/"+base+"/?p=%2Flauricka-hry%2F"+base+"%2Fyi");
    assert.equal(archivedFallback("/lauricka-hry/"+base+"/doplnovacky/dtnl/"),
      "/lauricka-hry/"+base+"/?p=%2Flauricka-hry%2F"+base+"%2Fdoplnovacky%2Fdtnl");
  }
});
test("unknown paths and assets stay out of both apps",()=>{
  for(const path of ["/lauricka-hry/","/lauricka-hry/sound-recorder","/lauricka-hry/react/assets/index.js",
    "/lauricka-hry/react/%2fother","/lauricka-hry/old/unknown-game","/not-this-project/react/","/lauricka-hry/react/yi?fake=true"]){
    assert.equal(plannedRedirect(path),null);
    assert.equal(archivedFallback(path),null);
  }
});
