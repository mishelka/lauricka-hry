function AddChildForm({email,onCreated,onCancel}) {
  const [busy,setBusy]=v.useState(false),[error,setError]=v.useState("");
  const [birth,setBirth]=v.useState(()=>splitDate("")),[birthError,setBirthError]=v.useState(false);
  const title=v.useRef(null),flight=v.useRef(null),requestId=v.useRef(null);
  const titleId=v.useId(),hintId=v.useId(),birthErrorId=v.useId();
  v.useEffect(()=>{title.current?.focus();return()=>flight.current?.abort();},[]);
  const submit=async event=>{
    event.preventDefault();
    if(flight.current)return;
    const form=event.currentTarget, values=new FormData(form),dateOfBirth=optionalBirthDate(birth);
    if(dateOfBirth===undefined){
      setError("");setBirthError(true);form.querySelector('.cupi-date-fields :is(select,button)')?.focus();return;
    }
    const displayName=String(values.get("displayName")??"").trim();
    if(!displayName){setError("Zadaj meno alebo prezývku dieťaťa.");form.elements.namedItem("displayName")?.focus();return;}
    requestId.current??=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
    const body=JSON.stringify({displayName,dateOfBirth,grade:String(values.get("grade")??""),
      gender:String(values.get("gender")??"unspecified"),requestId:requestId.current,parentPassword:String(values.get("parentPassword")??"")});
    const password=form.elements.namedItem("parentPassword");
    if(password)password.value="";
    const aborter=new AbortController();flight.current=aborter;setBusy(true);setError("");
    try{
      const response=await fetch("/api/family/parent-profile",{method:"POST",cache:"no-store",
        headers:{"Content-Type":"application/json"},body,signal:aborter.signal});
      const data=await response.json().catch(()=>null);
      if(aborter.signal.aborted)return;
      if(response.ok&&typeof data?.child?.key==="string"){onCreated(data.child);return;}
      const messages={incorrect_parent_password:"Heslo rodiča nie je správne.",rate_limited:"Priveľa pokusov. Počkaj chvíľu a skús to znova.",
        child_limit:"Dosiahol sa limit 12 detských profilov.",invalid_child_details:"Skontroluj meno, ročník a dátum narodenia.",
        forbidden:"Relácia už nie je dostupná. Prihlás sa znova.",feature_unavailable:"Pridávanie detí teraz nie je dostupné."};
      setError(messages[data?.error]??"Vytvorenie sa nepodarilo potvrdiť. Môžeš skúsiť znovu bez vytvorenia kópie.");
      if(data?.error==="incorrect_parent_password")requestAnimationFrame(()=>password?.focus());
    }catch{if(!aborter.signal.aborted)setError("Vytvorenie sa nepodarilo potvrdiť. Môžeš skúsiť znovu bez vytvorenia kópie.");}
    finally{flight.current=null;if(!aborter.signal.aborted)setBusy(false);}
  };
  return r.jsxs("form",{className:"cupi-parent-add-child cupi-add-child-profile "+T.form,onSubmit:submit,autoComplete:"on",
    "aria-labelledby":titleId,"aria-describedby":hintId,"aria-busy":busy,children:[
    r.jsx("h3",{id:titleId,ref:title,tabIndex:-1,children:"Pridať dieťa"}),
    r.jsx("p",{id:hintId,children:"Vytvoríš nový profil. Prihlasovacie meno a PIN potom nastavíš v Správe prístupov."}),
    r.jsx("input",{type:"hidden",name:"reauthUsername",value:email,autoComplete:"section-parent username"}),
    r.jsx(CupiInput,{password:true,required:true,id:"add-child-parent-password",name:"parentPassword",label:"Heslo rodiča",
      autoComplete:"section-parent current-password",minLength:12,maxLength:128,disabled:busy}),
    r.jsxs("label",{children:["Meno alebo prezývka",r.jsx(CupiInput,{required:true,name:"displayName",maxLength:24,
      autoComplete:"section-child nickname",disabled:busy})]}),
    r.jsxs("label",{children:["Ročník",r.jsxs("select",{required:true,name:"grade",defaultValue:"",disabled:busy,children:[
      r.jsx("option",{value:"",disabled:true,children:"Vyber ročník"}),
      ...childGrades.map(([value,label])=>r.jsx("option",{value,children:label},value))
    ]})]}),
    r.jsx("div",{className:"_form_1bgxe_28",children:r.jsx(BirthDateSelectors,{value:birth,invalid:birthError,errorId:birthErrorId,
      legend:"Dátum narodenia (nepovinné)",disabled:busy,onChange:(part,value)=>{setBirth(v=>({...v,[part]:value}));setBirthError(false);}})}),
    birthError&&r.jsx("p",{id:birthErrorId,role:"alert",children:"Vyber platný deň, mesiac a rok alebo nechaj všetky tri polia prázdne."}),
    r.jsxs("label",{children:["Pohlavie (nepovinné)",r.jsxs("select",{name:"gender",defaultValue:"unspecified",disabled:busy,children:[
      r.jsx("option",{value:"unspecified",children:"Nepoviem"}),r.jsx("option",{value:"girl",children:"Dievča"}),
      r.jsx("option",{value:"boy",children:"Chlapec"})]})]}),
    error&&r.jsx("p",{role:"alert",children:error}),
    r.jsxs("div",{className:"cupi-parent-form-actions",children:[
      r.jsx(L,{type:"submit",disabled:busy,children:busy?"Vytváram profil…":"Vytvoriť profil"}),
      r.jsx(L,{type:"button",variant:"quiet",disabled:busy,onClick:onCancel,children:"Zrušiť"})
    ]})
  ]});
}
