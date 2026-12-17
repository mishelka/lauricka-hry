"""Offline browser regression for the pre-release parent shell; no local server."""
import base64
import json
import sys
import time
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

root=Path(sys.argv[1]).resolve()
browser_path=sys.argv[2]
archive_args=[arg for arg in sys.argv[3:] if not arg.startswith("--")]
archive=Path(archive_args[0]).resolve() if archive_args else None
edit="--edit" in sys.argv
app_host="cupilupi-fixture.invalid"
project="/lauricka-hry/"
backend="synthetic-fixture.convex.cloud"
parent="parent-fixture"
child_id="d12345678901234567890123456789012"
seed=json.dumps({"playerName":"LEGACY-ONLY-FIXTURE","games":{"yi":{"bestStars":4}}})
calls=[]
blocked=[]
profile={"displayName":"Skúšobné dieťa","grade":"preschool","dateOfBirth":"2016-09-27","gender":"unspecified"}
def encode(obj):
    return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")
access=encode({"alg":"none"})+"."+encode({"sub":parent,"exp":int(time.time())+360})+".fixture"
tokens={"accessToken":access,"refreshToken":"synthetic-refresh-fixture","refreshTokenExpiresAt":int(time.time()*1000)+360000,"userId":parent}
auth={"role":"parent","id":parent,"email":"fixture-parent@example.invalid"}

