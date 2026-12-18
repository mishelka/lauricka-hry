import {useEffect,useRef,useState,type FormEvent,type InputHTMLAttributes} from "react";
import type {ChildProfileEdit,CupiChild} from "../convexTransport";
import type {NativeAuth} from "./nativeAuth";

type EditMode={kind:"add"}|{kind:"edit"|"pin";child:CupiChild};
const grades=[["preschool","Predškolák"],["1","1. ročník"],["2","2. ročník"],["3","3. ročník"]] as const;
const genders=[["unspecified","Nepoviem"],["girl","Dievča"],["boy","Chlapec"]] as const;
function readProfile(child?:CupiChild):Partial<ChildProfileEdit&{name:string}>{
  try{return child?JSON.parse(child.profile)??{}:{};}catch{return {};}
}
const nameOf=(child:CupiChild)=>{const p=readProfile(child);return p.displayName??p.name??"Detský profil";};
function Secret({label,...p}:InputHTMLAttributes<HTMLInputElement>&{label:string}){
  const [visible,toggle]=useState(false);
  return <label>{label}<input {...p} type={visible?"text":"password"}/>
    <button className="quiet secret-toggle" type="button" aria-pressed={visible} onClick={()=>toggle(!visible)}>
      {visible?"Skryť":"Zobraziť"} {label.toLowerCase()}
    </button>
  </label>;
}
function formBirthDate(fields:FormData):string|null|undefined{
  const parts=["year","month","day"].map(k=>String(fields.get(k)??""));
  if(parts.every(v=>v===""))return null;
  if(parts.some(v=>!v))return undefined;
  const [year,month,day]=parts;
  const iso=year+"-"+month.padStart(2,"0")+"-"+day.padStart(2,"0");
  const parsed=new Date(iso+"T00:00:00Z");
  return Number.isFinite(parsed.valueOf())&&parsed.toISOString().slice(0,10)===iso&&iso<=new Date().toISOString().slice(0,10)?iso:undefined;
}
const errorText=(status:string)=>({
  password:"Rodičovské heslo nesedí.",rate:"Priveľa pokusov. Počkaj chvíľu a skús to znova.",
  invalid:"Skontroluj meno, dátum a ročník.",limit:"Dosiahol sa limit 12 detských profilov.",
  unavailable:"Táto funkcia zatiaľ nie je dostupná.",forbidden:"Prístup sa nepodarilo overiť. Prihlás sa znova.",
}[status]??"Zmenu sa nepodarilo potvrdiť. Skús to znova.");

