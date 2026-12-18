"""Browser smoke on the actual candidate directory; no live network or local server."""
import json
import sys
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()
browser_path = sys.argv[2] if len(sys.argv)>2 else None
base = "/lauricka-hry"
host = "https://mishelka.github.io"
recorder = "https://cupilupi-nahravky.cabledflea.chatgpt.site/lauricka-hry/sound-recorder"
convex_hosts = {"nautical-buzzard-42.convex.cloud", "glad-viper-9.eu-west-1.convex.cloud"}
entry=(root/"index.html").read_text(encoding="utf-8")
assert '<meta name="cupilupi-release" content="cupilupi-pages-release-v1">' in entry
assert not (root/".non-publishable.json").exists()
assert not Path(str(root)+".non-publishable.json").exists()
seed=json.dumps({"playerName":"OFFLINE-ROUTE-REGRESSION","games":{"yi":{"bestStars":4}}})
dummy="a4"*32
unexpected=[]
documents=[]

def route(r):
    url=urlsplit(r.request.url)
    # The dummy activation proof must never be in a request address or referrer.
    assert dummy not in r.request.url and dummy not in (r.request.headers.get("referer") or "")
    if r.request.is_navigation_request():
        documents.append(url.path)
    if r.request.url==recorder:
        assert "referer" not in r.request.headers
        return r.fulfill(body="Private recorder routing confirmed (not opened)",content_type="text/plain")
    if url.netloc in convex_hosts:
        headers={"access-control-allow-origin":"*","access-control-allow-methods":"POST, OPTIONS",
                 "access-control-allow-headers":"authorization, content-type, convex-client"}
        if r.request.method=="OPTIONS":
            return r.fulfill(status=204,headers=headers)
        if url.path=="/api/query":
            requested=r.request.post_data_json
            call=requested.get("path","")
            if call in {"auth:cupilupiSession","auth:myPinProfile","auth:isAuthenticated"}:
                return r.fulfill(headers=headers,json={"status":"success","value":False if call.endswith("isAuthenticated") else None,"logLines":[]})
        unexpected.append(url.netloc+url.path)
        return r.abort()
    if url.netloc!="mishelka.github.io" or not (url.path==base or url.path.startswith(base+"/")):
        unexpected.append(url.netloc+url.path)
        return r.abort()
    target=(root/url.path[len(base):].lstrip("/")).resolve()
    if root not in target.parents and target!=root:
        return r.fulfill(status=404)
    if target.is_dir():
        if not url.path.endswith("/"):
            return r.fulfill(content_type="text/html",body="<script>location.replace(location.pathname+'/'+location.search+location.hash)</script>")
        target=target/"index.html"
    if not target.is_file():
        return r.fulfill(status=404,path=root/"404.html",content_type="text/html")
    return r.fulfill(path=target,content_type=guess_type(target)[0] or "application/octet-stream")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=browser_path,args=["--no-sandbox"])
    for width in (360,810,1280):
        page=browser.new_page(viewport={"width":width,"height":740})
        page.set_default_timeout(10000)
        page.route("**/*",route)
        page.add_init_script(f'''if(location.origin==="{host}"){{
          const read=Storage.prototype.getItem;
          if(read.call(localStorage,"laurickaPlayerV1")===null)
            localStorage.setItem("laurickaPlayerV1",{json.dumps(seed)});
          window.legacyReadCount=0;window.evalLegacy=()=>read.call(localStorage,"laurickaPlayerV1");
          Storage.prototype.getItem=function(key){{if(key==="laurickaPlayerV1")window.legacyReadCount++;return read.call(this,key);}};
        }}''')
        page.goto(host+base+"/react/",wait_until="domcontentloaded")
        assert page.locator(".btn-menu-yi").inner_text().strip().endswith("4")
        assert page.url==host+base+"/react/"
        link=page.get_by_role("link",name="Prejsť do nového CupiLupi",exact=True)
        assert link.get_attribute("href")==base+"/"
        before=page.evaluate("evalLegacy()")
        link.click()
        page.wait_for_url(host+base+"/")
        page.get_by_role("button",name="Prihlásiť sa",exact=True).wait_for()
        assert page.evaluate("legacyReadCount")==0 and page.evaluate("evalLegacy()")==before
        assert "OFFLINE-ROUTE-REGRESSION" not in page.locator("body").inner_text()
        # Fresh browser context, so there is no completed/current registration.
        fresh=browser.new_page(viewport={"width":width,"height":740})
        fresh.route("**/*",route)
        fresh.goto(host+base+"/#aktivacia="+dummy,wait_until="domcontentloaded")
        fresh.get_by_role("heading",name="Potvrdiť e-mail",exact=True).wait_for()
        assert dummy not in fresh.url and "?aktivacia" not in fresh.url
        assert fresh.evaluate("sessionStorage.length")==0
        assert urlsplit(fresh.url).path==base+"/"
        fresh.close()
        for source,dest in (("/react/yi","/react/yi"),("/yi.html","/react/yi"),("/old/yi","/old/yi")):
            page.goto(host+base+source,wait_until="commit")
            page.wait_for_url(host+base+dest)
            page.get_by_text("Mäkká alebo Tvrdá spoluhláska?",exact=True).wait_for()
            assert json.loads(page.evaluate("evalLegacy()"))["games"]["yi"]["bestStars"]==4
        page.goto(host+base+"/react/assets/absent.js",wait_until="domcontentloaded")
        page.get_by_role("heading",name="Stránka sa nenašla",exact=True).wait_for()
        page.goto(host+base+"/sound-recorder/",wait_until="commit")
        page.wait_for_url(recorder)
        assert page.get_by_text("Private recorder routing confirmed (not opened)").is_visible()
        assert not unexpected,unexpected
        print(f"{width} px: exact artifact served, old bookmarks/score and fresh activation route passed.")
        page.close()
    browser.close()
