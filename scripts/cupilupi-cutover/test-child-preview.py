"""Play the two real game components against synthetic Convex HTTP; no server."""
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
fixture={"revision":3,"progress":{"version":1,"numbers":{"0":1,"5":3},"letters":{"upper":{},"lower":{}},
    "math":{"plus":0,"minus":0,"consecutiveRounds":0,"minusUnlocked":False},
    "miniFlowers":None,"recentGames":[],"games":{"player":{"yi":{"bestStars":5}}}}}
calls=[]
blocked=[]
def b64(obj):
    return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")
access=b64({"alg":"none"})+"."+b64({"sub":"fixture-child","exp":int(time.time())+360})+".fixture"
child={"role":"child","id":"fixture-child","childId":child_id,
       "profile":json.dumps({"displayName":"Skúšobný hráč","grade":"preschool"}),"settings":None}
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
    blocked.append(url.netloc+url.path)
    return r.fulfill(status=404,body="")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=browser_path,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":810,"height":709})
    page.route("**/*",request)
    page.on("pageerror",lambda e: print("BROWSER:",str(e)))
    page.on("console",lambda e: print(e.text) if e.type=="error" else None)
    page.add_init_script(f'''if(location.hostname==="{app_host}"){{
      const get=Storage.prototype.getItem;
      if(!get.call(localStorage,"laurickaPlayerV1"))localStorage.setItem("laurickaPlayerV1",{json.dumps(seed)});
      window.rawLegacyRecord=()=>get.call(localStorage,"laurickaPlayerV1");
      window.legacyReads=0;
      Storage.prototype.getItem=function(key){{if(key==="laurickaPlayerV1")window.legacyReads++;return get.call(this,key);}};
      Math.random=()=>0;
      HTMLMediaElement.prototype.play=function(){{setTimeout(()=>this.dispatchEvent(new Event("ended")),30);return Promise.resolve();}};
      HTMLMediaElement.prototype.pause=function(){{}};
    }}''')
    def login():
        page.locator("#family-username").fill("test-hrac")
        page.locator("#family-password").fill("5834")
        page.get_by_role("button",name="Prihlásiť sa",exact=True).click()
        try: page.get_by_role("button",name="Čísielka",exact=True).wait_for(timeout=6000)
        except Exception: print(page.locator("body").inner_text(), "blocked:",blocked,"calls:",calls);raise
    page.goto("https://"+app_host+project)
    login()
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
