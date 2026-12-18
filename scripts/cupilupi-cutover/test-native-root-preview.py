"""Exercise the native source build using only synthetic intercepted requests."""
import base64
import json
import os
import re
import sys
import time
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

files=Path(sys.argv[1]).resolve()
browser_path=sys.argv[2] if len(sys.argv)>2 else None
capture=sys.argv[3] if len(sys.argv)>3 else None
release=os.environ.get("CUPILUPI_TEST_PACKAGED_ROOT")=="1"
host="https://mishelka.github.io" if release else "https://cupilupi-fixture.invalid"
backend="nautical-buzzard-42.convex.cloud" if release else "synthetic-fixture.convex.cloud"
entry_file="index.html" if release else "cupilupi-root.html"
if release:
    html=(files/entry_file).read_text(encoding="utf-8")
    assert '<meta name="cupilupi-release" content="cupilupi-pages-release-v1">' in html
    assert "synthetic-fixture.convex.cloud" not in html
path_base="/lauricka-hry/"
seed='{"playerName":"OLD-SCORE-FIXTURE","games":{"yi":{"bestStars":4}}}'
id_parent="parent-fixture-native"
id_child="child-fixture-native"
id_profile="g12345678901234567890123456789012"
id_new_profile="n12345678901234567890123456789012"
id_preschool="preschool-fixture-native"
id_preschool_profile="m12345678901234567890123456789012"
email="cupilupi-signup-native@example.com" if release else "cupilupi-signup-native@example.invalid"
password="Native fixture password only"
pin="4627"
proof="7a"*32
calls=[]
unhandled=[]
errors=[]
requests=[]
managed_profile=None
managed_pin=None

def encode(o):
    return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")

def tokens(id):
    return {"accessToken":encode({"alg":"none"})+"."+encode({"sub":id,"exp":int(time.time())+600})+".fixture",
            "refreshToken":"fixture-refresh-"+id,"refreshTokenExpiresAt":int(time.time()*1000)+600000,"userId":id}

parent_token=tokens(id_parent)
child_token=tokens(id_child)
preschool_token=tokens(id_preschool)
roles={"Bearer "+parent_token["accessToken"]:"parent","Bearer "+child_token["accessToken"]:"child","Bearer "+preschool_token["accessToken"]:"preschool"}
confirmed=True
score={"letters":{"upper":{},"lower":{}},"numbers":{"5":3},"games":{"player":{"yi":{"bestStars":2},"obojake":{"bestStars":1},"ratanie":{"bestStars":4}}}}
current_revision=6


