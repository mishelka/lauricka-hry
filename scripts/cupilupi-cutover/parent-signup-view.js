const signupProofPattern=/^[a-f0-9]{64}$/;
function takeSignupActivation(){
  const params=new URLSearchParams(location.hash.slice(1));
  if(!params.has("aktivacia"))return null;
  const values=params.getAll("aktivacia");
  history.replaceState(history.state,"","#potvrdenie-emailu");
  return values.length===1&&params.size===1&&signupProofPattern.test(values[0])?{proof:values[0]}:{proof:""};
}
async function signupRequest(kind,fields,signal){
  const res=await fetch("/api/family/"+kind,{
    method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},
    signal,body:JSON.stringify(fields),
  });
  return res.json().catch(()=>({}));
}
function CupiSignupShell(){
  const [state,setState]=v.useState(()=>{
    const entry=takeSignupActivation();
    return entry?{kind:entry.proof?"activate":"expired",...entry}:{kind:"login"};
  });
  // Only for the lifetime of this document. Do not copy this secret into the
  // same-origin storage the old game can read. A new tab/reload uses reauth.
  const browser=v.useRef(null);
  v.useLayoutEffect(()=>{
    const handle=()=>{
      const entry=takeSignupActivation();
      if(entry)setState({kind:entry.proof?"activate":"expired",...entry});
    };
    addEventListener("hashchange",handle);
    return()=>removeEventListener("hashchange",handle);
  },[]);
  const show=kind=>{
    if(kind==="login"||kind==="done")browser.current=null;
    history.replaceState(history.state,"",kind==="login"?"#prihlasenie":"#potvrdenie-emailu");
    setState({kind});
  };
  if(state.kind==="login")return r.jsx(ParentAccess,{parentOnly:true,initialReset:null,onSignup:()=>show("signup")});
  if(state.kind==="signup")return r.jsx(CupiSignupForm,{browser,onBack:()=>show("login"),onSent:()=>show("sent")});
  if(state.kind==="activate")return r.jsx(CupiSignupActivation,{entry:state,browser,
    onBack:()=>show("login"),onResend:()=>show("signup"),onComplete:()=>show("done")},state.proof);
  const notices={
    sent:["Skontroluj e-mail","Ak je registrácia možná, dostaneš odkaz na potvrdenie adresy. V tejto skúšobnej verzii sa skutočný e-mail neodosiela.","Vypýtať si nový odkaz","signup"],
    done:["E-mail je potvrdený","Teraz sa môžeš prihlásiť e-mailom a heslom, ktoré si zadala pri registrácii.","Prihlásiť sa","login"],
    expired:["Odkaz už nie je platný","Odkaz je neúplný. Skús požiadať o nový.","Vypýtať si nový odkaz","signup"],
  };
  const [title,description,button,target]=notices[state.kind];
  return r.jsx(ParentPasswordNotice,{title,description,button,onContinue:()=>show(target)},state.kind);
}
function CupiSignupForm({browser,onBack,onSent}){
  const heading=v.useRef(null),flight=v.useRef(null);
  const [busy,setBusy]=v.useState(false),[failure,setFailure]=v.useState("");
  v.useEffect(()=>{heading.current?.focus();return()=>flight.current?.abort();},[]);
  const submit=async e=>{
    e.preventDefault();if(flight.current)return;
    const form=e.currentTarget, values=new FormData(form);
    const email=String(values.get("email")??"").trim().toLowerCase();
    const password=String(values.get("password")??"");
    const confirm=String(values.get("confirm")??"");
    if(!/^cupilupi-signup-[a-z0-9-]{1,48}@example\.invalid$/.test(email)){
      setFailure("Táto skúšobná verzia prijíma iba testovacie e-mailové adresy.");return;
    }
    if(password!==confirm){setFailure("Heslá sa nezhodujú.");return;}
    if(password.length<12||password.length>128){setFailure("Heslo musí mať 12 až 128 znakov.");return;}
    const prior=browser.current;
    const secret=prior?.email===email&&Date.now()<prior.validUntil?prior.secret:
      Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
    const aborter=new AbortController();flight.current=aborter;
    for(const name of ["password","confirm"]){const field=form.elements.namedItem(name);if(field)field.value="";}
    browser.current={email,secret,validUntil:Date.now()+24*60*60_000};
    setBusy(true);setFailure("");
    try{
      const data=await signupRequest("begin-parent-signup",{email,password,browserSecret:secret},aborter.signal);
      if(!aborter.signal.aborted){
        if(data.status==="accepted")onSent();
        else setFailure("Registrácia sa nepodarila. Skús to znova.");
      }
    }catch{if(!aborter.signal.aborted)setFailure("Registrácia sa nepodarila. Skús to znova.");}
    finally{flight.current=null;if(!aborter.signal.aborted)setBusy(false);}
  };
  return r.jsx("main",{className:T.screen,children:r.jsxs(J,{className:T.card,children:[
    r.jsx("h2",{ref:heading,tabIndex:-1,children:"Vytvoriť rodičovský účet"}),
    r.jsx("p",{children:"Najprv si zvoľ e-mail a heslo. Odkaz v e-maile potom potvrdí tvoju adresu."}),
    r.jsxs("form",{className:T.form,autoComplete:"on",onSubmit:submit,"aria-busy":busy,children:[
      r.jsxs("label",{children:["E-mail rodiča",r.jsx(CupiInput,{name:"email",type:"email",autoComplete:"username",required:true,maxLength:254,
        defaultValue:browser.current?.email??"",disabled:busy})]}),
      r.jsx(CupiInput,{password:true,name:"password",label:"Heslo",autoComplete:"new-password",required:true,minLength:12,maxLength:128,disabled:busy}),
      r.jsx(CupiInput,{password:true,name:"confirm",label:"Zopakuj heslo",autoComplete:"new-password",required:true,minLength:12,maxLength:128,disabled:busy}),
      failure&&r.jsx("p",{role:"alert",children:failure}),
      r.jsx(L,{type:"submit",disabled:busy,children:busy?"Odosielam…":"Vytvoriť účet"}),
      r.jsx(L,{type:"button",variant:"quiet",disabled:busy,onClick:onBack,children:"Späť na prihlásenie"})
    ]})
  ]})});
}
function CupiSignupActivation({entry,browser,onBack,onResend,onComplete}){
  const heading=v.useRef(null),flight=v.useRef(null),started=v.useRef(false);
  const [phase,setPhase]=v.useState(browser.current&&browser.current.validUntil>Date.now()?"auto":"password");
  const [busy,setBusy]=v.useState(false),[failure,setFailure]=v.useState("");
  const go=async (fields,isAuto)=>{
    if(flight.current)return;
    const aborter=new AbortController();flight.current=aborter;setBusy(true);setFailure("");
    try{
      const data=await signupRequest("activate-parent-signup",{proof:entry.proof,...fields},aborter.signal);
      if(aborter.signal.aborted)return;
      if(data.status==="activated"){entry.proof="";onComplete();return;}
      if(isAuto)setPhase("password");
      else setFailure("Odkaz alebo heslo sa nepodarilo overiť. Skontroluj heslo alebo si vypýtaj nový odkaz.");
    }catch{
      if(!aborter.signal.aborted){
        if(isAuto)setPhase("password");
        setFailure("Potvrdenie sa nepodarilo. Skús to znova.");
      }
    }finally{flight.current=null;if(!aborter.signal.aborted)setBusy(false);}
  };
  v.useEffect(()=>{
    heading.current?.focus();
    if(phase!=="auto")return()=>flight.current?.abort();
    const activate=()=>{
      if(started.current||document.visibilityState!=="visible")return;
      started.current=true;
      void go({browserSecret:browser.current?.secret},true);
    };
    document.addEventListener("visibilitychange",activate);activate();
    return()=>{document.removeEventListener("visibilitychange",activate);flight.current?.abort();};
  },[phase]);
  const submit=e=>{
    e.preventDefault();
    const field=e.currentTarget.elements.namedItem("password");
    const password=field?.value??"";
    if(field)field.value="";
    if(password.length>=12&&password.length<=128)void go({password},false);
  };
  return r.jsx("main",{className:T.screen,children:r.jsxs(J,{className:T.card,children:[
    r.jsx("h2",{ref:heading,tabIndex:-1,children:"Potvrdiť e-mail"}),
    phase==="auto"?r.jsx("p",{role:"status",children:"Overujem odkaz…"}):r.jsxs("form",{className:T.form,onSubmit:submit,autoComplete:"on","aria-busy":busy,children:[
      r.jsx("p",{children:"Zadaj rovnaké heslo, aké si zvolila pri registrácii. Nové heslo netreba vytvárať."}),
      r.jsx(CupiInput,{password:true,name:"password",label:"Heslo rodiča",autoComplete:"current-password",required:true,minLength:12,maxLength:128,disabled:busy}),
      failure&&r.jsx("p",{role:"alert",children:failure}),
      r.jsx(L,{type:"submit",disabled:busy,children:busy?"Overujem…":"Potvrdiť adresu"}),
      failure&&r.jsx(L,{type:"button",variant:"quiet",onClick:()=>{entry.proof="";onResend();},children:"Vypýtať si nový odkaz"}),
      r.jsx(L,{type:"button",variant:"quiet",onClick:()=>{entry.proof="";onBack();},children:"Späť na prihlásenie"})
    ]})
  ]})});
}
