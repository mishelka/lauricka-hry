"""Exercise the native source build using only synthetic intercepted requests."""
import base64
import json
import sys
import time
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

files=Path(sys.argv[1]).resolve()
browser_path=sys.argv[2] if len(sys.argv)>2 else None
host="https://cupilupi-fixture.invalid"
backend="synthetic-fixture.convex.cloud"
path_base="/lauricka-hry/"
seed='{"playerName":"OLD-SCORE-FIXTURE","games":{"yi":{"bestStars":4}}}'
id_parent="parent-fixture-native"
id_child="child-fixture-native"
id_profile="g12345678901234567890123456789012"
email="cupilupi-signup-native@example.invalid"
password="Native fixture password only"
pin="4627"
proof="7a"*32
calls=[]
unhandled=[]
errors=[]

def encode(o):
    return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")

def tokens(id):
    return {"accessToken":encode({"alg":"none"})+"."+encode({"sub":id,"exp":int(time.time())+600})+".fixture",
            "refreshToken":"fixture-refresh-"+id,"refreshTokenExpiresAt":int(time.time()*1000)+600000,"userId":id}

parent_token=tokens(id_parent)
child_token=tokens(id_child)
roles={"Bearer "+parent_token["accessToken"]:"parent","Bearer "+child_token["accessToken"]:"child"}
confirmed=True

def route(r):
    global confirmed
    url=urlsplit(r.request.url)
    assert proof not in r.request.url and proof not in (r.request.headers.get("referer") or "")
    if url.netloc=="cupilupi-fixture.invalid":
        assert url.path.startswith(path_base)
        relative=url.path[len(path_base):] or "cupilupi-root.html"
        f=(files/relative).resolve()
        assert files in f.parents and f.is_file()
        return r.fulfill(path=f,content_type=guess_type(f)[0] or "application/octet-stream")
    assert url.netloc==backend
    headers={"access-control-allow-origin":"*","access-control-allow-methods":"POST, OPTIONS",
             "access-control-allow-headers":"authorization, content-type, convex-client"}
    if r.request.method=="OPTIONS":
        return r.fulfill(status=204,headers=headers)
    req=r.request.post_data_json
    call=req["path"]
    args=req["args"][0]
    role=roles.get(r.request.headers.get("authorization"))
    calls.append((call,role))
    if call=="auth:signInCupiLupiParent":
        assert role is None and args=={"email":email,"password":password}
        value={"status":"complete","tokens":parent_token} if confirmed else {"status":"error","userError":{"error":"INVALID_CREDENTIALS"}}
    elif call=="auth:signInCupiLupiChild":
        assert role is None and args["pin"]==pin and args["login"] in {"child.fixture","wrong.role"}
        value={"status":"complete","tokens":child_token if args["login"]=="child.fixture" else parent_token}
    elif call=="auth:cupilupiSession" and role=="parent":
        value={"id":id_parent,"role":"parent","email":email}
    elif call=="auth:cupilupiSession" and role=="child":
        value={"id":id_child,"role":"child","childId":id_profile,"profile":'{"displayName":"Skúšobný hráč"}',"settings":None}
    elif call=="cupilupiFamily:guardianChildren" and role=="parent":
        assert args=={}
        value=[{"id":id_profile,"profile":'{"displayName":"Skúšobný hráč"}',"settings":None,
                "sourceKind":"account-child","pinUsername":"child.fixture"}]
    elif call=="cupilupiFamily:childProgress" and role=="child":
        assert args=={"childId":id_profile}
        value={"revision":6,"progress":'{"letters":{"upper":{},"lower":{}}}'}
    elif call=="auth:signOut":
        assert args["refreshToken"] in {parent_token["refreshToken"],child_token["refreshToken"]}
        value=None
    elif call=="auth:activateCupiLupiParentSignup":
        assert role is None and args=={"proof":proof,"password":password}
        confirmed=True
        value={"status":"activated"}
    else:
        unhandled.append((call,role))
        return r.abort()
    return r.fulfill(headers=headers,json={"status":"success","value":value,"logLines":[]})

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=browser_path,args=["--no-sandbox"])
    for width in (360,810,1280):
        confirmed=False
        p=browser.new_page(viewport={"width":width,"height":740})
        p.set_default_timeout(6500)
        p.route("**/*",route)
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.add_init_script(f'if(location.origin==="{host}"&&!localStorage.getItem("legacy")) localStorage.setItem("legacy",{json.dumps(seed)});')
        p.goto(host+path_base+"#aktivacia="+proof)
        p.get_by_role("heading",name="Potvrdiť e-mail",exact=True).wait_for()
        assert proof not in p.url and p.locator("section").bounding_box()["width"]<=width
        p.locator('[name=secret]').fill(password)
        p.get_by_role("button",name="Potvrdiť adresu").click()
        p.get_by_role("heading",name="E-mail je potvrdený").wait_for()
        p.get_by_role("button",name="Späť na prihlásenie").click()
        p.locator('[name=identifier]').fill(email)
        p.locator('[name=secret]').fill(password)
        p.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        p.get_by_role("heading",name="Rodičovský profil",exact=True).wait_for()
        p.get_by_text("Skúšobný hráč",exact=True).wait_for()
        p.get_by_role("button",name="Odhlásiť sa").click()
        p.get_by_role("heading",name="Prihlásenie do CupiLupi").wait_for()
        p.get_by_role("radio",name="Dieťa",exact=True).check()
        p.locator('[name=identifier]').fill("wrong.role")
        p.locator('[name=secret]').fill(pin)
        p.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        p.get_by_role("alert").get_by_text("Meno alebo PIN nesedí.").wait_for()
        assert p.get_by_role("heading",name="Rodičovský profil").count()==0
        p.locator('[name=identifier]').fill("child.fixture")
        p.locator('[name=secret]').fill(pin)
        p.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        p.get_by_role("heading",name="Hry",exact=True).wait_for()
        p.get_by_text("Pokrok je načítaný.",exact=False).wait_for()
        assert p.evaluate("localStorage.length")==1 and p.evaluate("sessionStorage.length")==0
        assert p.evaluate("localStorage.getItem('legacy')")==seed
        assert not unhandled and not errors,(unhandled,errors)
        p.close()
        print(f"{width} px: repo-native entry, activation, distinct parent and child scopes, unchanged legacy storage.")
    browser.close()
