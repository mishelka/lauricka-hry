"""Check the staged CupiLupi signup UI via synthetic intercepted requests; no mail or server."""
import base64
import json
import sys
import time
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve()
host = "cupilupi-fixture.invalid"
backend = "synthetic-fixture.convex.cloud"
project = "/lauricka-hry/"
base = "https://" + host + project
password = "Parent signup fixture 4823"
wrong = "Wrong signup fixture 8399"
seed = '{"playerName":"LEGACY-FIXTURE","games":{"yi":{"bestStars":4}}}'
mutations = []
pending = {}
consumed = set()
blocked = []
page_errors = []
account = None
current_fields = None

def encode(obj):
    return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")

def route(r):
    global account, current_fields
    url = urlparse(r.request.url)
    if url.hostname == host:
        if not url.path.startswith(project):
            blocked.append(url.path)
            return r.fulfill(status=404, body="")
        file = (root / (url.path[len(project):] or "index.html")).resolve()
        if root not in file.parents or not file.is_file():
            blocked.append(url.path)
            return r.fulfill(status=404, body="")
        return r.fulfill(path=file, content_type=guess_type(file)[0] or "application/octet-stream")
    if url.hostname != backend:
        blocked.append(url.hostname)
        return r.abort()
    assert not url.fragment and not url.query and not r.request.headers.get("referer")
    if r.request.method == "OPTIONS":
        return r.fulfill(status=204, headers={"access-control-allow-origin":"*",
            "access-control-allow-methods":"POST,OPTIONS",
            "access-control-allow-headers":"authorization,content-type,convex-client"})
    body = r.request.post_data_json
    call = body["path"]
    args = body["args"][0]
    bearer = r.request.headers.get("authorization")
    if call == "auth:beginCupiLupiParentSignup":
        assert not bearer and set(args) == {"email","password","browserSecret"}
        assert args["email"] == account["email"] and args["password"] == password
        assert len(args["browserSecret"]) == 64 and int(args["browserSecret"],16) > 0
        pending[current_fields["proof"]] = args["browserSecret"]
        mutations.append(("start", args["email"]))
        value = {"status":"accepted"}
    elif call == "auth:activateCupiLupiParentSignup":
        assert not bearer
        expected = pending.get(args["proof"])
        success = (args["proof"] not in consumed and expected and
                   (args.get("browserSecret") == expected or args.get("password") == password))
        mutations.append(("activate", bool(success), "browserSecret" in args))
        if success:
            consumed.add(args["proof"])
        value = {"status":"activated" if success else "invalid"}
    elif call == "auth:signInCupiLupiParent":
        assert not bearer and args == {"email":account["email"],"password":password}
        value = {"status":"complete","tokens":current_fields["tokens"]} if current_fields["proof"] in consumed else {"status":"error"}
    elif call == "auth:cupilupiSession" and bearer == "Bearer " + current_fields["tokens"]["accessToken"]:
        value = account
    elif call == "cupilupiFamily:guardianChildren" and bearer == "Bearer " + current_fields["tokens"]["accessToken"]:
        value = []
    else:
        blocked.append(call)
        return r.fulfill(status=403, body="")
    return r.fulfill(json={"status":"success","value":value,"logLines":[]},headers={"access-control-allow-origin":"*"})

def configure(page):
    page.set_default_timeout(6000)
    page.route("**/*",route)
    page.on("pageerror",lambda e:page_errors.append(str(e)))
    page.add_init_script(f'if(location.hostname==="{host}"&&!localStorage.getItem("legacy")) localStorage.setItem("legacy",{json.dumps(seed)});')

def check_no_storage(page):
    assert page.evaluate("localStorage.length")==1
    assert page.evaluate("localStorage.getItem('legacy')")==seed
    assert page.evaluate("sessionStorage.length")==0
    assert password not in page.url and current_fields["proof"] not in page.url
    assert "LEGACY-FIXTURE" not in page.locator("body").inner_text()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[2],args=["--no-sandbox"])
    for width in (360,810,1280):
        for other_tab in (False,True):
            mutations.clear()
            parent = "synthetic-"+str(width)+("-fresh" if other_tab else "-same")
            token = encode({"alg":"none"})+"."+encode({"sub":parent,"exp":int(time.time())+360})+".fixture"
            account = {"role":"parent","id":parent,"email":f"cupilupi-signup-{parent}@example.invalid"}
            current_fields = {"proof":format(width*2+other_tab,"064x"),"tokens":{"accessToken":token,
                "refreshToken":"synthetic-fixture-refresh","refreshTokenExpiresAt":int(time.time()*1000)+360000,"userId":parent}}
            p = browser.new_page(viewport={"width":width,"height":740})
            configure(p)
            p.goto(base)
            try: p.get_by_role("button",name="Vytvoriť rodičovský účet",exact=True).click()
            except Exception:
                print(p.locator("body").inner_text(),blocked,page_errors);raise
            form=p.locator("form")
            assert form.bounding_box()["width"]<=width
            form.locator("[name=email]").fill(account["email"])
            form.locator("[name=password]").fill(password)
            form.locator("[name=confirm]").fill(wrong)
            form.get_by_role("button",name="Vytvoriť účet",exact=True).click()
            p.get_by_role("alert").get_by_text("Heslá sa nezhodujú.",exact=True).wait_for()
            assert mutations==[]
            form.locator("[name=confirm]").fill(password)
            form.get_by_role("button",name="Vytvoriť účet",exact=True).click()
            p.get_by_role("heading",name="Skontroluj e-mail",exact=True).wait_for()
            check_no_storage(p)
            assert mutations==[("start", account["email"])]
            if other_tab:
                p.close()
                p = browser.new_page(viewport={"width":width,"height":740})
                configure(p)
                p.goto(base+"#aktivacia="+current_fields["proof"])
                p.get_by_role("heading",name="Potvrdiť e-mail",exact=True).wait_for()
                assert len(mutations)==1
                check_no_storage(p)
                p.locator("[name=password]").fill(wrong)
                p.get_by_role("button",name="Potvrdiť adresu").click()
                p.get_by_role("alert").wait_for()
                assert p.locator("[name=password]").input_value()==""
                p.locator("[name=password]").fill(password)
                p.get_by_role("button",name="Potvrdiť adresu").click()
            else:
                p.evaluate("(proof)=>location.hash='aktivacia='+proof",current_fields["proof"])
            p.get_by_role("heading",name="E-mail je potvrdený",exact=True).wait_for()
            assert mutations[-1]==("activate", True, not other_tab)
            check_no_storage(p)
            p.get_by_role("button",name="Prihlásiť sa",exact=True).click()
            p.locator("#family-username").fill(account["email"])
            p.locator("#family-password").fill(password)
            p.get_by_role("button",name="Prihlásiť sa",exact=True).click()
            p.get_by_text("K tomuto účtu zatiaľ nie je pripojený žiadny detský profil.",exact=True).wait_for()
            check_no_storage(p)
            assert not blocked and not page_errors,(blocked,page_errors)
            p.close()
        print(f"{width} px: same-tab activation and fresh-tab password fallback, with legacy storage preserved")
    browser.close()
