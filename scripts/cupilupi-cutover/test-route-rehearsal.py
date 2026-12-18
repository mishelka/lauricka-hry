"""Offline Playwright regression of the assembled static Pages cutover."""
import json
import sys
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

root=Path(sys.argv[1]).resolve()
browser_path=sys.argv[2]
base="/lauricka-hry"
host="https://cupilupi-fixture.invalid"
recorder="https://cupilupi-nahravky.cabledflea.chatgpt.site/lauricka-hry/sound-recorder"
marker=json.loads((root/".non-publishable.json").read_text())
assert marker=={"kind":"synthetic-pages-route-rehearsal","publishable":False,"host":"cupilupi-fixture.invalid"}
seed=json.dumps({"playerName":"LEGACY-ROUTE-TEST","games":{"yi":{"bestStars":4}}})
docs=[]
unexpected=[]

def route(r):
    url=urlsplit(r.request.url)
    if r.request.is_navigation_request():
        docs.append(r.request.url)
    if r.request.url==recorder:
        # Intercept the public pointer here; do not open the private recorder.
        assert "referer" not in r.request.headers
        return r.fulfill(body="CupiLupi recorder destination reached",content_type="text/plain")
    if url.netloc!="cupilupi-fixture.invalid" or not (url.path==base or url.path.startswith(base+"/")):
        unexpected.append(r.request.url)
        return r.abort()
    rel=url.path[len(base):].lstrip("/")
    candidate=(root/rel).resolve()
    if root not in candidate.parents and candidate!=root:
        return r.fulfill(status=404)
    # Emulate project-directory normalization, index resolution and a custom
    # 404 served at the original request URL, without a local HTTP server.
    if candidate.is_dir():
        if not url.path.endswith("/"):
            # An intercepted 3xx does not reliably reenter Playwright's route
            # handler for the next URL. Simulate only its normalization here.
            return r.fulfill(content_type="text/html",body="<script>location.replace(location.pathname+'/'+location.search+location.hash)</script>")
        candidate=candidate/"index.html"
    if not candidate.is_file():
        return r.fulfill(status=404,path=root/"404.html",content_type="text/html")
    return r.fulfill(path=candidate,content_type=guess_type(candidate)[0] or "application/octet-stream")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=browser_path,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":810,"height":720})
    page.set_default_timeout(6500)
    page.route("**/*",route)
    page.add_init_script(f'''if (location.origin==="{host}"){{
      const get=Storage.prototype.getItem;
      if(get.call(localStorage,"laurickaPlayerV1")===null)
        localStorage.setItem("laurickaPlayerV1",{json.dumps(seed)});
      window.legacyReads=0;window.rawLegacy=()=>get.call(localStorage,"laurickaPlayerV1");
      Storage.prototype.getItem=function(key){{if(key==="laurickaPlayerV1")window.legacyReads++;return get.call(this,key);}};
    }}''')
    def go(path):
        docs.clear()
        page.goto(host+base+path,wait_until="commit",timeout=8000)
    for incoming in ("/react","/react/"):
        go(incoming)
        page.wait_for_url(host+base+"/react/")
        assert page.locator(".btn-menu-yi").inner_text().strip().endswith("4")
        assert page.get_by_role("link",name="Prejsť do nového CupiLupi").get_attribute("href")==base+"/"
        assert docs[-1]==host+base+"/react/"
    before_switch=page.evaluate("rawLegacy()")
    assert json.loads(before_switch)["games"]["yi"]["bestStars"]==4
    page.get_by_role("link",name="Prejsť do nového CupiLupi").click()
    page.wait_for_url(host+base+"/")
    page.get_by_role("heading",name="Prihlásenie do CupiLupi",exact=True).wait_for()
    assert page.evaluate("rawLegacy()")==before_switch, "New game changed the stored legacy record"
    assert page.evaluate("legacyReads")==0, "New game read the stored legacy record"
    assert page.evaluate("sessionStorage.length")==0
    assert "LEGACY-ROUTE-TEST" not in page.locator("body").inner_text()
    assert docs[-1]==host+base+"/"
    for incoming,expected in (("/react/yi/","/react/yi"),("/yi.html","/react/yi"),("/old/yi","/old/yi")):
        go(incoming+"?token=only-in-old-url#skip-this")
        page.wait_for_url(host+base+expected)
        page.get_by_text("Mäkká alebo Tvrdá spoluhláska?",exact=True).wait_for()
        assert json.loads(page.evaluate("rawLegacy()"))["games"]["yi"]["bestStars"]==4
    go("/old")
    page.wait_for_url(host+base+"/old/")
    assert page.locator(".btn-menu-yi").inner_text().strip().endswith("4")
    for incoming in ("/react/assets/missing.js","/react/%2fother","/react/not-a-game","/old/not-a-game"):
        go(incoming)
        page.get_by_role("heading",name="Stránka sa nenašla",exact=True).wait_for()
        assert len(docs)==1 and urlsplit(page.url).path.endswith(incoming)
    go("/sound-recorder/")
    page.wait_for_url(recorder)
    assert page.get_by_text("CupiLupi recorder destination reached").is_visible()
    assert not unexpected,unexpected
    print("Old /react remains playable, explicit new-game link reaches login, and old bookmarks and recorder pointer are preserved.")
    browser.close()
