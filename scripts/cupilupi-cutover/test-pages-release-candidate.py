"""Browser smoke on the actual candidate directory; no live network or local server."""
import base64
import json
import time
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
legacy_host="glad-viper-9.eu-west-1.convex.cloud"
legacy_user="g12345678901234567890123456789012"
legacy_backup="q12345678901234567890123456789012"
legacy_login="offline.fixture"
legacy_pin="4728"
def enc(value):
    return base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip("=")
now=int(time.time())
legacy_tokens={"userId":legacy_user,
               "accessToken":enc({"alg":"none"})+"."+enc({"sub":legacy_user,"iat":now,"exp":now+1800})+".fixture",
               "refreshToken":"legacy-refresh-fixture","refreshTokenExpiresAt":(now+3600)*1000}

def legacy_result(call,args,authenticated=False):
    if call=="auth:isAuthenticated":
        return authenticated
    if call=="auth:signInWithPortablePin":
        assert args=={"username":legacy_login,"password":legacy_pin}
        return {"status":"complete","tokens":legacy_tokens}
    if call=="auth:refreshSession":
        assert args=={"refreshToken":"legacy-refresh-fixture"}
        return legacy_tokens
    if call=="gameBackups:viewer":
        return legacy_user
    if call=="gameBackups:listForAccount":
        assert args=={"accountId":legacy_user}
        return [{"id":legacy_backup,"updatedAt":1700000000000}]
    if call=="gameBackups:readForAccount":
        assert args=={"accountId":legacy_user,"backupId":legacy_backup}
        return {"player":seed}
    if call=="auth:myPinProfile":
        return {"username":legacy_login,"portable":True}
    if call=="gameBackups:save":
        assert args["accountId"]==legacy_user
        return 1700000000000
    raise AssertionError("Unexpected legacy fixture call: "+call)

def legacy_socket(ws):
    if urlsplit(ws.url).hostname!=legacy_host:
        unexpected.append("Unexpected socket "+urlsplit(ws.url).netloc)
        ws.close()
        return
    query_set=identity=tick=0
    user=False
    stamp=lambda n:base64.b64encode(n.to_bytes(8,"little")).decode()
    def transition(next_query,next_id,mods=()):
        nonlocal query_set,identity,tick
        start={"querySet":query_set,"identity":identity,"ts":stamp(tick)}
        query_set,identity,tick=next_query,next_id,tick+1
        ws.send(json.dumps({"type":"Transition","startVersion":start,
                            "endVersion":{"querySet":query_set,"identity":identity,"ts":stamp(tick)},
                            "modifications":mods}))
    def receive(raw):
        nonlocal user
        try:
            event=json.loads(raw)
            kind=event["type"]
            if kind in {"Connect","Event"}: return
            if kind=="Authenticate":
                assert event["tokenType"] in {"User","None"}
                if event["tokenType"]=="User": assert event["value"]==legacy_tokens["accessToken"]
                user=event["tokenType"]=="User"
                transition(query_set,event["baseVersion"]+1)
                return
            if kind=="ModifyQuerySet":
                mods=[]
                for op in event["modifications"]:
                    row={"queryId":op["queryId"]}
                    if op["type"]=="Remove":
                        mods.append({"type":"QueryRemoved",**row})
                    else:
                        value=legacy_result(op["udfPath"],op["args"][0],user)
                        mods.append({"type":"QueryUpdated",**row,"value":value,"logLines":[],"journal":None})
                transition(event["newVersion"],identity,mods)
                return
            if kind=="Mutation":
                value=legacy_result(event["udfPath"],event["args"][0])
                ws.send(json.dumps({"type":"MutationResponse","requestId":event["requestId"],"success":True,
                                    "result":value,"ts":stamp(tick+1),"logLines":[]}))
                transition(query_set,identity)
                return
            raise AssertionError("Unexpected legacy socket message "+kind)
        except (AssertionError, KeyError) as error:
            unexpected.append(str(error))
            ws.close()
    ws.on_message(receive)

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
        if url.netloc==legacy_host and url.path in {"/api/mutation","/api/query"}:
            call=r.request.post_data_json
            try:
                value=legacy_result(call["path"],call["args"][0],r.request.headers.get("authorization")=="Bearer "+legacy_tokens["accessToken"])
                return r.fulfill(headers=headers,json={"status":"success","value":value,"logLines":[]})
            except (AssertionError,KeyError) as error:
                unexpected.append(str(error))
                return r.abort()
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
        page=browser.new_page(viewport={"width":width,"height":740},service_workers="block")
        page.set_default_timeout(10000)
        page.route("**/*",route)
        page.route_web_socket("**/*",legacy_socket)
        page.add_init_script(f'''if(location.origin==="{host}"){{
          const read=Storage.prototype.getItem;
          if(read.call(localStorage,"laurickaPlayerV1")===null)
            localStorage.setItem("laurickaPlayerV1",{json.dumps(seed)});
          window.legacyReadCount=0;window.evalLegacy=()=>read.call(localStorage,"laurickaPlayerV1");
          Storage.prototype.getItem=function(key){{if(key==="laurickaPlayerV1")window.legacyReadCount++;return read.call(this,key);}};
        }}''')
        page.goto(host+base+"/react/",wait_until="domcontentloaded")
        page.get_by_label("Meno hráča",exact=True).fill(legacy_login)
        page.get_by_label("Štvormiestny PIN",exact=True).fill(legacy_pin)
        page.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        try:
            assert page.locator(".btn-menu-yi").inner_text().strip().endswith("4")
        except Exception as error:
            raise AssertionError(f"Legacy fixture did not reach gameplay: {unexpected!r}; {page.locator('body').inner_text()[:250]}") from error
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
        fresh=browser.new_page(viewport={"width":width,"height":740},service_workers="block")
        fresh.route("**/*",route)
        fresh.route_web_socket("**/*",legacy_socket)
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
