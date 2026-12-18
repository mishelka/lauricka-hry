import {createRoot} from "react-dom/client";
import {useEffect,useRef,useState,type FormEvent,type InputHTMLAttributes} from "react";
import {beginsPreviewEmail,hexProof,makeNativePreviewAuth,type NativeAuth} from "./nativeAuth";
import type {CupiChild,CupiSession} from "../convexTransport";
import "./nativeRoot.css";
import {activationBrand} from "../../../../convex/cupilupiActivationBrand";

type Session=NonNullable<CupiSession>;
type Screen="login"|"signup"|"sent"|"activate"|"expired"|"done";
function takeActivation():{proof:string}|null{
  const args=new URLSearchParams(location.hash.slice(1));
  if(!args.has("aktivacia"))return null;
  history.replaceState(history.state,"","#potvrdenie-emailu");
  const values=args.getAll("aktivacia");
  return {proof:values.length===1&&args.size===1&&hexProof.test(values[0])?values[0]:""};
}
function Secret({label,...props}:InputHTMLAttributes<HTMLInputElement>&{label:string}) {
  const [shown,toggle]=useState(false);
  return <label>{label}<input {...props} type={shown?"text":"password"}/>
    <button className="quiet secret-toggle" type="button" aria-pressed={shown} onClick={()=>toggle(!shown)}>
      {shown?"Skryť":"Zobraziť"} {label.toLowerCase()}
    </button>
  </label>;
}
function labelOf(raw:string) {
  try{const p=JSON.parse(raw);return typeof p?.displayName==="string"?p.displayName:typeof p?.name==="string"?p.name:"Detský profil";}
  catch{return "Detský profil";}
}
function ParentRoster({api}:{api:NativeAuth}) {
  const [roster,setRoster]=useState<CupiChild[]|null>(null),[failed,setFailed]=useState(false);
  useEffect(()=>{
    let live=true;void api.children().then(c=>{if(live)setRoster(c);}).catch(()=>{if(live)setFailed(true);});
    return()=>{live=false;};
  },[api]);
  return <><h2>Moje deti</h2>{failed?<p role="alert">Profily sa nepodarilo načítať.</p>:roster===null?<p role="status">Načítavam profily…</p>:
    roster.length?<ul>{roster.map(c=><li key={c.id}><strong>{labelOf(c.profile)}</strong> {c.pinUsername?"· PIN nastavený":""}</li>)}</ul>:
    <p>K tomuto účtu zatiaľ nie je pripojený žiadny detský profil.</p>}</>;
}
function ChildHome({api,account}:{api:NativeAuth;account:Extract<Session,{role:"child"}>}) {
  const [state,setState]=useState<"reading"|"ready"|"failed">("reading");
  useEffect(()=>{
    let live=true;void api.ownProgress().then(p=>{if(live)setState(p?"ready":"failed");}).catch(()=>{if(live)setState("failed");});
    return()=>{live=false;};
  },[api,account.childId]);
  return <><h2>{labelOf(account.profile)}</h2><p role={state==="failed"?"alert":"status"}>
    {state==="reading"?"Načítavam tvoj pokrok…":state==="failed"?"Pokrok sa nepodarilo načítať.":"Pokrok je načítaný. Hry v tejto skúšobnej zostave zatiaľ nie sú zapojené."}
  </p></>;
}
function Root({api,first}:{api:NativeAuth;first:{proof:string}|null}){
  const [screen,setScreen]=useState<Screen>(first?(first.proof?"activate":"expired"):"login");
  const [account,setAccount]=useState<Session|null>(null);
  const [role,setRole]=useState<Session["role"]>("parent");
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const heading=useRef<HTMLHeadingElement>(null),token=useRef(first?.proof??"");
  const browser=useRef<{email:string;proof:string}|null>(null),running=useRef(false),attempt=useRef(0);
  const titles={login:"Prihlásenie do CupiLupi",signup:"Vytvoriť rodičovský účet",sent:"Skontroluj e-mail",
    activate:"Potvrdiť e-mail",expired:"Odkaz už nie je platný",done:"E-mail je potvrdený"};
  const clear=()=>{token.current="";browser.current=null;};
  const go=(next:Screen)=>{
    attempt.current++;setError("");setScreen(next);
    if(next==="login"||next==="done")clear();
    history.replaceState(history.state,"",next==="login"?"#prihlasenie":"#potvrdenie-emailu");
  };
  async function activate({password,browserSecret}:{password?:string;browserSecret?:string}){
    if(running.current||!hexProof.test(token.current))return;
    running.current=true;const observed=attempt.current;setBusy(true);setError("");
    try{
      const passed=await api.activate(token.current,{...(password?{password}:{}),...(browserSecret?{browserSecret}:{})});
      if(observed===attempt.current){
        if(passed)go("done");
        else if(password)setError("Odkaz alebo heslo sa nepodarilo overiť. Skontroluj heslo alebo si vypýtaj nový odkaz.");
      }
    }catch{if(observed===attempt.current)setError("Potvrdenie sa nepodarilo. Skús to znova.");}
    finally{running.current=false;setBusy(false);}
  }
  useEffect(()=>{
    const listener=()=>{
      const next=takeActivation();
      if(!next)return;
      token.current=next.proof;go(next.proof?"activate":"expired");
      if(next.proof&&browser.current?.proof&&document.visibilityState==="visible")
        void activate({browserSecret:browser.current.proof});
    };
    addEventListener("hashchange",listener);
    return()=>removeEventListener("hashchange",listener);
  },[api]);
  useEffect(()=>{heading.current?.focus();},[screen,account?.id]);

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(running.current)return;
    const form=event.currentTarget,data=new FormData(form);
    const secret=String(data.get("secret")??"");
    const repeated=String(data.get("confirm")??"");
    for(const key of ["secret","confirm"]){
      const f=form.elements.namedItem(key);
      if(f instanceof HTMLInputElement)f.value="";
    }
    if(screen==="activate"){await activate({password:secret});return;}
    const raw=String(data.get("identifier")??"").trim().toLowerCase();
    if(screen==="signup"){
      if(!beginsPreviewEmail.test(raw)){setError("Zadaj rezervovanú testovaciu adresu.");return;}
      if(secret!==repeated){setError("Heslá sa nezhodujú.");return;}
    }
    running.current=true;setBusy(true);setError("");const observed=attempt.current;
    try{
      if(screen==="signup"){
        const secretForBrowser=browser.current?.email===raw?browser.current.proof:
          Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
        browser.current={email:raw,proof:secretForBrowser};
        const ok=await api.signup(raw,secret,secretForBrowser);
        if(observed===attempt.current){if(ok)go("sent");else setError("Registráciu sa nepodarilo pripraviť.");}
      }else{
        const result=await api.login(raw,secret,role);
        if(observed!==attempt.current){if(result)await api.logout();return;}
        if(!result){setError(role==="child"?"Meno alebo PIN nesedí.":"E-mail alebo heslo nesedí.");return;}
        clear();setAccount(result);
      }
    }catch{if(observed===attempt.current)setError("Pripojenie sa nepodarilo. Skús to znova.");}
    finally{running.current=false;setBusy(false);}
  }
  const logout=async()=>{
    if(busy)return;
    setBusy(true);setError("");
    let failed=false;try{await api.logout();}catch{failed=true;}
    finally{setAccount(null);go("login");setBusy(false);if(failed)setError("Spojenie sa prerušilo. Zopakuj prihlásenie v novom okne.");}
  };
  return <main className="cupi-native"><section className="cupi-card" aria-labelledby="root-heading">
    <img className="cupi-brand" src={"data:image/png;base64,"+activationBrand.base64} alt="CupiLupi" width={164} height={48}/>
    <p className="preview-label">Skúšobná verzia · iba testovacie účty</p>
    <h1 id="root-heading" ref={heading} tabIndex={-1}>{account?(account.role==="parent"?"Rodičovský profil":"Hry"):titles[screen]}</h1>
    {account?(<>
      {account.role==="parent"?<ParentRoster api={api}/>:<ChildHome api={api} account={account}/>}
      <button className="quiet" type="button" disabled={busy} onClick={()=>void logout()}>Odhlásiť sa</button>
    </>):<>
      {screen==="login"&&<fieldset className="roles"><legend>Kto sa prihlasuje?</legend>
        <label><input type="radio" name="role" checked={role==="parent"} onChange={()=>{setRole("parent");setError("");}} disabled={busy}/>Rodič</label>
        <label><input type="radio" name="role" checked={role==="child"} onChange={()=>{setRole("child");setError("");}} disabled={busy}/>Dieťa</label>
      </fieldset>}
      {(["login","signup","activate"] as Screen[]).includes(screen)&&
      <form key={screen+"-"+role} onSubmit={submit} aria-busy={busy}>
        {screen!=="activate"&&<label>{screen==="signup"||role==="parent"?"E-mail rodiča":"Prihlasovacie meno dieťaťa"}
          <input required name="identifier" type={screen==="signup"||role==="parent"?"email":"text"}
            maxLength={254} autoComplete="username" autoCapitalize="none" spellCheck={false} disabled={busy} /></label>}
        {screen==="activate"&&<p>Zadaj pôvodné heslo z registrácie, nie nové.</p>}
        <Secret name="secret" label={screen==="login"&&role==="child"?"PIN":"Heslo"}
          autoComplete={screen==="signup"?"new-password":"current-password"}
          inputMode={screen==="login"&&role==="child"?"numeric":undefined}
          pattern={screen==="login"&&role==="child"?"[0-9]{4}":undefined}
          minLength={screen==="login"&&role==="child"?4:12} maxLength={screen==="login"&&role==="child"?4:128}
          required disabled={busy}/>
        {screen==="signup"&&<Secret name="confirm" label="Zopakuj heslo" minLength={12} maxLength={128}
          autoComplete="new-password" required disabled={busy}/>}
        <button type="submit" disabled={busy}>{busy?"Overujem…":screen==="activate"?"Potvrdiť adresu":screen==="signup"?"Vytvoriť účet":"Prihlásiť sa"}</button>
      </form>}
      {screen==="sent"&&<p>Vo vydanej verzii dostaneš odkaz na potvrdenie adresy. V tejto skúške neposielame skutočný e-mail.</p>}
      {screen==="done"&&<p>Prihlás sa e-mailom a heslom z registrácie.</p>}
      {screen==="expired"&&<p>Vyžiadaj si nový odkaz.</p>}
      {screen==="login"?<button className="quiet" type="button" disabled={busy} onClick={()=>go("signup")}>Vytvoriť rodičovský účet</button>:
        <button className="quiet" type="button" disabled={busy} onClick={()=>go("login")}>Späť na prihlásenie</button>}
    </>}
    {error&&<p className="error" role="alert">{error}</p>}
  </section></main>;
}
const host=document.getElementById("root");
if(host){
  const first=takeActivation(); // Remove the token before constructing the client.
  const source=document.querySelector<HTMLMetaElement>('meta[name="cupilupi-native-preview-url"]')?.content;
  try{createRoot(host).render(<Root first={first} api={makeNativePreviewAuth(source??"")}/>);}
  catch{host.textContent="Skúšobné CupiLupi nie je pripojené. Hlavná hra sa nezmenila.";}
}
