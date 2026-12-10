import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useCloudAccount } from '../account/CloudAccount';
import { GAME_STORAGE_EVENT } from '../utils/gameStorage';
import { saveParentDraft } from './parentDraft';
import { getPlayerName } from '../utils/player';
import { checkParentPin, hasParentPin, isValidParentPin, setupParentPin } from './parentPin';

const ParentContext = createContext({ enabled: false, available: false, drafts: {}, stage: () => {}, save: () => {}, toggle: () => {} });
export const useParentMode = () => useContext(ParentContext);

export function ParentModeProvider({ children }) {
  const account = useCloudAccount();
  const [playerName, setPlayerName] = useState(getPlayerName);
  const scope = account?.isAuthenticated
    ? (account.accountId && (!account.owner || account.owner.accountId === account.accountId)
      ? `account:${account.accountId}` : null)
    : account?.isLoading || account?.owner ? null : `local:${playerName || 'default'}`;
  const [enabledScope, setEnabledScope] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [saveError, setSaveError] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [failures, setFailures] = useState(0);
  const blockedUntil = useRef(0);
  const dialogRef = useRef(null);
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const enabled = Boolean(scope && scope === enabledScope);

  useEffect(() => {
    const refresh = () => setPlayerName(getPlayerName());
    window.addEventListener(GAME_STORAGE_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(GAME_STORAGE_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  useEffect(() => {
    setEnabledScope(null);
    setDialog(null);
    setDrafts({});
    setSaveError(false);
  }, [scope]);

  useEffect(() => {
    const element = dialogRef.current;
    if (dialog && element && !element.open) element.showModal();
  }, [dialog]);

  function toggle() {
    if (enabled || !scope) return;
    setError('');
    try {
      setDialog({ scope, setup: !hasParentPin(scope) });
    } catch {
      setDialog({ scope, unavailable: true });
    }
  }

  function stage(key, change) {
    if (!enabled || scopeRef.current !== scope) return;
    setSaveError(false);
    setDrafts(current => {
      const next = { ...current };
      if (change === null) delete next[key];
      else next[key] = change;
      return next;
    });
  }

  function save() {
    if (!enabled || scopeRef.current !== scope) return;
    try {
      saveParentDraft(drafts);
      setDrafts({});
      setSaveError(false);
      setEnabledScope(null);
    } catch { setSaveError(true); }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || !dialog || scope !== dialog.scope) return;
    const form = new FormData(event.currentTarget);
    const pin = form.get('pin');
    if (!isValidParentPin(pin)) {
      setError('Zadaj presne štyri číslice.');
      return;
    }
    if (dialog.setup && pin !== form.get('confirm')) {
      setError('Zadané PIN-y sa nezhodujú.');
      return;
    }
    if (Date.now() < blockedUntil.current) {
      setError('Počkaj chvíľku a skús to znova.');
      return;
    }
    setBusy(true);
    try {
      const valid = await (dialog.setup ? setupParentPin(scope, pin) : checkParentPin(scope, pin));
      if (scopeRef.current !== scope) return;
      if (valid) {
        setFailures(0);
        setError('');
        setEnabledScope(scope);
        setDialog(null);
      } else {
        const next = failures + 1;
        setFailures(next);
        if (next % 5 === 0) blockedUntil.current = Date.now() + 30000;
        setError(next % 5 === 0 ? 'Priveľa pokusov. Skús to o 30 sekúnd.' : 'PIN nesedí.');
      }
    } catch {
      setError('PIN sa nepodarilo overiť alebo uložiť.');
    } finally {
      setBusy(false);
    }
  }

  return <ParentContext.Provider value={{ enabled, available: Boolean(scope), toggle, stage, drafts, save, saveError }}>
    {children}
    {dialog && <dialog ref={dialogRef} className="parent-pin-dialog" aria-labelledby="parent-pin-heading" onClose={() => setDialog(null)}>
      <h2 id="parent-pin-heading">{dialog.setup ? 'Nastaviť rodičovský PIN' : 'Rodičovský mód'}</h2>
      {dialog.unavailable ? <p>Rodičovský PIN v tomto prehliadači nie je dostupný.</p> : (
        <form autoComplete="off" onSubmit={submit}>
          {dialog.setup && <p>Vyber si štyri číslice. PIN sa používa len pre tento profil v tomto prehliadači.</p>}
          <label>PIN<input name="pin" type="text" inputMode="numeric" autoComplete="off" pattern="[0-9]{4}" maxLength={4} required autoFocus /></label>
          {dialog.setup && <label>Zopakuj PIN<input name="confirm" type="text" inputMode="numeric" autoComplete="off" pattern="[0-9]{4}" maxLength={4} required /></label>}
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={busy}>{dialog.setup ? 'Nastaviť a zapnúť' : 'Zapnúť rodiča'}</button>
        </form>
      )}
      <button type="button" disabled={busy} onClick={() => setDialog(null)}>Zrušiť</button>
    </dialog>}
  </ParentContext.Provider>;
}

export function ParentMasteryToggle({ label, mastered, onChange }) {
  const { enabled } = useParentMode();
  if (!enabled) return null;
  return <div className="parent-mastery-control">
    <label className="parent-mastery-toggle">
      <input type="checkbox" checked={mastered} aria-label={`Zvládnuté: ${label}`}
        onChange={event => onChange(event.target.checked)} />
      <span>Zvládnuté</span>
    </label>
  </div>;
}
