import { useId, useRef, useState } from 'react';

// Only mount from the signed-in, matching-account backup panel, and only
// once the actual legacy pairing action and the destination are verified live.
export function CupiLupiPairing({ pair }) {
  const hint = useId();
  const running=useRef(false);
  const [open,setOpen]=useState(false);
  const [raw,setRaw]=useState('');
  const [state,setState]=useState('idle');
  if(typeof pair!=='function') return null;
  const code=raw.toUpperCase().replace(/[ -]/g,'');
  const valid=/^[2-9A-HJ-NP-Z]{8}$/.test(code);
  const pending=state==='pending';
  async function submit(event) {
    event.preventDefault();
    if(!valid || running.current) return;
    running.current=true;
    setState('pending');
    try {
      const result=await pair({code});
      setRaw('');
      const states={pending_parent_confirmation:'submitted',phone_not_ready:'phone_not_ready',
        wrong_account:'wrong_account',try_later:'try_later',code_inactive:'code_inactive',backup_not_found:'backup_not_found'};
      setState(states[result?.status]??'rejected');
    } catch {
      setRaw('');
      // After an uncertain network response, don't automatically send again.
      // Guardian can check the parent preview before requesting a fresh code.
      setState('unknown');
    } finally { running.current=false; }
  }
  return <section className="game-progress-transfer" aria-label="Prenos do CupiLupi">
    <button className="cloud-account-secondary" type="button" aria-expanded={open} disabled={pending}
      onClick={()=>{setOpen(!open);setRaw('');setState('idle');}}>Preniesť pokrok do CupiLupi</button>
    {open && state!=='submitted' && <form className="cloud-account-form" onSubmit={submit}>
      <p id={hint}>Zadaj jednorazový párovací kód. Pokrok v tejto hre zostane nezmenený.</p>
      <label>Párovací kód
        <input aria-describedby={hint} required autoCapitalize="characters" autoComplete="off"
          spellCheck={false} inputMode="text" maxLength={14} value={raw} disabled={pending}
          onChange={event=>{setRaw(event.target.value);setState('idle');}} />
      </label>
      <button type="submit" disabled={!valid || pending}>{pending?'Pripájam…':'Pripojiť zálohu'}</button>
    </form>}
    {open && state==='submitted' && <p role="status">Záloha je pripravená na kontrolu v rodičovskom profile CupiLupi. Pokrok ešte nebol prenesený.</p>}
    {open && state==='rejected' && <p role="alert">Kód sa nepodarilo použiť. Skontroluj ho alebo si v CupiLupi zobraz nový.</p>}
    {open && state==='phone_not_ready' && <p role="alert">Stará hra nerozpoznala prihlásený účet (P1).</p>}
    {open && state==='wrong_account' && <p role="alert">Tento skúšobný účet nie je určený na prenos (P2).</p>}
    {open && state==='try_later' && <p role="alert">Príliš veľa pokusov. Chvíľu počkaj (P3).</p>}
    {open && state==='code_inactive' && <p role="alert">Kód už nie je aktívny. V CupiLupi vytvor nový (P4).</p>}
    {open && state==='backup_not_found' && <p role="alert">Pre tento prehliadač sa nenašla uložená záloha (P5).</p>}
    {open && state==='unknown' && <p role="alert">Spojenie sa prerušilo. Skontroluj rodičovský profil v CupiLupi skôr, než použiješ nový kód.</p>}
  </section>;
}
