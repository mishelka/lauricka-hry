// Injected into the opted-in fixture's existing parent auth module.
// The ticket is entered explicitly, not read from a link or persisted.
function CupiTransferEnrollment({onBack,onSuccess}){
  const title=v.useRef(null),request=v.useRef(null);
  const [busy,setBusy]=v.useState(false),[warning,setWarning]=v.useState("");
  v.useEffect(()=>{title.current?.focus();return()=>request.current?.abort();},[]);
  async function submit(event){
    event.preventDefault();
    if(request.current)return;
    const form=event.currentTarget,values=new FormData(form);
    const ticket=String(values.get("transferTicket")??"").trim().toLowerCase();
    const password=String(values.get("newPassword")??"");
    if(!/^[a-f0-9]{64}$/.test(ticket)){setWarning("Skontroluj jednorazový kód. Má 64 znakov.");return;}
    if(password.length<12||password.length>128||password!==values.get("confirmPassword")){
      setWarning("Heslá sa musia zhodovať a mať 12 až 128 znakov.");return;
    }
    const controller=new AbortController();
    request.current=controller;form.reset();setBusy(true);setWarning("");
    try{
      const result=await fetch("/api/family/enroll-transfer",{method:"POST",cache:"no-store",signal:controller.signal,
        headers:{"Content-Type":"application/json"},body:JSON.stringify({ticket,password})});
      const data=await result.json().catch(()=>null);
      if(controller.signal.aborted)return;
      if(result.ok&&D(data?.account)&&data.account.role==="parent"){onSuccess(data.account);return;}
      setWarning(result.status===403?"Kód neplatí, vypršal alebo už bol použitý. Ak si prenos dokončila, prihlás sa e-mailom a novým heslom.":
        "Prenos sa nepodarilo potvrdiť. Skús sa najprv prihlásiť e-mailom a novým heslom.");
    }catch{
      if(!controller.signal.aborted)setWarning("Pripojenie sa prerušilo. Skús sa najprv prihlásiť e-mailom a novým heslom.");
    }finally{
      request.current=null;
      if(!controller.signal.aborted)setBusy(false);
    }
  }
  return r.jsx("main",{className:T.screen,children:r.jsxs(J,{className:T.card,children:[
    r.jsx("h1",{tabIndex:-1,ref:title,children:"Prenos rodičovského účtu"}),
    r.jsx("p",{children:"Zadaj jednorazový kód a nastav nové heslo. Existujúce profily sa pripoja k rodičovskému účtu."}),
    r.jsxs("form",{className:T.form,method:"post",onSubmit:submit,children:[
      r.jsx(CupiInput,{password:true,required:true,disabled:busy,id:"family-transfer-ticket",name:"transferTicket",label:"Jednorazový kód",
        maxLength:64,autoComplete:"off",spellCheck:false,autoCapitalize:"none"}),
      r.jsx(CupiInput,{password:true,required:true,disabled:busy,id:"family-transfer-password",name:"newPassword",label:"Nové heslo",
        minLength:12,maxLength:128,autoComplete:"new-password"}),
      r.jsx(CupiInput,{password:true,required:true,disabled:busy,id:"family-transfer-confirm",name:"confirmPassword",label:"Zopakuj nové heslo",
        minLength:12,maxLength:128,autoComplete:"new-password"}),
      warning&&r.jsx("p",{role:"alert",children:warning}),
      r.jsx(L,{type:"submit",disabled:busy,children:busy?"Pripájam profily…":"Pripojiť rodinu"}),
      r.jsx(L,{type:"button",variant:"quiet",disabled:busy,onClick:onBack,children:"Späť na prihlásenie"})
    ]})
  ]})});
}
