"""Play real game components against synthetic Convex HTTP; no server."""
import base64
import json
import re
import sys
import time
from mimetypes import guess_type
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

root=Path(sys.argv[1]).resolve()
browser_path=sys.argv[2]
app_host="cupilupi-fixture.invalid"
project="/lauricka-hry/"
backend="synthetic-fixture.convex.cloud"
child_id="d12345678901234567890123456789012"
seed=json.dumps({"playerName":"LEGACY-ONLY-FIXTURE","games":{"yi":{"bestStars":4}}})
letter_unlock="--letter-unlock" in sys.argv
dtnl="--dtnl" in sys.argv
words_b="--words-b" in sys.argv
words_full="--words-full" in sys.argv
fill_variants="--fill-variants" in sys.argv
adaptive="--adaptive" in sys.argv
facts="--facts" in sys.argv
written="--written" in sys.argv
levels="--levels" in sys.argv
school=dtnl or words_b or words_full or fill_variants or adaptive or facts or levels or "--school" in sys.argv
fixture={"revision":3,"progress":{"version":1,"numbers":{"0":1,"5":3},"letters":{"upper":{},"lower":{}},
    "math":{"plus":0,"minus":0,"consecutiveRounds":0,"minusUnlocked":False},
    "miniFlowers":None,"recentGames":[],"games":{"player":{"yi":{"bestStars":5}}}}}
if letter_unlock:
    # Completed eligible uppercase set except W, with two prior accented
    # scores on different forms. Other excluded letters have no score.
    upper={letter:3 for letter in "A S I M O V E J U P Y H L K B C T Z N D R F G DZ CH Ô Ä X Q".split()}
    fixture["progress"]["letters"]={"upper":{**upper,"W":2,"Á":3},"lower":{"Č":2}}
if school:
    fixture["progress"]["games"]={"player":{"yi":{"bestStars":2,"levelPlays":[1]},"obojake":{"bestStars":1},
      "ratanie":{"bestStars":4}},"pyramid":{"masteredLevels":[1,2],"flowers":2}}
if levels:
    archived=[2]+[0]*27+[4]
    fixture["progress"]["games"]["player"].update({"cudzie":{"bestStars":4,"levelStars":archived,"levelPlays":[7,2,1]},
        "slovaYi":{"bestStars":3,"levelStars":[3],"levelPlays":[9]}})
if written:
    fixture["progress"]["games"]["player"]["ratanie"]={"bestStars":4,
      "levelStars":[2,0,0,3,0,0,0,0,0,4,4],"levelPlays":[7,2,0,5,0,0,0,0,0,1,3]}
if facts:
    fixture["progress"]["games"]["player"].update({"nasobenie5":{"bestStars":2,"levelStars":[2],"levelPlays":[9]},
        "delenie5":{"bestStars":2,"levelStars":[2],"levelPlays":[11]},
        "adaptivneOpakovanie":{"adaptive":{"multiply-7-4":{"correct":4,"wrong":2,"streak":4,"masteryTarget":3}}}})
if adaptive:
    fixture["progress"]["games"]["player"].update({"nasobenie5":{"levelStars":[3],"levelPlays":[4]},
      "adaptivneOpakovanie":{"bestStars":2,"adaptive":{"multiply-1-1":{"correct":2,"wrong":1,"streak":2},
        "multiply-1-2":{"correct":1,"wrong":0,"streak":1}}}})
if words_b:
    words_archive=[2]+[0]*8+[4]
    fixture["progress"]["games"]["player"].update({"vybraneB":{"bestStars":4,"levelStars":words_archive,"levelPlays":[7,2,1]},
        "vybraneM":{"bestStars":4,"levelStars":[4],"levelPlays":[8]}})
if words_full:
    words_full_data={
        "M":{"m_dlo":"y","m_lý":"i","m_š":"y","m_sa":"i","m_slieť":"y","m_nca":"i","m_liť sa":"ý","m_núta":"i"},
        "P":{"p_cha":"ý","p_sať":"í","p_tať sa":"ý","p_ť":"i","p_šný":"y","p_stola":"i","p_sk":"y","p_skot":"i"},
        "R":{"r_ba":"y","r_eka":"i","r_chly":"ý","r_bezľa":"í","r_ža":"y","r_msa":"í","r_ľ":"ý","r_ša":"í"},
        "S":{"s_n":"y","s_rup":"i","s_r":"y","s_to":"i","s_ty":"ý","s_vý":"i","s_pať":"y","s_la":"i"},
        "V":{"v_soký":"y","v_dieť":"i","zv_k":"y","v_dlička":"i","v_dra":"y","v_ťaz":"í","jaz_k":"y","v_la":"í"},
        "Z":{"jaz_k":"y","z_ma":"i","oz_vať sa":"ý","z_vať od únavy":"í","poz_vať":"ý","z_skať":"í","naz_vať":"ý","z_ps":"i"},
    }
    words_full_seed={"bestStars":4,"levelStars":[2]+[0]*8+[4],"levelPlays":[7,2,1]}
    fixture["progress"]["games"]["player"].update({f"vybrane{letter}":words_full_seed.copy() for letter in words_full_data})
    fixture["progress"]["games"]["player"]["vybraneB"]={"bestStars":4,"levelStars":[4],"levelPlays":[2]}
if fill_variants:
    fill_archive={"doplnovacky_dtnl":[2]+[0]*12+[4],"doplnovacky_b":[2]+[0]*8+[4]}
    for game,stars in fill_archive.items():
        fixture["progress"]["games"]["player"][game]={"bestStars":4,"levelStars":stars,"levelPlays":[7,2,1]}
    fixture["progress"]["games"]["player"]["glass_dtnl_zaklady"]={"bestStars":4,"levelStars":[4],"levelPlays":[6]}