export function NativeParentProfile({api,email,onLogout}:{api:NativeAuth;email:string;onLogout:()=>Promise<void>}){
  const [roster,setRoster]=useState<CupiChild[]|null>(null),[readError,setReadError]=useState(false);
  const [mode,setMode]=useState<EditMode|null>(null),[notice,setNotice]=useState("");
  const [attempt,retry]=useState(0);
  const opener=useRef<HTMLButtonElement|null>(null);
  useEffect(()=>{
    let live=true;setReadError(false);
    void api.children().then(c=>{if(live)setRoster(c);}).catch(()=>{if(live)setReadError(true);});
    return()=>{live=false;};
  },[api,attempt]);
  const open=(edit:EditMode,element:HTMLButtonElement)=>{opener.current=element;setNotice("");setMode(edit);};
  const close=()=>{setMode(null);requestAnimationFrame(()=>opener.current?.isConnected&&opener.current?.focus());};
  const saved=(next:CupiChild[],message:string)=>{setRoster(next);setNotice(message);close();};
  return <section className="native-parent" aria-label="Moje deti">
    <h2>Moje deti</h2>
    {readError&&<><p role="alert">Profily sa nepodarilo načítať.</p><button className="quiet" type="button" onClick={()=>retry(i=>i+1)}>Načítať znova</button></>}
    {!readError&&roster===null&&<p role="status">Načítavam profily…</p>}
    {roster?.length?<ul className="native-child-cards">{roster.map(c=>{
      const profile=readProfile(c);
      const dob=profile.dateOfBirth?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      return <li key={c.id} aria-label={nameOf(c)}>
        <h3>{nameOf(c)}</h3>
        <p>{grades.find(([code])=>code===profile.grade)?.[1]??"Ročník nenastavený"}{dob&&<> · {Number(dob[3])}. {Number(dob[2])}. {dob[1]}</>}</p>
        <p>{c.pinUsername?<>Prihlasovacie meno: <strong>{c.pinUsername}</strong></>:"PIN nie je nastavený."}</p>
        {!mode&&<div className="native-parent-actions">
          <button type="button" className="quiet" onClick={e=>open({kind:"edit",child:c},e.currentTarget)}>Upraviť profil</button>
          {!c.pinUsername&&<button type="button" className="quiet" onClick={e=>open({kind:"pin",child:c},e.currentTarget)}>Nastaviť PIN</button>}
        </div>}
      </li>;
    })}</ul>:roster&&<p>K tomuto účtu zatiaľ nie je pripojený žiadny detský profil.</p>}
    {!mode&&roster&&<button type="button" onClick={e=>open({kind:"add"},e.currentTarget)}>Pridať dieťa</button>}
    {mode&&<EditChild api={api} email={email} mode={mode} close={close} saved={saved}/>}
    {notice&&<p role="status">{notice}</p>}
    {!mode&&<button className="quiet" type="button" onClick={()=>void onLogout()}>Odhlásiť sa</button>}
  </section>;
}
function EditChild({api,email,mode,close,saved}:{api:NativeAuth;email:string;mode:EditMode;close:()=>void;saved:(children:CupiChild[],message:string)=>void}){
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const inflight=useRef(false),requestId=useRef(""),heading=useRef<HTMLHeadingElement>(null),active=useRef(true);
  const id=useRef("native-profile-edit");
  const prior=readProfile(mode.kind==="add"?undefined:mode.child);
  const [year="",month="",day=""]=(prior.dateOfBirth??"").split("-");
  const title=mode.kind==="add"?"Pridať dieťa":mode.kind==="edit"?"Upraviť profil dieťaťa":"Nastaviť PIN";
  useEffect(()=>{active.current=true;heading.current?.focus();return()=>{active.current=false;};},[]);
  const submit=async(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();if(inflight.current)return;
    const form=e.currentTarget,fields=new FormData(form);
    const guardianPassword=String(fields.get("guardianPassword")??"");
    const pin=String(fields.get("pin")??""),confirmation=String(fields.get("confirmPin")??"");
    const login=String(fields.get("login")??"").trim().toLowerCase();
    const displayName=String(fields.get("displayName")??"").trim(),dateOfBirth=formBirthDate(fields);
    const grade=grades.find(([v])=>v===fields.get("grade"))?.[0],gender=genders.find(([v])=>v===fields.get("gender"))?.[0];
    for(const key of ["guardianPassword","pin","confirmPin"]){
      const f=form.elements.namedItem(key);if(f instanceof HTMLInputElement)f.value="";
    }
    if(mode.kind==="pin"&&(!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(login)||!/^[0-9]{4}$/.test(pin)||pin!==confirmation)){
      setError("Skontroluj prihlasovacie meno a zhodu štvormiestneho PIN-u.");return;
    }
    if(mode.kind!=="pin"&&(!displayName||dateOfBirth===undefined||!grade||!gender)){
      setError("Skontroluj meno, ročník a dátum. Dátum môže ostať prázdny.");return;
    }
    inflight.current=true;setBusy(true);setError("");
    try{
      if(mode.kind==="pin"){
        const answer=await api.setChildPin({childId:mode.child.id,login,pin,guardianPassword});
        if(answer.status!=="saved"){
          if(active.current)setError(answer.userError.error==="CHILD_LOGIN_ALREADY_BOUND"?
            "Toto prihlasovacie meno už existuje alebo má profil nastavený PIN. Obnov zoznam detí a skontroluj ho.":
            "PIN sa neuložil. Skontroluj PIN a rodičovské heslo.");
          return;
        }
      }else if(grade&&gender&&dateOfBirth!==undefined){
        const values={displayName,dateOfBirth,grade,gender,guardianPassword};
        if(mode.kind==="add"){
          requestId.current||=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
          const answer=await api.addChild({...values,requestId:requestId.current});
          if(!("childId" in answer)){if(active.current)setError(errorText(answer.status));return;}
        }else{
          const answer=await api.updateChild({...values,childId:mode.child.id});
          if(answer.status!=="saved"){if(active.current)setError(errorText(answer.status));return;}
        }
      }
      const updated=await api.children();
      if(active.current)saved(updated,mode.kind==="add"?"Profil je vytvorený. Prihlasovacie meno a PIN nastavíš zvlášť.":mode.kind==="pin"?"PIN bol uložený.":"Profil dieťaťa bol uložený.");
    }catch{if(active.current)setError(mode.kind==="add"?
      "Vytvorenie sa nepodarilo potvrdiť. Pri opakovaní tu nevznikne kópia.":"Zmenu sa nepodarilo potvrdiť. Obnov zoznam detí.");}
    finally{inflight.current=false;if(active.current)setBusy(false);}
  };
  return <form onSubmit={submit} className="native-edit-child" aria-labelledby={id.current} aria-busy={busy}>
    <h3 id={id.current} ref={heading} tabIndex={-1}>{title}</h3>
    {mode.kind==="pin"?<>
      <p>Prístup pre {nameOf(mode.child)}.</p>
      <label>Prihlasovacie meno dieťaťa<input name="login" required minLength={3} maxLength={32}
        autoComplete="section-child username" autoCapitalize="none" spellCheck={false} disabled={busy}/></label>
      <Secret label="PIN dieťaťa" name="pin" inputMode="numeric" pattern="[0-9]{4}" required maxLength={4} autoComplete="section-child new-password" disabled={busy}/>
      <Secret label="Zopakuj PIN" name="confirmPin" inputMode="numeric" pattern="[0-9]{4}" required maxLength={4} autoComplete="section-child new-password" disabled={busy}/>
    </>:<>
      <label>Meno alebo prezývka<input name="displayName" required maxLength={24} autoComplete="section-child nickname"
        defaultValue={prior.displayName??prior.name??""} disabled={busy}/></label>
      <label>Ročník<select name="grade" required defaultValue={prior.grade??""} disabled={busy}>
        <option value="" disabled>Vyber ročník</option>{grades.map(([v,label])=><option key={v} value={v}>{label}</option>)}
      </select></label>
      <fieldset className="native-birthday"><legend>Dátum narodenia (nepovinné)</legend>
        <div><label>Deň<select name="day" defaultValue={day?String(Number(day)):""} disabled={busy}>
          <option value="">–</option>{Array.from({length:31},(_,i)=><option key={i+1}>{i+1}</option>)}
        </select></label>
        <label>Mesiac<select name="month" defaultValue={month?String(Number(month)):""} disabled={busy}>
          <option value="">–</option>{Array.from({length:12},(_,i)=><option key={i+1}>{i+1}</option>)}
        </select></label>
        <label>Rok<select name="year" defaultValue={year} disabled={busy}>
          <option value="">–</option>{Array.from({length:new Date().getFullYear()-1899},(_,i)=>new Date().getFullYear()-i).map(y=><option key={y}>{y}</option>)}
        </select></label></div>
      </fieldset>
      <label>Pohlavie (nepovinné)<select name="gender" defaultValue={prior.gender??"unspecified"} disabled={busy}>
        {genders.map(([v,label])=><option key={v} value={v}>{label}</option>)}
      </select></label>
    </>}
    <input type="hidden" name="guardianUsername" value={email} autoComplete="section-parent username"/>
    <Secret label="Rodičovské heslo" name="guardianPassword" required minLength={12} maxLength={128}
      autoComplete="section-parent current-password" disabled={busy}/>
    {error&&<p role="alert" className="error">{error}</p>}
    <button type="submit" disabled={busy}>{busy?"Ukladám…":mode.kind==="add"?"Vytvoriť profil":mode.kind==="pin"?"Uložiť PIN":"Uložiť zmeny"}</button>
    <button className="quiet" type="button" disabled={busy} onClick={close}>Zrušiť</button>
  </form>;
}
