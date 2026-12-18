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
add_child="--add-child" in sys.argv
new_child_id="n12345678901234567890123456789012"
created_profile=None
request_ids=[]
created_pin_login=None
password_test="--password" in sys.argv
new_password="a newly reset fixture password"
change_password="a different fixture password"
password_proof="d9"*32
current_password="a test-only password"

enrollment="--enrollment" in sys.argv
second_id="z12345678901234567890123456789012"
ticket="a3"*32
other_ticket="b4"*32
consumed=False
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
    global consumed,current_password,created_profile,created_pin_login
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
        assert args=={"email":auth["email"],"password":current_password}
        assert not token
        result={"status":"complete","tokens":tokens}
    elif enrollment and call=="auth:enrollCupiLupiParent":
        args=request["args"][0]
        assert set(args)=={"ticket","password"} and args["password"]=="a test-only password" and not token
        assert args["ticket"] in (ticket,other_ticket) and "?" not in r.request.url and "#" not in r.request.url
        if args["ticket"]!=ticket or consumed:
            result={"status":"error","userError":{"error":"INVALID_ENROLLMENT"}}
        else:
            consumed=True
            result={"status":"complete","tokens":tokens}
    elif call=="auth:cupilupiSession" and token=="Bearer "+access:
        result=auth
    elif call=="cupilupiFamily:guardianChildren" and token=="Bearer "+access:
        result=[{"id":child_id,"profile":json.dumps(profile),"settings":'{"avatarId":"bunny"}',"sourceKind":"linked-tablet","pinUsername":None}]
        if created_profile is not None:
            result.append({"id":new_child_id,"profile":json.dumps(created_profile),
                           "settings":None,"sourceKind":"account-child","pinUsername":created_pin_login})
        if enrollment:
            result.append({"id":second_id,"profile":json.dumps({"displayName":"Druhé skúšobné dieťa","grade":"preschool"}),
                           "settings":'{"avatarId":"unicorn"}',"pinUsername":None})
    elif call=="cupilupiFamily:childProgress" and token=="Bearer "+access:
        asked=request["args"][0]["childId"]
        assert asked==child_id or (enrollment and asked==second_id) or (add_child and asked==new_child_id)
        result={"revision":7 if asked==child_id else 0 if asked==new_child_id else 3,
                "progress":'{"letters":{"upper":{},"lower":{}}}' if asked==new_child_id else '{"numbers":{"5":3},"letters":{"upper":{},"lower":{}}}'}
    elif add_child and call=="cupilupiChildren:addChild" and token=="Bearer "+access:
        args=request["args"][0]
        request_ids.append(args.pop("requestId"))
        password=args.pop("guardianPassword")
        assert args=={"displayName":"Nový skúšobný profil","grade":"2","gender":"girl","dateOfBirth":"2016-09-27"}
        if password!=current_password:
            result={"status":"password"}
        elif created_profile is None:
            created_profile=args
            return r.abort()  # The backend wrote but the browser missed the response.
        else:
            assert len(set(request_ids))==1
            result={"status":"unchanged","childId":new_child_id}
    elif add_child and call=="auth:setCupiLupiChildPin" and token=="Bearer "+access:
        args=request["args"][0]
        assert args=={"childId":new_child_id,"login":"novy.profil","pin":"5834","guardianPassword":current_password}
        created_pin_login=args["login"]
        result={"status":"saved"}
    elif edit and call=="auth:updateCupiLupiChildProfile" and token=="Bearer "+access:
        args=request["args"][0]
        assert args.pop("childId")==child_id
        password=args.pop("guardianPassword")
        if password!="a test-only password":
            result={"status":"password"}
        else:
            assert args=={"displayName":"Nová prezývka","grade":"2","dateOfBirth":"2016-10-27","gender":"girl"}
            profile.update(args)
            result={"status":"saved","child":{"id":child_id,"profile":json.dumps(profile),"settings":'{"avatarId":"bunny"}',"sourceKind":"linked-tablet","pinUsername":None}}
    elif password_test and call=="cupilupiPasswords:changeParentPassword" and token=="Bearer "+access:
        args=request["args"][0]
        if args["currentPassword"]!=current_password:
            result={"status":"password"}
        else:
            assert args["newPassword"]==change_password
            current_password=change_password
            result={"status":"changed"}
    elif password_test and call=="cupilupiPasswords:requestParentReset" and not token:
        assert request["args"][0]=={"email":auth["email"]}
        result={"status":"accepted"}
    elif password_test and call=="cupilupiPasswords:resetParentPassword" and not token:
        assert request["args"][0]=={"proof":password_proof,"newPassword":new_password}
        assert password_proof not in r.request.url
        current_password=new_password
        result={"status":"changed"}
    elif call=="auth:signOut":
        result=None
    else:
        blocked.append(call)
        return r.fulfill(status=403,body="")
    return r.fulfill(json={"status":"success","value":result,"logLines":[]},headers={"access-control-allow-origin":"*"})

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=browser_path,args=["--no-sandbox"])
    for width in (360,810,1280):
        current_password="a test-only password"
        created_profile=None
        created_pin_login=None
        request_ids.clear()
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
        if enrollment:
            consumed=False
            def open_transfer():
                page.get_by_role("button",name="Mám kód na prenos",exact=True).click()
                page.get_by_role("heading",name="Prenos rodičovského účtu",exact=True).wait_for()
            def transfer(code,successful=False):
                opening=page.url
                page.locator("#family-transfer-ticket").fill(code)
                page.locator("#family-transfer-password").fill("a test-only password")
                page.locator("#family-transfer-confirm").fill("a test-only password")
                page.get_by_role("button",name="Pripojiť rodinu",exact=True).click()
                if successful:
                    page.get_by_text("Druhé skúšobné dieťa",exact=True).wait_for()
                    page.get_by_text("Skúšobné dieťa",exact=True).wait_for()
                else:
                    page.get_by_role("alert").get_by_text("Kód neplatí",exact=False).wait_for()
                    assert page.url==opening and page.locator("#family-transfer-ticket").input_value()==""
                    assert page.locator("#family-transfer-password").input_value()==""
                assert code not in page.url and "a test-only password" not in page.url
                assert page.evaluate("localStorage.length")==1 and page.evaluate("sessionStorage.length")==0
                assert page.evaluate("localStorage.getItem('laurickaPlayerV1')")==seed
            open_transfer()
            seen=len(calls)
            transfer(other_ticket)
            assert calls[seen:]==["auth:enrollCupiLupiParent"]
            assert page.get_by_text("Skúšobné dieťa",exact=True).count()==0
            transfer(ticket,successful=True)
            assert consumed
            assert calls.count("cupilupiFamily:childProgress")>=1 or page.locator(".cupi-child-avatar img").count()==2
            page.reload()
            open_transfer()
            seen=len(calls)
            transfer(ticket)
            assert calls[seen:]==["auth:enrollCupiLupiParent"]
            page.get_by_role("button",name="Späť na prihlásenie",exact=True).click()
        page.locator("#family-username").fill(auth["email"])
        page.locator("#family-password").fill("a test-only password")
        page.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        page.get_by_text("Skúšobné dieťa",exact=True).wait_for(timeout=6000)
        avatar=page.locator(".cupi-child-avatar img").first
        avatar.wait_for(timeout=4000)
        assert 30<=avatar.bounding_box()["width"]<=48
        assert page.evaluate("localStorage.getItem('laurickaPlayerV1')")==seed
        assert page.evaluate("localStorage.length")==1
        assert page.evaluate("sessionStorage.length")==0
        page.get_by_role("button",name="Pozrieť pokrok – Skúšobné dieťa").click()
        page.get_by_text("1 z 11",exact=True).first.wait_for(timeout=6000)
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
        if add_child:
            page.get_by_role("button",name="Späť na Moje deti").click()
            opener=page.get_by_role("button",name="Pridať dieťa",exact=True)
            opener.click()
            form=page.get_by_role("form",name="Pridať dieťa")
            assert form.locator(":focus").inner_text()=="Pridať dieťa"
            assert form.locator("input[type=password]").count()==1
            assert form.locator('input[name=password]').count()==0
            assert form.locator('[name=parentPassword]').get_attribute("autocomplete")=="section-parent current-password"
            assert form.bounding_box()["width"]<=width
            form.get_by_role("button",name="Zrušiť").click()
            opener.wait_for()
            opener.click()
            form.locator('[name="displayName"]').fill("Nový skúšobný profil")
            form.locator('[name="grade"]').select_option("2")
            form.locator('[name="gender"]').select_option("girl")
            def set_part(part, value, label):
                widget=form.locator(f'[data-part="{part}"]')
                if widget.locator("select").count():
                    widget.locator("select").select_option(value)
                else:
                    widget.get_by_role("combobox").evaluate("(el) => el.scrollIntoView({block: 'center'})")
                    widget.get_by_role("combobox").click()
                    widget.get_by_role("option",name=label,exact=True).click()
            password_box=form.locator('[name="parentPassword"]')
            button=form.get_by_role("button",name="Vytvoriť profil")
            set_part("year","2016","2016")
            password_box.fill("incorrect test password")
            button.click()
            form.get_by_role("alert").get_by_text("Vyber platný deň",exact=False).wait_for()
            assert request_ids==[]
            set_part("month","9","september")
            set_part("day","27","27")
            button.click()
            form.get_by_text("Heslo rodiča nie je správne.",exact=True).wait_for()
            assert password_box.input_value()=="" and created_profile is None
            password_box.fill(current_password)
            button.click()
            form.get_by_text("Vytvorenie sa nepodarilo potvrdiť.",exact=False).wait_for()
            assert password_box.input_value()==""
            password_box.fill(current_password)
            button.click()
            page.get_by_text("Nový skúšobný profil",exact=True).wait_for()
            page.get_by_text("Skúšobné dieťa",exact=True).wait_for()
            assert len(request_ids)==3 and len(set(request_ids))==1
            assert page.get_by_text("Nový skúšobný profil",exact=True).count()==1
            page.get_by_text("Správa prístupov",exact=True).click()
            card=page.locator(".cupi-parent-access-card").filter(has=page.get_by_role("heading",name="Nový skúšobný profil",exact=True))
            card.get_by_role("button",name="Nastaviť PIN",exact=True).click()
            pin_form=card.locator("form")
            assert pin_form.locator('[name="username"]').input_value()==""
            pin_form.locator('[name="username"]').fill("novy.profil")
            pin_form.locator('[name="pin"]').fill("5834")
            pin_form.locator('[name="confirmPin"]').fill("5834")
            pin_form.locator('[name="parentPassword"]').fill(current_password)
            pin_form.get_by_role("button",name="Uložiť PIN",exact=True).click()
            card.get_by_text("novy.profil",exact=True).wait_for()
            assert created_profile["dateOfBirth"]=="2016-09-27"
            assert page.evaluate("localStorage.length")==1 and page.evaluate("sessionStorage.length")==0
            assert page.evaluate("localStorage.getItem('laurickaPlayerV1')")==seed
            assert not blocked,blocked
        if password_test:
            page.get_by_role("button",name="Späť na Moje deti").click()
            page.get_by_text("Správa prístupov",exact=True).click()
            page.get_by_role("button",name="Zmeniť heslo",exact=True).click()
            current=page.locator("#parent-password-change-current")
            fresh=page.locator("#parent-password-change-new")
            confirm=page.locator("#parent-password-change-confirm")
            assert current.get_attribute("autocomplete")=="current-password"
            assert fresh.get_attribute("autocomplete")=="new-password" and fresh.get_attribute("type")=="password"
            current.fill("a wrong fixture password")
            fresh.fill(change_password)
            confirm.fill(change_password)
            page.get_by_role("button",name="Uložiť nové heslo",exact=True).click()
            page.get_by_role("alert").get_by_text("Súčasné heslo nie je správne.",exact=True).wait_for()
            current.fill("a test-only password")
            fresh.fill(change_password)
            confirm.fill(change_password)
            page.get_by_role("button",name="Uložiť nové heslo",exact=True).click()
            page.get_by_role("heading",name="Heslo je zmenené",exact=True).wait_for()
            assert current_password==change_password
            page.get_by_role("button",name="Prihlásiť sa",exact=True).click()
            page.locator("#family-username").wait_for()
            page.get_by_role("button",name="Zabudol som heslo",exact=True).click()
            page.locator("form input[name=email]").fill(auth["email"])
            page.get_by_role("button",name="Poslať odkaz na obnovu",exact=True).click()
            page.get_by_role("heading",name="Skontroluj e-mail",exact=True).wait_for()
            page.goto("https://"+app_host+project+"#reset="+password_proof)
            page.get_by_role("heading",name="Nastaviť nové heslo",exact=True).wait_for()
            assert password_proof not in page.url
            page.locator("#parent-password-reset-new").fill(new_password)
            page.locator("#parent-password-reset-confirm").fill(new_password)
            page.get_by_role("button",name="Uložiť nové heslo",exact=True).click()
            page.get_by_role("heading",name="Heslo je zmenené",exact=True).wait_for()
            assert current_password==new_password
            assert not page.evaluate("document.body.innerText.includes("+json.dumps(password_proof)+")")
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
              (" and archive score/browser route" if archive else " with protected editing" if edit else " with one-use enrollment and both profiles" if enrollment else " with password change and simulated recovery mail" if password_test else ""))
        page.close()
    browser.close()