if dtnl:
    fixture["progress"]["games"]["player"].update({"glass_dtnl_zaklady":{"bestStars":4,"levelStars":[2,0,0,4],"levelPlays":[3,0,1,2]},
        "doplnovacky_dtnl":{"bestStars":4,"levelStars":[4,2],"levelPlays":[6,5]},"doplnovacky_b":{"bestStars":3,"levelStars":[3]}})
calls=[]
blocked=[]
def b64(obj):
    return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")
access=b64({"alg":"none"})+"."+b64({"sub":"fixture-child","exp":int(time.time())+360})+".fixture"
child={"role":"child","id":"fixture-child","childId":child_id,
       "profile":json.dumps({"displayName":"Skúšobný hráč","grade":"1" if written else "2" if dtnl else "3" if school else "preschool"}),"settings":None}
tokens={"accessToken":access,"refreshToken":"unused-test-fixture","refreshTokenExpiresAt":int(time.time()*1000)+360000,
        "userId":child["id"]}

def request(r):
    url=urlparse(r.request.url)
    if url.hostname==app_host:
        rel=url.path[len(project):] if url.path.startswith(project) else ""
        file=(root/(rel or "index.html")).resolve()
        if root in file.parents and file.is_file():
            return r.fulfill(path=file,content_type=guess_type(file)[0] or "application/octet-stream")
    elif url.hostname==backend:
        if r.request.method=="OPTIONS":
            return r.fulfill(status=204,headers={"access-control-allow-origin":"*","access-control-allow-methods":"POST,OPTIONS",
                                               "access-control-allow-headers":"authorization,content-type,convex-client"})
        req=r.request.post_data_json
        name=req["path"]
        args=req["args"][0]
        calls.append(name)
        authenticated=r.request.headers.get("authorization")=="Bearer "+access
        if name=="auth:signInCupiLupiChild" and args=={"login":"test-hrac","pin":"5834"}:
            answer={"status":"complete","tokens":tokens}
        elif name=="auth:cupilupiSession" and authenticated:
            answer=child
        elif name=="cupilupiFamily:childProgress" and authenticated and args=={"childId":child_id}:
            answer={"revision":fixture["revision"],"progress":json.dumps(fixture["progress"])}
        elif name=="cupilupiFamily:saveChildProgress" and authenticated and args["childId"]==child_id:
            assert args["expectedRevision"]==fixture["revision"]
            fixture["revision"]+=1
            fixture["progress"]=json.loads(args["progress"])
            garden=fixture["progress"].get("miniFlowers")
            if garden and garden["flower"]==0 and garden["round"]==0:
                # Mirror the server's monotonic evidence union for this fixture's first chain.
                lhs=1
                bits=int(fixture["progress"]["math"].get("facts","0"),16)
                for move in [2,1,-3,2,3,-1][:garden["step"]]:
                    row=lhs if move<0 else lhs+move
                    pos=(66 if move<0 else 0)+row*(row+1)//2+abs(move)
                    bits|=1<<pos
                    lhs+=move
                if bits: fixture["progress"]["math"]["facts"]=format(bits,"033x")
            answer={"status":"saved","revision":fixture["revision"]}
        else:
            blocked.append(name)
            return r.fulfill(status=403,body="")
        return r.fulfill(json={"status":"success","value":answer,"logLines":[]},headers={"access-control-allow-origin":"*"})
    if (school or written) and url.hostname in ("dse097yy69ach.cloudfront.net","podcasts.captivate.fm") and r.request.resource_type=="media":
        return r.fulfill(status=200,content_type="audio/wav",body=b"")
    blocked.append(url.netloc+url.path)
    return r.fulfill(status=404,body="")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=browser_path,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":360,"height":640} if written else {"width":810,"height":709})
    page.route("**/*",request)
    page.on("pageerror",lambda e: print("BROWSER:",str(e)))
    page.on("console",lambda e: print(e.text) if e.type=="error" else None)
    page.add_init_script(f'''if(location.hostname==="{app_host}"){{
      const get=Storage.prototype.getItem, set=Storage.prototype.setItem;
      if(!get.call(localStorage,"laurickaPlayerV1"))localStorage.setItem("laurickaPlayerV1",{json.dumps(seed)});
      window.rawLegacyRecord=()=>get.call(localStorage,"laurickaPlayerV1");
      window.legacyReads=0;window.legacyWrites=0;
      const legacyKey=key=>["laurickaPlayerV1","laurickaSoundPreferencesV1"].includes(key);
      Storage.prototype.getItem=function(key){{if(legacyKey(key))window.legacyReads++;return get.call(this,key);}};
      Storage.prototype.setItem=function(key,value){{if(legacyKey(key))window.legacyWrites++;return set.call(this,key,value);}};
      if({str(school or written).lower()}){{
        const timeout=window.setTimeout;
        window.setTimeout=(callback,ms,...args)=>timeout(callback,(ms===2500||ms===1300||ms===1200||ms===1000)?70:ms,...args);
      }}
      window.testRand={0.1 if written else 0};Math.random=()=>window.testRand;
      HTMLMediaElement.prototype.play=function(){{setTimeout(()=>this.dispatchEvent(new Event("ended")),30);return Promise.resolve();}};
      HTMLMediaElement.prototype.pause=function(){{}};
    }}''')
    def login(landing=None):
        page.locator("#family-username").fill("test-hrac")
        page.locator("#family-password").fill("5834")
        page.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        try: page.get_by_role("button",name=landing or ("Plus a mínus do 20" if written else "Mäkké či tvrdé?" if school else "Čísielka"),exact=True).wait_for(timeout=6000)
        except Exception: print(page.locator("body").inner_text(), "blocked:",blocked,"calls:",calls);raise
    page.goto("https://"+app_host+project)
    login()
    if letter_unlock:
        page.get_by_role("button",name="Písmenká",exact=True).click()
        choices=page.get_by_role("group",name="Možnosti")
        choices.get_by_role("button",name="W",exact=True).click()
        page.get_by_text("Výborne! Odomkli sa malé písmenká.",exact=True).wait_for()
        choices.get_by_role("button",name="a",exact=True).wait_for()
        assert choices.get_by_role("button",name=re.compile(r"^(Á|Č|á|č|ý|ž)$")).count()==0
        choices.get_by_role("button",name="a",exact=True).click()
        page.get_by_text("Správne!",exact=True).wait_for()
        page.get_by_role("button",name="Späť na hry",exact=True).click()
        page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
        assert fixture["progress"]["letters"]=={"upper":{**upper,"W":3,"Á":3},"lower":{"Č":2,"A":1}}
        assert calls.count("cupilupiFamily:saveChildProgress")==2
        page.reload();login()
        page.get_by_role("button",name="Písmenká",exact=True).click()
        choices.get_by_role("button",name="a",exact=True).wait_for()
        assert choices.get_by_role("button",name="A",exact=True).count()==0
        assert fixture["progress"]["letters"]["lower"]["Č"]==2
        assert page.evaluate("rawLegacyRecord()")==seed and page.evaluate("legacyReads + legacyWrites")==0
        assert not blocked,blocked
        print("Final eligible uppercase letter unlocks lowercase, retains separate deferred mastery and stays unlocked after reload and login.")
        sys.exit(0)
    if fill_variants:
        title="i/y po spoluhláskach"
        original=[
          ("Doplňovačky d, t, n, l","doplnovacky_dtnl",
           ["chystali","hydinová šunka","hýľ","pohybuje","hýri","pokyny","chytať","vždy","vyskočil","maličkosť"]),
          ("Doplňovačky B","doplnovacky_b",
           ["bylina","bystrý","býk","byt","bývať","dobytok","kobyla","aby","keby","byvol"]),
        ]
        page.get_by_role("button",name=title,exact=True).click()
        first=page.get_by_role("button",name=re.compile(r"^Level 1(?: |$)"))
        second=page.get_by_role("button",name=re.compile(r"^Level 2(?: |$)"))
        for index,(name,game,original_words) in enumerate(original):
            level_count=len(fill_archive[game])-1
            page.get_by_role("button",name=f"{name} 0 z {level_count}",exact=True).click()
            assert page.locator(".level-btn").count()==level_count
            assert first.is_enabled() and second.is_disabled()
            first.click()
            expected={re.sub(r"[iíyý]","_",word):[ch for ch in word if ch in "iíyý"] for word in original_words}
            assert len(expected)==10
            for step in range(10):
                word=page.locator(".dopln-word")
                signature=word.evaluate("el=>Array.from(el.children).map(node=>node.tagName==='SELECT'?'_':node.textContent).join('')")
                letters=expected.pop(signature)
                slots=word.get_by_role("combobox")
                assert slots.count()==len(letters)
                for pos,letter in enumerate(letters):slots.nth(pos).select_option(letter)
                if step<9:page.get_by_role("button",name="Ďalej",exact=True).click()
            page.get_by_role("button",name="Skontrolovať",exact=True).click()
            page.get_by_role("heading",name="Koniec levelu!").wait_for()
            assert not expected and page.locator(".star-gold").count()==5
            page.get_by_role("button",name="Späť na doplňovačky",exact=True).click()
            page.get_by_role("button",name=f"{name} 1 z {level_count}",exact=True).wait_for()
            scores=fixture["progress"]["games"]["player"]
            assert scores[game]=={"bestStars":5,"levelStars":[5]+fill_archive[game][1:],"levelPlays":[7,2,1]}
            other=original[1-index][1]
            assert scores[other]["levelStars"]==([5]+fill_archive[other][1:] if index else fill_archive[other])
            assert scores["glass_dtnl_zaklady"]=={"bestStars":4,"levelStars":[4],"levelPlays":[6]}
        assert calls.count("cupilupiFamily:saveChildProgress")==2
        page.reload();login()
        page.get_by_role("button",name=title,exact=True).click()
        for name,game,_ in original:
            page.get_by_role("button",name=f"{name} 1 z {len(fill_archive[game])-1}",exact=True).click()
            assert first.get_by_text("★★★★★",exact=True).count()==1 and second.is_enabled()
            page.get_by_role("button",name="Späť na doplňovačky",exact=True).click()
        child["profile"]=json.dumps({"displayName":"Skúšobný hráč","grade":"2"})
        page.reload();login()
        assert page.get_by_role("button",name=title,exact=True).count()==0
        assert page.get_by_role("button",name="i/y po d, t, n, l",exact=True).is_visible()
        assert page.evaluate("rawLegacyRecord()")==seed and page.evaluate("legacyReads + legacyWrites")==0
        assert not blocked,blocked
        print("Original two full fill variants: 20 words, 13 and 9 levels, separate progress/legacy preservation, re-login and grade gate.")
        sys.exit(0)
    if dtnl:
        title="i/y po d, t, n, l"
        page.get_by_role("button",name=title,exact=True).click()
        first=page.get_by_role("button",name=re.compile(r"^Level 1(?: |$)"))
        second=page.get_by_role("button",name=re.compile(r"^Level 2(?: |$)"))
        assert page.locator(".level-btn").count()==3
        assert first.is_enabled() and second.is_disabled()
        first.click()
        # The authored filter blanks only after d/t/n/l; e.g. the second i
        # in diviak and the final a in lipa are visible, not input slots.
        answers={"d_viak":["i"],"det_":["i"],"ded_na":["i"],"t_cho":["i"],"d_ktát":["i"],"l_pa":["i"]}
        for step in range(6):
            word=page.locator(".dopln-word")
            signature=word.evaluate("el=>Array.from(el.children).map(node=>node.tagName==='SELECT'?'_':node.textContent).join('')")
            letters=answers.pop(signature)
            slots=word.get_by_role("combobox")
            assert slots.count()==len(letters)
            for index,letter in enumerate(letters):slots.nth(index).select_option(letter)
            if step<5:page.get_by_role("button",name="Ďalej",exact=True).click()
        page.get_by_role("button",name="Skontrolovať",exact=True).click()
        page.get_by_role("heading",name="Koniec levelu!").wait_for()
        assert not answers and page.locator(".star-gold").count()==5
        page.get_by_role("button",name="Späť na hry",exact=True).click()
        page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
        progress=fixture["progress"]["games"]
        assert progress["player"]["glass_dtnl_zaklady"]=={"bestStars":5,"levelStars":[5,0,0,4],"levelPlays":[3,0,1,2]}
        assert progress["player"]["doplnovacky_dtnl"]=={"bestStars":4,"levelStars":[4,2],"levelPlays":[6,5]}
        assert progress["player"]["doplnovacky_b"]=={"bestStars":3,"levelStars":[3]}
        assert progress["pyramid"]=={"masteredLevels":[1,2],"flowers":2}
        assert calls.count("cupilupiFamily:saveChildProgress")==1
        page.reload();login()
        page.get_by_role("button",name=title,exact=True).click()
        assert first.get_by_text("★★★★★",exact=True).count()==1 and second.is_enabled()
        child["profile"]=json.dumps({"displayName":"Skúšobný hráč","grade":"1"})
        page.reload();login("Plus a mínus do 20")
        assert page.get_by_role("button",name=title,exact=True).count()==0
        child["profile"]=json.dumps({"displayName":"Skúšobný hráč","grade":"3"})
        page.reload();login()
        assert page.get_by_role("button",name=title,exact=True).count()==1
        assert calls.count("cupilupiFamily:saveChildProgress")==1
        assert page.evaluate("rawLegacyRecord()")==seed and page.evaluate("legacyReads + legacyWrites")==0
        assert not blocked,blocked
        print("Original d/t/n/l fill-in: complete round, filtered slots, separate persisted lane, archive and other games untouched, grade 2–3 availability.")
        sys.exit(0)
    if words_b:
        title="Vybrané slová po B"
        page.get_by_role("button",name=title,exact=True).click()
        overview=page.get_by_role("button",name="Prehľad vybraných slov po B")
        overview.click()
        page.get_by_text("Pravidlá a význam:",exact=True).wait_for()
        assert overview.get_attribute("aria-expanded")=="true"
        page.get_by_role("button",name=re.compile("Zavrieť")).click()
        assert overview.get_attribute("aria-expanded")=="false"
        first=page.get_by_role("button",name=re.compile(r"^Level 1(?: |$)"))
        second=page.get_by_role("button",name=re.compile(r"^Level 2(?: |$)"))
        assert first.is_enabled() and second.is_disabled()
        assert page.locator(".level-btn").count()==9
        first.click()
        answers={"b_lina":"y","b_cykel":"i","b_strý":"y","b_ela":"i","b_k":"ý","b_č":"i","b_t":"y",
                 "b_eliť":"i","b_vať":"ý","dob_tok":"y","kob_la":"y"}
        round_size=len(answers)
        for step in range(1,round_size+1):
            page.get_by_text(f"Level 1 • Úloha {step}/{round_size}",exact=True).wait_for()
            word=page.locator(".prompt").inner_text()
            page.get_by_role("group",name="Možnosti odpovede").get_by_role("button",name=answers.pop(word),exact=True).click()
        page.get_by_role("heading",name="Koniec hry!").wait_for()
        assert not answers and page.locator(".star-gold").count()==5
        page.get_by_role("button",name="Späť na hry",exact=True).click()
        page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
        progress=fixture["progress"]["games"]
        assert progress["player"]["vybraneB"]=={"bestStars":5,"levelStars":[5]+words_archive[1:],"levelPlays":[7,2,1]}
        assert progress["player"]["vybraneM"]=={"bestStars":4,"levelStars":[4],"levelPlays":[8]}
        assert progress["player"]["yi"]=={"bestStars":2,"levelPlays":[1]}
        assert progress["pyramid"]=={"masteredLevels":[1,2],"flowers":2}
        assert calls.count("cupilupiFamily:saveChildProgress")==1
        page.reload();login()
        page.get_by_role("button",name=title,exact=True).click()
        assert first.get_by_text("★★★★★",exact=True).count()==1 and second.is_enabled()
        second.click()
        page.get_by_text("Level 2 • Úloha 1/11",exact=True).wait_for()
        page.get_by_role("button",name="Späť na hry",exact=True).click()
        page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
        child["profile"]=json.dumps({"displayName":"Skúšobný hráč","grade":"2"})
        page.reload();login()
        assert page.get_by_role("button",name=title,exact=True).count()==0
        assert calls.count("cupilupiFamily:saveChildProgress")==1
        assert page.evaluate("rawLegacyRecord()")==seed and page.evaluate("legacyReads + legacyWrites")==0
        assert not blocked,blocked
        print("Original Vybrané slová po B: full authentic round, rules, 5-star tier unlock, persistence, untouched archive/other games, grade gate.")
        sys.exit(0)
    if words_full:
        first=page.get_by_role("button",name=re.compile(r"^Level 1(?: |$)"))
        second=page.get_by_role("button",name=re.compile(r"^Level 2(?: |$)"))
        completed=[]
        for letter,expected in words_full_data.items():
            page.get_by_role("button",name=f"Vybrané slová po {letter}",exact=True).click()
            assert first.is_enabled() and second.is_disabled()
            assert page.locator(".level-btn").count()==9
            assert page.get_by_role("button",name=f"Prehľad vybraných slov po {letter}").is_visible()
            first.click()
            remaining=expected.copy()
            for step in range(1,len(expected)+1):
                page.get_by_text(f"Level 1 • Úloha {step}/{len(expected)}",exact=True).wait_for()
                word=page.locator(".prompt").inner_text()
                page.get_by_role("group",name="Možnosti odpovede").get_by_role("button",name=remaining.pop(word),exact=True).click()
            page.get_by_role("heading",name="Koniec hry!").wait_for()
            assert not remaining and page.locator(".star-gold").count()==5
            page.get_by_role("button",name="Späť na hry",exact=True).click()
            page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
            completed.append(letter)
            scores=fixture["progress"]["games"]["player"]
            expected_saved={"bestStars":5,"levelStars":[5]+words_full_seed["levelStars"][1:],"levelPlays":[7,2,1]}
            for other in words_full_data:
                assert scores["vybrane"+other]==(expected_saved if other in completed else words_full_seed),other
            assert scores["vybraneB"]=={"bestStars":4,"levelStars":[4],"levelPlays":[2]}
        assert calls.count("cupilupiFamily:saveChildProgress")==6
        page.reload();login()
        for letter in words_full_data:
            page.get_by_role("button",name=f"Vybrané slová po {letter}",exact=True).click()
            assert first.get_by_text("★★★★★",exact=True).count()==1 and second.is_enabled()
            page.get_by_role("button",name="Späť na hry",exact=True).click()
            page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
        child["profile"]=json.dumps({"displayName":"Skúšobný hráč","grade":"2"})
        page.reload();login()
        assert page.get_by_role("button",name=re.compile("^Vybrané slová po ")).count()==0
        assert page.evaluate("rawLegacyRecord()")==seed and page.evaluate("legacyReads + legacyWrites")==0
        assert not blocked,blocked
        print("Original M/P/R/S/V/Z rounds: 48 prompts, six durable independent saves, unlock after re-login, old archive tail, grade gate.")
        sys.exit(0)
    if adaptive:
        def launch():
            page.get_by_role("button",name="Krát a deleno",exact=True).click()
        launch()
        page.get_by_role("button",name="Pravidlá",exact=True).click()
        assert page.locator(".rules-panel li").count()==4
        page.get_by_title("Zavrieť pravidlá",exact=True).click()
        page.get_by_text("Nekonečný mód • Zvládnuté: 1",exact=True).wait_for()
        keypad=page.get_by_role("group",name="Číselná klávesnica")
        def answer(value):
            for digit in str(value):keypad.get_by_role("button",name=digit,exact=True).click()
            keypad.get_by_role("button",name="Potvrdiť odpoveď",exact=True).click()
            page.wait_for_function("()=>!document.querySelector('.math-input-box')||document.querySelector('.math-input-box.idle')")
        encountered=set()
        for _ in range(10):
            prompt=page.locator(".math-expr-text").inner_text()
            a,b=map(int,re.findall(r"\d+",prompt))
            multiply="·" in prompt
            key=f"{'multiply' if multiply else 'divide'}-{a}-{b}"
            encountered.add(key)
            assert key!="multiply-1-1"
            answer(a*b if multiply else a//b)
        page.get_by_role("heading",name="Koniec kola!").wait_for()
        page.get_by_text("Správne na prvý pokus: 10 z 10. Zvládnuté: 2 z 200.",exact=True).wait_for()
        page.get_by_role("button",name="Hlavné menu",exact=True).click()
        data=fixture["progress"]["games"]["player"]
        record=data["adaptivneOpakovanie"]
        assert record["bestStars"]==5 and len(encountered)==10
        assert record["adaptive"]["multiply-1-1"]=={"correct":2,"wrong":1,"streak":2}
        assert record["adaptive"]["multiply-1-2"]=={"correct":2,"wrong":0,"streak":2}
        assert data["nasobenie5"]=={"levelStars":[3],"levelPlays":[4]}
        assert calls.count("cupilupiFamily:saveChildProgress")==11
        page.reload()
        login()
        launch()
        page.get_by_text("Nekonečný mód • Zvládnuté: 2",exact=True).wait_for()
        page.get_by_role("button",name="Späť na hry",exact=True).click()
        before=calls.count("cupilupiFamily:saveChildProgress")
        full={
            **{f"multiply-{a}-{b}":{"correct":3,"wrong":0,"streak":3,"masteryTarget":3} for a in range(1,11) for b in range(1,11)},
            **{f"divide-{a*b}-{b}":{"correct":3,"wrong":0,"streak":3,"masteryTarget":3} for a in range(1,11) for b in range(1,11)},
        }
        record["adaptive"]=full
        page.reload()
        login()
        launch()
        page.get_by_role("heading",name=re.compile("Všetky príklady sú hotové")).wait_for()
        assert page.get_by_role("button",name="Začať odznova",exact=True).count()==0
        assert calls.count("cupilupiFamily:saveChildProgress")==before
        child["profile"]=json.dumps({"displayName":"Skúšobný hráč","grade":"2"})
        page.reload()
        login()
        assert page.get_by_role("button",name="Krát a deleno",exact=True).count()==0
        assert page.evaluate("rawLegacyRecord()")==seed and page.evaluate("legacyReads + legacyWrites")==0
        assert not blocked,blocked
        print("Original adaptive round skips mastered facts and retains new mastery on reauthentication; no resets or lower-grade access.")
        sys.exit(0)
    if facts:
        progress=fixture["progress"]["games"]["player"]
        initial=progress["adaptivneOpakovanie"]["adaptive"]["multiply-7-4"].copy()
        def practice(name,op,add_error):
            page.get_by_role("button",name=name,exact=True).click()
            page.get_by_role("button",name=re.compile(r"^Pravidlá ")).click()
            assert page.locator(".rules-panel li").count()>0
            page.get_by_title("Zavrieť pravidlá",exact=True).click()
            page.get_by_role("button",name=re.compile(r"^Level 1(?: |$)")).click()
            keypad=page.get_by_role("group",name="Číselná klávesnica")
            submit=keypad.get_by_role("button",name="Potvrdiť odpoveď",exact=True)
            updates={}
            mistake=None
            def answer(value):
                for digit in str(value):keypad.get_by_role("button",name=digit,exact=True).click()
                submit.click()
            for i in range(10):
                text=page.locator(".math-expr-text").inner_text()
                a,b=map(int,re.findall(r"\d+",text))
                result=a*b if op=="multiply" else a//b
                key=f"{op}-{a}-{b}"
                tracked=a>0 and b>0
                if add_error and i==0 and tracked:
                    mistake=key
                    answer(result+1)
                    page.wait_for_function("()=>document.querySelector('.math-input-box.idle')")
                    updates[key]={"wrong":1,"correct":0,"streak":0}
                elif tracked:
                    updates[key]={"wrong":0,"correct":1,"streak":1}
                answer(result)
                page.wait_for_function("()=>!document.querySelector('.math-input-box')||document.querySelector('.math-input-box.idle')")
            page.get_by_role("heading",name="Koniec hry!").wait_for()
            assert page.locator(".star-gold").count()==(4 if mistake else 5)
            page.get_by_role("button",name="Späť na hry",exact=True).click()
            page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
            committed=fixture["progress"]["games"]["player"]["adaptivneOpakovanie"]["adaptive"]
            for key,state in updates.items():
                assert {field:committed[key][field] for field in state}==state,(key,committed[key])
            return updates
        times=practice("Násobenie do 5","multiply",True)
        divided=practice("Delenie do 5","divide",False)
        assert len(times)>=8 and len(divided)>=8 and any(stat["wrong"] for stat in times.values())
        progress=fixture["progress"]["games"]["player"]
        assert progress["nasobenie5"]["levelStars"][0]==4 and progress["nasobenie5"]["levelPlays"]==[9]
        assert progress["delenie5"]["levelStars"][0]==5 and progress["delenie5"]["levelPlays"]==[11]
        all_facts=progress["adaptivneOpakovanie"]["adaptive"]
        assert all_facts["multiply-7-4"]==initial
        assert set(all_facts)==set(times)|set(divided)|{"multiply-7-4"}
        assert calls.count("cupilupiFamily:saveChildProgress")==len(times)+len(divided)+2
        page.reload()
        login()
        page.get_by_role("button",name="Delenie do 5",exact=True).click()
        assert page.get_by_role("button",name=re.compile(r"^Level 2(?: |$)")).is_enabled()
        assert page.evaluate("rawLegacyRecord()")==seed and page.evaluate("legacyReads + legacyWrites")==0
        assert not blocked,blocked
        print("Both original fact games save level stars and scoped fact evidence, credit first attempts, and skip zero only in the adaptive pool.")
        sys.exit(0)
    if written:
        def begin(title,first,last,play,value):
            page.get_by_role("button",name=title,exact=True).click()
            levels=page.locator(".level-btn")
            nums=[int(re.search(r"Level (\d+)",item.inner_text())[1]) for item in levels.all()]
            assert nums==list(range(first,last+1)),nums
            page.evaluate("(n)=>window.testRand=n",value)
            page.get_by_role("button",name=re.compile(fr"^Level {play}(?: |$)")).click()
        def solve(expected,max_value):
            board=page.locator(".vertical-math")
            keypad=page.get_by_role("group",name="Číselná klávesnica")
            screen=page.viewport_size
            for _ in range(5):
                board.wait_for()
                bounds=keypad.bounding_box()
                assert bounds and bounds["y"]>=0 and bounds["y"]+bounds["height"]<=screen["height"]+1 and bounds["x"]+bounds["width"]<=screen["width"]+1,(bounds,screen)
                assert page.locator('input:visible').count()==0
                rows=board.locator(".math-row")
                a=int(re.sub(r"\s","",rows.nth(0).locator(".math-number").inner_text()))
                b=int(re.sub(r"\s","",rows.nth(1).locator(".math-number").inner_text()))
                result=a+b if rows.nth(1).locator(".math-operator").inner_text()=="+" else a-b
                assert result==expected and 0<=a<=max_value and 0<=b<=max_value and 0<=result<=max_value
                for digit in str(result): keypad.get_by_role("button",name=digit,exact=True).click()
                keypad.get_by_role("button",name="Potvrdiť odpoveď",exact=True).click()
                page.wait_for_function("()=>!document.querySelector('.vertical-math')||!document.querySelector('.vertical-math .digit-input[disabled]')")
            page.get_by_role("heading",name="Koniec hry!").wait_for()
            assert page.locator(".star-gold").count()==5
            page.get_by_role("button",name="Späť na hry",exact=True).click()
            page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
        assert page.get_by_role("button",name="Plus a mínus do 100",exact=True).count()==0
        begin("Plus a mínus do 20",1,3,1,0.1)
        solve(6,20)
        assert fixture["progress"]["games"]["player"]["ratanie"]["levelStars"]==[5,0,0,3,0,0,0,0,0,4,4]
        page.set_viewport_size({"width":850,"height":430})
        child["profile"]=json.dumps({"displayName":"Skúšobný hráč","grade":"2"})
        page.reload()
        login()
        begin("Plus a mínus do 100",4,10,10,0.49)
        assert page.locator(".math-answer .digit-input").count()==3
        solve(100,100)
        assert fixture["progress"]["games"]["player"]["ratanie"]=={"bestStars":5,
          "levelStars":[5,0,0,3,0,0,0,0,0,5,4],"levelPlays":[7,2,0,5,0,0,0,0,0,1,3]}
        assert calls.count("cupilupiFamily:saveChildProgress")==2
        child["profile"]=json.dumps({"displayName":"Skúšobný hráč","grade":"1"})
        page.reload()
        login()
        assert page.get_by_role("button",name="Plus a mínus do 100",exact=True).count()==0
        page.get_by_role("button",name="Plus a mínus do 20",exact=True).click()
        level_one=page.get_by_role("button",name=re.compile(r"^Level 1(?: |$)"))
        assert "★★★★★" in level_one.inner_text()
        assert page.get_by_role("button",name=re.compile(r"^Level 2(?: |$)")).is_enabled()
        assert page.evaluate("rawLegacyRecord()")==seed and page.evaluate("legacyReads + legacyWrites")==0
        assert not blocked,blocked
        print("Original written math saved two separate grade windows, including 100 via the fitting three-digit keypad; after downgrade, the higher-grade data survived.")
        sys.exit(0)
    if levels:
        page.get_by_role("button",name="Cudzie slová",exact=True).click()
        assert page.get_by_role("button",name=re.compile(r"^Level 2(?: |$)")).is_disabled()
        page.get_by_role("button",name=re.compile(r"^Level 1(?: |$)")).click()
        words=["História","Chirurgia","Kino","Dinosaurus","Gitara","Cyrilika","detektív","Chiméra","Cynický","Disko"]
        signatures={re.sub(r"[iíyýIÍYÝ]","_",word):re.findall(r"[iíyýIÍYÝ]",word) for word in words}
        for step in range(len(words)):
            word=page.locator(".dopln-word")
            phrase=word.evaluate("el=>Array.from(el.children).map(node=>node.tagName==='SELECT'?'_':node.textContent).join('')")
            assert phrase in signatures,phrase
            slots=word.get_by_role("combobox")
            for index,letter in enumerate(signatures[phrase]): slots.nth(index).select_option(letter)
            if step<len(words)-1:
                page.get_by_role("button",name="Ďalej",exact=True).click()
        page.get_by_role("button",name="Skontrolovať",exact=True).click()
        page.get_by_role("heading",name="Koniec levelu!").wait_for()
        assert page.locator(".star-gold").count()==5
        page.get_by_role("button",name="Menu levelov",exact=True).click()
        assert page.get_by_role("button",name=re.compile(r"^Level 2(?: |$)")).is_enabled()
        page.get_by_role("button",name="Späť na hry",exact=True).click()
        page.get_by_role("button",name="Doplň i/y",exact=True).click()
        assert page.get_by_role("button",name=re.compile(r"^Level 2(?: |$)")).is_disabled()
        page.get_by_role("button",name=re.compile(r"^Level 1(?: |$)")).click()
        answers={**dict.fromkeys(["Ľal_a","H_stória","Ch_rurgia","K_no","C_trón","N_tra","Ž_rafa"],"i"),
                 **dict.fromkeys(["Ch_bný","T_mián","D_m"],"y")}
        for _ in range(10):
            word=page.locator(".prompt-words")
            current=word.inner_text()
            page.get_by_role("button",name=answers[current],exact=True).click()
            page.wait_for_function("()=>!document.querySelector('.prompt-words')||document.querySelector('.prompt-words').textContent.includes('_')")
        page.get_by_role("heading",name="Koniec hry!").wait_for()
        assert page.locator(".star-gold").count()==5
        page.get_by_role("button",name="Späť na hry",exact=True).click()
        page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
        recorded=fixture["progress"]["games"]["player"]
        assert recorded["cudzie"]=={"bestStars":5,"levelStars":[5]+archived[1:],"levelPlays":[7,2,1]}
        assert recorded["slovaYi"]["bestStars"]==5 and recorded["slovaYi"]["levelStars"][0]==5
        assert recorded["slovaYi"]["levelPlays"]==[9] and recorded["yi"]=={"bestStars":2,"levelPlays":[1]}
        assert calls.count("cupilupiFamily:saveChildProgress")==2
        page.reload()
        login()
        for name in ["Cudzie slová","Doplň i/y"]:
            page.get_by_role("button",name=name,exact=True).click()
            assert page.get_by_role("button",name=re.compile(r"^Level 2(?: |$)")).is_enabled()
            page.get_by_role("button",name="Späť na hry",exact=True).click()
        assert page.evaluate("rawLegacyRecord()")==seed and page.evaluate("legacyReads + legacyWrites")==0
        assert not blocked,blocked
        print("Both authored level games save five stars, preserve older history, and keep Level 2 unlocked after a new login.")
        sys.exit(0)
    if school:
        hardness={
            **dict.fromkeys("H CH K G D T N L".split(),"Tvrdá Y"),
            **dict.fromkeys("C Č Š Ž Ď Ť Ň Ľ J DZ DŽ".split(),"Mäkká I"),
            **dict.fromkeys("B M P R S V Z F".split(),"Obojaká"),
        }
        def complete_quiz(title,prior):
            page.get_by_role("button",name=title,exact=True).click()
            page.get_by_text(f"Najviac hviezd: {prior}/5 ★",exact=True).wait_for()
            prompt=page.locator(".cupi-school-quiz .prompt")
            seen=set()
            while not page.get_by_role("heading",name="Koniec hry!").is_visible():
                text=prompt.inner_text(timeout=1000)
                assert text not in seen, text
                seen.add(text)
                page.get_by_role("button",name=hardness[text],exact=True).click(timeout=2000)
                page.wait_for_function("prior=>document.querySelector('.cupi-school-quiz .prompt')?.textContent!==prior",arg=text)
            assert len(seen)>=17
            page.get_by_role("button",name="Späť na hry",exact=True).click()
            page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
        complete_quiz("Mäkké či tvrdé?",2)
        assert fixture["progress"]["games"]["player"]["obojake"]["bestStars"]==1
        complete_quiz("Mäkké, tvrdé, obojaké",1)
        assert fixture["revision"]==5 and calls.count("cupilupiFamily:saveChildProgress")==2
        assert fixture["progress"]["games"]=={"player":{"yi":{"bestStars":5,"levelPlays":[1]},"obojake":{"bestStars":5},
            "ratanie":{"bestStars":4}},"pyramid":{"masteredLevels":[1,2],"flowers":2}}
        page.reload()
        login()
        page.get_by_role("button",name="Mäkké či tvrdé?",exact=True).click()
        page.get_by_text("Najviac hviezd: 5/5 ★",exact=True).wait_for()
        assert page.evaluate("rawLegacyRecord()")==seed and page.evaluate("legacyReads + legacyWrites")==0
        assert not blocked,blocked
        print("Both original school quizzes save improved scores once; rerender/relogin reads the new score, child isolation preserves other checkpoints and legacy storage.")
        sys.exit(0)
    page.get_by_role("button",name="Čísielka",exact=True).click()
    page.get_by_role("button",name="0",exact=True).click(timeout=6000)
    page.get_by_role("button",name="Späť na hry",exact=True).click()
    page.get_by_role("button",name="Písmenká",exact=True).click()
    page.get_by_role("button",name="A",exact=True).click(timeout=6000)
    page.get_by_role("button",name="Späť na hry",exact=True).click()
    page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for(timeout=6000)
    assert fixture["revision"]==5,fixture
    assert fixture["progress"]["numbers"]=={"0":2,"5":3}
    assert fixture["progress"]["letters"]=={"upper":{"A":1},"lower":{}}
    assert fixture["progress"]["games"]["player"]["yi"]["bestStars"]==5
    assert page.evaluate("rawLegacyRecord()")==seed
    assert page.evaluate("legacyReads")==0
    assert page.evaluate("localStorage.length")==1
    assert page.evaluate("sessionStorage.length")==0
    page.reload()
    page.locator("#family-username").wait_for(timeout=6000)
    login()
    page.get_by_role("button",name="Čísielka",exact=True).click()
    page.get_by_role("button",name="0",exact=True).click(timeout=6000)
    page.get_by_role("button",name="Späť na hry",exact=True).click()
    page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for(timeout=6000)
    assert fixture["revision"]==6
    assert fixture["progress"]["numbers"]=={"0":3,"5":3}
    if "--math" in sys.argv:
        page.get_by_role("button",name="Plus a mínus",exact=True).click()
        for i in range(10):
            equation=page.get_by_role("heading",name=re.compile(r"^\d+ \+ \d+ = \?$")).inner_text()
            a,b=map(int,re.findall(r"\d+",equation))
            page.get_by_role("button",name=str(a+b),exact=True).click()
            page.get_by_role("button",name="Hotovo" if i==9 else "Ďalší príklad",exact=True).click()
        page.get_by_role("heading",name="Kolo je hotové!",exact=True).wait_for()
        page.get_by_role("button",name="Späť na hry",exact=True).click()
        assert fixture["progress"]["math"]["plus"]==10
        assert fixture["progress"]["math"]["consecutiveRounds"]==1
        assert int(fixture["progress"]["math"]["facts"],16).bit_count()==10
        page.get_by_role("button",name="Mini kvietky",exact=True).click()
        page.get_by_role("button",name="Zasadiť semienko",exact=True).click()
        for value,text in [("3","1 + 2 ="),("4","3 + 1 =")]:
            page.get_by_text(text,exact=True).wait_for()
            page.get_by_role("button",name=value,exact=True).click()
            page.get_by_role("button",name="Poliať",exact=True).click()
        page.get_by_text("Polievame!",exact=True).wait_for(timeout=7000)
        page.get_by_role("button",name="Späť na hry",exact=True).click()
        page.get_by_text("Čo si dnes zahráme?",exact=True).wait_for()
        assert fixture["progress"]["miniFlowers"]=={"flower":0,"round":0,"step":2,"planted":True}
        assert (int(fixture["progress"]["math"]["facts"],16)>>(3*4//2+2))&1
        assert page.evaluate("rawLegacyRecord()")==seed
        assert page.evaluate("legacyReads")==0
        print("Played a full math round and two garden steps with watering; saved combined evidence.")
    assert not blocked,blocked
    print("Played and saved real number/letter games, reloaded and resumed the same verified child; no legacy reads or writes.")
