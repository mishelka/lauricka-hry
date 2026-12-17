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
levels="--levels" in sys.argv
school=levels or "--school" in sys.argv
fixture={"revision":3,"progress":{"version":1,"numbers":{"0":1,"5":3},"letters":{"upper":{},"lower":{}},
    "math":{"plus":0,"minus":0,"consecutiveRounds":0,"minusUnlocked":False},
    "miniFlowers":None,"recentGames":[],"games":{"player":{"yi":{"bestStars":5}}}}}
if school:
    fixture["progress"]["games"]={"player":{"yi":{"bestStars":2,"levelPlays":[1]},"obojake":{"bestStars":1},
      "ratanie":{"bestStars":4}},"pyramid":{"masteredLevels":[1,2],"flowers":2}}
if levels:
    archived=[2]+[0]*27+[4]
    fixture["progress"]["games"]["player"].update({"cudzie":{"bestStars":4,"levelStars":archived,"levelPlays":[7,2,1]},
        "slovaYi":{"bestStars":3,"levelStars":[3],"levelPlays":[9]}})
calls=[]
blocked=[]
def b64(obj):
    return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")
access=b64({"alg":"none"})+"."+b64({"sub":"fixture-child","exp":int(time.time())+360})+".fixture"
child={"role":"child","id":"fixture-child","childId":child_id,
       "profile":json.dumps({"displayName":"Skúšobný hráč","grade":"3" if school else "preschool"}),"settings":None}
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
    if school and url.hostname=="dse097yy69ach.cloudfront.net" and r.request.resource_type=="media":
        return r.fulfill(status=200,content_type="audio/wav",body=b"")
    blocked.append(url.netloc+url.path)
    return r.fulfill(status=404,body="")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=browser_path,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":810,"height":709})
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
      if({str(school).lower()}){{
        const timeout=window.setTimeout;
        window.setTimeout=(callback,ms,...args)=>timeout(callback,(ms===2500||ms===1200)?70:ms,...args);
      }}
      Math.random=()=>0;
      HTMLMediaElement.prototype.play=function(){{setTimeout(()=>this.dispatchEvent(new Event("ended")),30);return Promise.resolve();}};
      HTMLMediaElement.prototype.pause=function(){{}};
    }}''')
    def login():
        page.locator("#family-username").fill("test-hrac")
        page.locator("#family-password").fill("5834")
        page.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        try: page.get_by_role("button",name="Mäkké či tvrdé?" if school else "Čísielka",exact=True).wait_for(timeout=6000)
        except Exception: print(page.locator("body").inner_text(), "blocked:",blocked,"calls:",calls);raise
    page.goto("https://"+app_host+project)
    login()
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