def route(r):
    url=urlparse(r.request.url)
    path=url.path
    if url.hostname==app_host:
        if not path.startswith(project):
            blocked.append(path)
            return r.fulfill(status=404,body="")
        rel=path[len(project):] or "index.html"
        serving=root
        if archive and (rel=="old" or rel.startswith("old/")):
            serving=archive
            rel=rel[len("old/"):] if rel.startswith("old/") else ""
            if not rel or "." not in Path(rel).name: rel="index.html"
        file=(serving/rel).resolve()
        if serving not in file.parents or not file.is_file():
            blocked.append(path)
            return r.fulfill(status=404,body="")
        return r.fulfill(path=file,content_type=guess_type(file)[0] or "application/octet-stream")
    if url.hostname!=backend:
        blocked.append(url.netloc+path)
        return r.abort()
    if r.request.method=="OPTIONS":
        return r.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-methods":"POST,OPTIONS",
                                         "access-control-allow-headers":"authorization,content-type,convex-client"})
    request=r.request.post_data_json
    call=request["path"]
    calls.append(call)
    token=r.request.headers.get("authorization")
    if call=="auth:signInCupiLupiParent":
        args=request["args"][0]
        assert args=={"email":auth["email"],"password":"a test-only password"}
        assert not token
        result={"status":"complete","tokens":tokens}
    elif call=="auth:cupilupiSession" and token=="Bearer "+access:
        result=auth
    elif call=="cupilupiFamily:guardianChildren" and token=="Bearer "+access:
        result=[{"id":child_id,"profile":json.dumps(profile),"settings":'{"avatarId":"bunny"}',"pinUsername":None}]
    elif call=="cupilupiFamily:childProgress" and token=="Bearer "+access:
        assert request["args"][0]=={"childId":child_id}
        result={"revision":7,"progress":'{"numbers":{"5":3},"letters":{"upper":{},"lower":{}}}'}
    elif edit and call=="auth:updateCupiLupiChildProfile" and token=="Bearer "+access:
        args=request["args"][0]
        assert args.pop("childId")==child_id
        password=args.pop("guardianPassword")
        if password!="a test-only password":
            result={"status":"password"}
        else:
            assert args=={"displayName":"Nová prezývka","grade":"2","dateOfBirth":"2016-10-27","gender":"girl"}
            profile.update(args)
            result={"status":"saved","child":{"id":child_id,"profile":json.dumps(profile),"settings":'{"avatarId":"bunny"}',"pinUsername":None}}
    elif call=="auth:signOut":
        result=None
    else:
        blocked.append(call)
        return r.fulfill(status=403,body="")
    return r.fulfill(json={"status":"success","value":result,"logLines":[]},headers={"access-control-allow-origin":"*"})

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=browser_path,args=["--no-sandbox"])
    for width in (360,810,1280):
        profile.update({"displayName":"Skúšobné dieťa","grade":"preschool","dateOfBirth":"2016-09-27","gender":"unspecified"})
        page=browser.new_page(viewport={"width":width,"height":720})
        page.set_default_timeout(6000)
        page.route("**/*",route)
        page.on("pageerror",lambda error: print("ERROR:",str(error)))
        page.on("console",lambda msg: print("CONSOLE:",msg.text) if msg.type=="error" else None)
        page.add_init_script(f'''if(location.hostname==="{app_host}" && !localStorage.getItem("laurickaPlayerV1"))
          localStorage.setItem("laurickaPlayerV1",{json.dumps(seed)});''')
        page.goto("https://"+app_host+project)
        try: page.locator("#family-username").wait_for(timeout=6000)
        except Exception:
            print("BODY:",page.locator("body").inner_text(),"BLOCKED:",blocked);raise
        assert page.evaluate("localStorage.getItem('laurickaPlayerV1')")==seed
        assert "LEGACY-ONLY-FIXTURE" not in page.locator("body").inner_text()
        page.locator("#family-username").fill(auth["email"])
        page.locator("#family-password").fill("a test-only password")
        page.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        page.get_by_text("Skúšobné dieťa",exact=True).wait_for(timeout=6000)
        avatar=page.locator(".cupi-child-avatar img")
        avatar.wait_for(timeout=4000)
        assert 30<=avatar.bounding_box()["width"]<=48
        assert page.evaluate("localStorage.getItem('laurickaPlayerV1')")==seed
        assert page.evaluate("localStorage.length")==1
        assert page.evaluate("sessionStorage.length")==0
        page.get_by_role("button",name="Pozrieť pokrok – Skúšobné dieťa").click()
        page.get_by_text("1 z 11",exact=True).wait_for(timeout=6000)
        assert "cupilupiFamily:childProgress" in calls
        assert not blocked,blocked
        if edit and not archive:
            page.get_by_role("button",name="Späť na Moje deti").click()
            page.get_by_role("button",name="Upraviť profil – Skúšobné dieťa").click()
            form=page.locator("form").filter(has=page.get_by_role("heading",name="Upraviť profil dieťaťa"))
            form.locator('[name="displayName"]').fill("Nová prezývka")
            form.locator('[name="grade"]').select_option("2")
            form.locator('[name="gender"]').select_option("girl")
            month=form.locator('[data-part="month"]')
            if month.locator("select").count():
                month.locator("select").select_option("10")
            else:
                month.get_by_role("combobox").click()
                month.get_by_role("option",name="október",exact=True).click()
            password_box=form.locator('[name="parentPassword"]')
            assert password_box.get_attribute("type")=="password"
            assert password_box.get_attribute("autocomplete")=="section-guardian current-password"
            password_box.fill("incorrect test password")
            form.get_by_role("button",name="Uložiť zmeny").click()
            form.get_by_text("Heslo sa nepodarilo overiť. Skús to znova.",exact=True).wait_for()
            assert password_box.input_value()==""
            assert profile["displayName"]=="Skúšobné dieťa"
            password_box.fill("a test-only password")
            form.get_by_role("button",name="Uložiť zmeny").click()
            page.get_by_text("Nová prezývka",exact=True).wait_for()
            assert profile["dateOfBirth"]=="2016-10-27"
            assert page.evaluate("sessionStorage.length")==0 and page.evaluate("localStorage.length")==1
            assert page.evaluate("localStorage.getItem('laurickaPlayerV1')")==seed
            assert not blocked,blocked
        if archive:
            page.goto("https://"+app_host+project+"old/")
            stored_score=page.locator(".btn-menu-yi")
            stored_score.wait_for(timeout=6000)
            assert stored_score.inner_text().strip().endswith("4"),stored_score.inner_text()
            assert json.loads(page.evaluate("localStorage.getItem('laurickaPlayerV1')"))["games"]["yi"]["bestStars"]==4
            page.goto("https://"+app_host+project+"old/yi")
            page.get_by_text("Mäkká alebo Tvrdá spoluhláska?",exact=True).wait_for(timeout=6000)
            assert not blocked,blocked
        print(width,"px: existing parent shell, scoped backend fixture, untouched legacy storage"+
              (" and archive score/browser route" if archive else " with protected editing" if edit else ""))
        page.close()
    browser.close()