def route(r):
    global confirmed,score,current_revision,preschool_score,preschool_revision,managed_profile,managed_pin
    url=urlsplit(r.request.url)
    assert proof not in r.request.url and proof not in (r.request.headers.get("referer") or "")
    if url.netloc==urlsplit(host).netloc:
        assert url.path.startswith(path_base)
        relative=url.path[len(path_base):] or entry_file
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
        assert role is None and args["pin"]==pin and args["login"] in {"child.fixture","wrong.role","preschool.fixture"}
        value={"status":"complete","tokens":child_token if args["login"]=="child.fixture" else preschool_token if args["login"]=="preschool.fixture" else parent_token}
    elif call=="auth:cupilupiSession" and role=="parent":
        value={"id":id_parent,"role":"parent","email":email}
    elif call=="auth:cupilupiSession" and role=="child":
        value={"id":id_child,"role":"child","childId":id_profile,
               "profile":json.dumps({"displayName":"Skúšobný hráč","grade":child_grade}),"settings":None}
    elif call=="auth:cupilupiSession" and role=="preschool":
        value={"id":id_preschool,"role":"child","childId":id_preschool_profile,
               "profile":'{"displayName":"Skúšobný predškolák","grade":"preschool"}',"settings":None}
    elif call=="cupilupiFamily:guardianChildren" and role=="parent":
        assert args=={}
        value=[{"id":id_profile,"profile":'{"displayName":"Skúšobný hráč","grade":"2"}',"settings":None,
                "sourceKind":"account-child","pinUsername":"child.fixture"}]
        if managed_profile:
            value.append({"id":id_new_profile,"profile":json.dumps(managed_profile),"settings":None,
                          "sourceKind":"account-child","pinUsername":managed_pin})
    elif call=="cupilupiChildren:addChild" and role=="parent":
        request=args.pop("requestId")
        requests.append(request)
        secret=args.pop("guardianPassword")
        assert args=={"displayName":"Nový skúšobný profil","grade":"preschool","dateOfBirth":"2019-09-27","gender":"unspecified"}
        if secret!=password:
            value={"status":"password"}
        elif managed_profile is None:
            managed_profile=args
            return r.abort()  # Successful write whose response did not reach the UI.
        else:
            assert len(set(requests))==1
            value={"status":"unchanged","childId":id_new_profile}
    elif call=="auth:updateCupiLupiChildProfile" and role=="parent":
        assert args.pop("childId")==id_new_profile and args.pop("guardianPassword")==password
        assert args=={"displayName":"Upravený skúšobný profil","grade":"1","dateOfBirth":"2019-10-27","gender":"girl"}
        managed_profile=args
        value={"status":"saved","child":{"id":id_new_profile,"profile":json.dumps(args),"settings":None,
                                            "sourceKind":"account-child","pinUsername":managed_pin}}
    elif call=="auth:setCupiLupiChildPin" and role=="parent":
        assert args=={"childId":id_new_profile,"login":"novy.profil","pin":"5834","guardianPassword":password}
        managed_pin=args["login"]
        value={"status":"saved"}
    elif call=="cupilupiFamily:childProgress" and role=="child":
        assert args=={"childId":id_profile}
        value={"revision":current_revision,"progress":json.dumps(score)}
    elif call=="cupilupiFamily:saveChildProgress" and role=="child":
        assert args["childId"]==id_profile and args["expectedRevision"]==current_revision
        newer=json.loads(args["progress"])
        assert newer["numbers"]=={"5":3}
        assert newer["games"]["player"]["ratanie"]=={"bestStars":4}
        assert newer["games"]["player"]["yi"]["bestStars"]>=score["games"]["player"]["yi"]["bestStars"]
        assert newer["games"]["player"]["obojake"]["bestStars"]>=score["games"]["player"]["obojake"]["bestStars"]
        for key in word_seed:
            previous=score["games"]["player"].get(key)
            saved=newer["games"]["player"].get(key)
            if key==word_target:
                assert saved=={"bestStars":5,"levelStars":[5]+word_seed[key]["levelStars"][1:],"levelPlays":[7,2,1]}
            else:
                assert saved==previous
        score=newer
        current_revision+=1
        value={"status":"saved","revision":current_revision}
    elif call=="cupilupiFamily:childProgress" and role=="preschool":
        assert args=={"childId":id_preschool_profile}
        value={"revision":preschool_revision,"progress":json.dumps(preschool_score)}
    elif call=="cupilupiFamily:saveChildProgress" and role=="preschool":
        assert args["childId"]==id_preschool_profile and args["expectedRevision"]==preschool_revision
        newer=json.loads(args["progress"])
        for key in ("letters","miniFlowers","games"):
            assert newer[key]==preschool_score[key]
        if number_mode:
            assert newer["math"]==preschool_score["math"]
            assert newer["numbers"]=={"0":1,"5":3}
        else:
            assert newer["numbers"]==preschool_score["numbers"]
        preschool_score=newer
        preschool_revision+=1
        value={"status":"saved","revision":preschool_revision}
    elif call=="auth:signOut":
        assert args["refreshToken"] in {parent_token["refreshToken"],child_token["refreshToken"],preschool_token["refreshToken"]}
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
        managed_profile=None
        managed_pin=None
        requests.clear()
        score={"letters":{"upper":{},"lower":{}},"numbers":{"5":3},"games":{"player":{"yi":{"bestStars":2},"obojake":{"bestStars":1},"ratanie":{"bestStars":4}}}}
        current_revision=6
        number_mode=False
        child_grade="2"
        word_target=None
        word_seed={"vybrane"+letter:{"bestStars":4,"levelStars":[2]+[0]*8+[4],"levelPlays":[7,2,1]} for letter in "BMPRSVZ"}
        score["games"]["player"].update(word_seed)
        preschool_revision=12
        preschool_score={"letters":{"upper":{"A":3},"lower":{}},"numbers":{"5":3},"miniFlowers":None,
          "math":{"plus":0,"minus":0,"consecutiveRounds":0,"minusUnlocked":False},
          "games":{"player":{}}}
        p=browser.new_page(viewport={"width":width,"height":740})
        p.set_default_timeout(6500)
        p.route("**/*",route)
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.add_init_script(f'if(location.origin==="{host}"&&!localStorage.getItem("legacy")) localStorage.setItem("legacy",{json.dumps(seed)});')
        p.add_init_script("const fixtureTimeout=window.setTimeout.bind(window);window.setTimeout=(fn,ms,...a)=>fixtureTimeout(fn,ms===2500?35:ms,...a);")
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
        p.get_by_role("button",name="Pridať dieťa",exact=True).click()
        form=p.get_by_role("form",name="Pridať dieťa",exact=True)
        form.locator("[name=displayName]").fill("Nový skúšobný profil")
        form.locator("[name=grade]").select_option("preschool")
        form.locator("[name=day]").select_option("27")
        form.locator("[name=month]").select_option("9")
        form.locator("[name=year]").select_option("2019")
        form.locator("[name=guardianPassword]").fill("Wrong fixture parent password")
        form.get_by_role("button",name="Vytvoriť profil").click()
        form.get_by_role("alert").get_by_text("Rodičovské heslo nesedí.").wait_for()
        assert managed_profile is None
        form.locator("[name=guardianPassword]").fill(password)
        form.get_by_role("button",name="Vytvoriť profil").click()
        form.get_by_role("alert").get_by_text("Vytvorenie sa nepodarilo potvrdiť.",exact=False).wait_for()
        form.locator("[name=guardianPassword]").fill(password)
        form.get_by_role("button",name="Vytvoriť profil").click()
        child=p.get_by_role("listitem",name="Nový skúšobný profil")
        child.get_by_text("27. 9. 2019",exact=False).wait_for()
        assert len(requests)==3 and len(set(requests))==1
        child.get_by_role("button",name="Upraviť profil").click()
        edit=p.get_by_role("form",name="Upraviť profil dieťaťa")
        edit.locator("[name=displayName]").fill("Upravený skúšobný profil")
        edit.locator("[name=grade]").select_option("1")
        edit.locator("[name=month]").select_option("10")
        edit.locator("[name=gender]").select_option("girl")
        edit.locator("[name=guardianPassword]").fill(password)
        edit.get_by_role("button",name="Uložiť zmeny").click()
        revised=p.get_by_role("listitem",name="Upravený skúšobný profil")
        revised.get_by_text("27. 10. 2019",exact=False).wait_for()
        revised.get_by_role("button",name="Nastaviť PIN").click()
        pin_form=p.get_by_role("form",name="Nastaviť PIN")
        pin_form.locator("[name=login]").fill("novy.profil")
        pin_form.locator("[name=pin]").fill("5834")
        pin_form.locator("[name=confirmPin]").fill("5834")
        pin_form.locator("[name=guardianPassword]").fill(password)
        pin_form.get_by_role("button",name="Uložiť PIN").click()
        revised.get_by_text("novy.profil",exact=True).wait_for()
        assert p.get_by_role("listitem",name="Skúšobný hráč",exact=True).count()==1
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
        hardness={**dict.fromkeys("H CH K G D T N L".split(),"Tvrdá Y"),
                  **dict.fromkeys("C Č Š Ž Ď Ť Ň Ľ J DZ DŽ".split(),"Mäkká I"),
                  **dict.fromkeys("B M P R S V Z F".split(),"Obojaká")}
        for label,game_id,prior in (("Mäkké či tvrdé?","yi",2),("Mäkké, tvrdé, obojaké","obojake",1)):
            p.get_by_role("button",name=label,exact=True).click()
            p.get_by_text(f"Najviac hviezd: {prior}/5 ★",exact=True).wait_for()
            seen=set()
            while not p.get_by_role("heading",name="Koniec hry!").is_visible():
                prompt=p.locator(".native-school-game .prompt").inner_text()
                assert prompt not in seen,prompt
                seen.add(prompt)
                p.get_by_role("button",name=hardness[prompt],exact=True).click()
                p.wait_for_function("old=>document.querySelector('.native-school-game .prompt')?.textContent?.trim()!==old",arg=prompt)
            assert len(seen)>=17
            p.get_by_role("button",name="Späť na hry",exact=True).click()
            p.get_by_text("Pokrok je načítaný.",exact=True).wait_for()
            assert score["games"]["player"][game_id]["bestStars"]==5
        assert current_revision==8
        p.get_by_role("button",name="Odhlásiť sa",exact=True).click()
        p.get_by_role("heading",name="Prihlásenie do CupiLupi").wait_for()
        p.get_by_role("radio",name="Dieťa",exact=True).check()
        p.locator('[name=identifier]').fill("child.fixture")
        p.locator('[name=secret]').fill(pin)
        p.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        p.get_by_role("button",name="Mäkké či tvrdé?",exact=True).click()
        p.get_by_text("Najviac hviezd: 5/5 ★",exact=True).wait_for()
        if capture and width==810:
            p.screenshot(path=capture,full_page=True,animations="disabled")
        p.get_by_role("button",name="Odhlásiť sa",exact=True).click()
        p.get_by_role("heading",name="Prihlásenie do CupiLupi").wait_for()
        p.get_by_role("radio",name="Dieťa",exact=True).check()
        p.locator('[name=identifier]').fill("preschool.fixture")
        p.locator('[name=secret]').fill(pin)
        p.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        assert p.get_by_role("button",name="Mäkké či tvrdé?",exact=True).count()==0
        p.get_by_role("button",name="Plus a mínus",exact=True).click()
        for i in range(10):
            p.get_by_text(f"Príklad {i+1} z 10",exact=True).wait_for()
            expr=p.locator('h2[aria-live="polite"]')
            terms=expr.inner_text().split()
            assert terms[1]=="+"
            count=int(terms[0])+int(terms[2])
            p.get_by_role("group",name="Možnosti odpovede").get_by_role("button",name=str(count),exact=True).click()
            p.get_by_role("button",name="Hotovo" if i==9 else "Ďalší príklad",exact=True).click()
        p.get_by_role("heading",name="Kolo je hotové!").wait_for()
        p.get_by_role("button",name="Späť na hry",exact=True).click()
        p.get_by_text("Pokrok je načítaný.",exact=True).wait_for()
        assert preschool_revision>12 and preschool_score["math"]["plus"]==10
        assert preschool_score["math"]["consecutiveRounds"]==1 and not preschool_score["math"]["minusUnlocked"]
        assert preschool_score["numbers"]=={"5":3}
        number_mode=True
        numbers_revision=preschool_revision
        p.evaluate("""() => {
            Math.random=()=>0;
            window.numberClips=[];
            HTMLMediaElement.prototype.play=function () {
                window.numberClips.push(this.src);
                if (window.numberClips.length===1)
                    return Promise.reject(new DOMException("Test autoplay policy", "NotAllowedError"));
                setTimeout(()=>this.dispatchEvent(new Event("ended")),0);
                return Promise.resolve();
            };
        }""")
        p.get_by_role("button",name="Čísielka",exact=True).click()
        p.get_by_role("heading",name="Počúvaj a vyber čísielko").wait_for()
        p.get_by_text("Ťukni na Pustiť čísielko, aby sa zvuk spustil.",exact=True).wait_for()
        zero=p.get_by_role("group",name="Možnosti").get_by_role("button",name="0",exact=True)
        assert not zero.is_enabled()
        p.get_by_role("button",name="Pustiť čísielko",exact=True).click()
        p.get_by_text("Ktoré čísielko to bolo?",exact=True).wait_for()
        assert p.evaluate(r"""async () => {
            const clips=window.numberClips;
            const audio=await fetch(clips[0]);
            return clips.length===2 && clips[0]===clips[1] &&
              /\/assets\/0-[^/]+\.mp3$/.test(clips[0]) &&
              audio.ok && (await audio.arrayBuffer()).byteLength===12896;
        }""")
        zero.click()
        p.get_by_text("Správne!",exact=True).wait_for()
        p.get_by_role("button",name="Späť na hry",exact=True).click()
        assert preschool_revision==numbers_revision+1 and preschool_score["numbers"]=={"0":1,"5":3}
        assert score["numbers"]=={"5":3}
        assert score["games"]["player"]["yi"]["bestStars"]==5 and current_revision==8
        assert p.evaluate("localStorage.length")==1 and p.evaluate("sessionStorage.length")==0
        assert p.evaluate("localStorage.getItem('legacy')")==seed
        if width==1280:
            assert p.get_by_role("button",name="Vybrané slová po B",exact=True).count()==0
            p.get_by_role("button",name="Odhlásiť sa",exact=True).click()
            p.get_by_role("heading",name="Prihlásenie do CupiLupi").wait_for()
            p.get_by_role("radio",name="Dieťa",exact=True).check()
            p.locator('[name=identifier]').fill("child.fixture")
            p.locator('[name=secret]').fill(pin)
            p.get_by_role("button",name="Prihlásiť sa",exact=True).click()
            p.get_by_text("Pokrok je načítaný.",exact=True).wait_for()
            assert p.get_by_role("button",name="Vybrané slová po B",exact=True).count()==0
            p.get_by_role("button",name="Odhlásiť sa",exact=True).click()
            p.get_by_role("heading",name="Prihlásenie do CupiLupi").wait_for()
            child_grade="3"
            p.get_by_role("radio",name="Dieťa",exact=True).check()
            p.locator('[name=identifier]').fill("child.fixture")
            p.locator('[name=secret]').fill(pin)
            p.get_by_role("button",name="Prihlásiť sa",exact=True).click()
            p.get_by_text("Pokrok je načítaný.",exact=True).wait_for()
            p.clock.install()
            words_full_data={
                "B":{"b_lina":"y","b_cykel":"i","b_strý":"y","b_ela":"i","b_k":"ý","b_č":"i","b_t":"y","b_eliť":"i","b_vať":"ý","dob_tok":"y","kob_la":"y"},
                "M":{"m_dlo":"y","m_lý":"i","m_š":"y","m_sa":"i","m_slieť":"y","m_nca":"i","m_liť sa":"ý","m_núta":"i"},
                "P":{"p_cha":"ý","p_sať":"í","p_tať sa":"ý","p_ť":"i","p_šný":"y","p_stola":"i","p_sk":"y","p_skot":"i"},
                "R":{"r_ba":"y","r_eka":"i","r_chly":"ý","r_bezľa":"í","r_ža":"y","r_msa":"í","r_ľ":"ý","r_ša":"í"},
                "S":{"s_n":"y","s_rup":"i","s_r":"y","s_to":"i","s_ty":"ý","s_vý":"i","s_pať":"y","s_la":"i"},
                "V":{"v_soký":"y","v_dieť":"i","zv_k":"y","v_dlička":"i","v_dra":"y","v_ťaz":"í","jaz_k":"y","v_la":"í"},
                "Z":{"jaz_k":"y","z_ma":"i","oz_vať sa":"ý","z_vať od únavy":"í","poz_vať":"ý","z_skať":"í","naz_vať":"ý","z_ps":"i"},
            }
            first=p.get_by_role("button",name=re.compile(r"^Level 1(?!\d)"))
            second=p.get_by_role("button",name=re.compile(r"^Level 2(?!\d)"))
            for letter,expected in words_full_data.items():
                word_target="vybrane"+letter
                p.get_by_role("button",name=f"Vybrané slová po {letter}",exact=True).click()
                assert p.locator(".level-btn").count()==9
                assert first.is_enabled() and second.is_disabled()
                assert p.get_by_role("button",name=f"Prehľad vybraných slov po {letter}").is_visible()
                first.click()
                remaining=expected.copy()
                for step in range(1,len(expected)+1):
                    p.get_by_text(f"Level 1 • Úloha {step}/{len(expected)}",exact=True).wait_for()
                    word=p.locator(".prompt").inner_text()
                    p.get_by_role("group",name="Možnosti odpovede").get_by_role("button",name=remaining.pop(word),exact=True).click()
                    p.clock.run_for(2000)
                p.get_by_role("heading",name="Koniec hry!").wait_for()
                assert not remaining and p.locator(".star-gold").count()==5
                p.get_by_role("button",name="Späť na hry",exact=True).click()
                p.get_by_text("Pokrok je načítaný.",exact=True).wait_for()
                assert score["games"]["player"][word_target]["levelStars"]==[5]+word_seed[word_target]["levelStars"][1:]
                p.get_by_role("button",name=f"Vybrané slová po {letter}",exact=True).click()
                assert first.get_by_text("★★★★★",exact=True).count()==1 and second.is_enabled()
                p.get_by_role("button",name="Späť na hry",exact=True).click()
            assert current_revision==15
            assert p.evaluate("localStorage.getItem('legacy')")==seed
            print("1280 px: all seven original third-grade word rounds, separate scores, next levels, and preserved history.")
        assert not unhandled and not errors,(unhandled,errors)
        p.close()
        print(f"{width} px: repo-native entry, activation and parent profile actions, isolated preschool and school results, bundled audio and autoplay recovery, untouched legacy storage.")
    browser.close()
