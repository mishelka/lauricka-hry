import test from "node:test";
import assert from "node:assert/strict";
import { plannedRedirect } from "./staged-route-plan.mjs";

test("legacy root slash variants reach CupiLupi without reusing the old query",()=>{
  for(const suffix of ["react","react/","react/index.html"]){
    const url=new URL("https://mishelka.github.io/lauricka-hry/"+suffix+"?code=old-demo#old-hash");
    const target=plannedRedirect(url.pathname);
    assert.equal(target,"/lauricka-hry/");
    assert.equal(new URL(target,url.origin).search,"");
  }
});
test("a deep bookmark and old HTML shortcuts still get to the corresponding archived game",()=>{
  assert.equal(plannedRedirect("/lauricka-hry/react/doplnovacky/dtnl"),"/lauricka-hry/old/doplnovacky/dtnl");
  assert.equal(plannedRedirect("/lauricka-hry/react/yi/"),"/lauricka-hry/old/yi");
  assert.equal(plannedRedirect("/lauricka-hry/obojake.html"),"/lauricka-hry/old/obojake");
  assert.equal(plannedRedirect("/lauricka-hry/old"),"/lauricka-hry/old/");
});
test("the archive, audio studio and external/unrecognized paths are not swept into the new app",()=>{
  for(const path of ["/lauricka-hry/", "/lauricka-hry/old/", "/lauricka-hry/old/yi",
    "/lauricka-hry/sound-recorder", "/lauricka-hry/sound-recorder/",
    "/lauricka-hry/react/assets/index.js", "/lauricka-hry/react/%2fother", "/not-this-project/react/"])
    assert.equal(plannedRedirect(path),null);
});
