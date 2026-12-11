import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ConvexAuthProvider, useAuthActions } from '@convex-dev/auth/react';
import { useSignInWithUsernamePassword, useSignUpWithUsernamePassword } from '@convex-dev/auth/methods/username-password/react';
import { ConvexReactClient, useConvex, useConvexAuth, useMutation, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { GAME_STORAGE_EVENT, readGameSnapshot } from '../utils/gameStorage';
import { getPlayerName, setPlayerName } from '../utils/player';
import { getPinCredentials, getPinLinkCode, rememberPinDevice, PIN_LENGTH, PIN_PATTERN } from './devicePin.js';
import CloudRestore from './CloudRestore';
import GameProgressTransfer from './GameProgressTransfer';
import { activateProgressAccount } from './automaticProgress';
import './CloudAccount.css';

const authApi = api.auth;
const OWNER_KEY = 'laurickaBackupOwnerV1';
const ACTIVATION_KEY = 'laurickaBackupActiveSessionV1';
const cloudUrl = import.meta.env.VITE_CONVEX_URL;
export const isCloudBackupConfigured = import.meta.env.VITE_ENABLE_CONVEX_BACKUP === 'true' && Boolean(cloudUrl);
// Enable only after the account-scoped restore queries and index are deployed and verified.
const isCloudRestoreEnabled = isCloudBackupConfigured && import.meta.env.VITE_ENABLE_CONVEX_RESTORE === 'true';
const client = isCloudBackupConfigured ? new ConvexReactClient(cloudUrl) : null;
const CloudContext = createContext(null);

function readOwner() {
  try {
    const owner = JSON.parse(localStorage.getItem(OWNER_KEY));
    return typeof owner?.accountId === 'string' && typeof owner?.browserId === 'string' ? owner : null;
  }
  catch { return null; }
}

function withBrowserLock(callback) {
  return navigator.locks?.request('lauricka-backup', callback) ?? callback();
}

function CloudBackup({ children }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const convex = useConvex();
  const accountId = useQuery(api.gameBackups.viewer, isAuthenticated ? {} : 'skip');
  const save = useMutation(api.gameBackups.save);
  const rename = useMutation(api.playerNames.rename);
  const cloudPlayerName = useQuery(api.playerNames.current, isAuthenticated && accountId ? { accountId } : 'skip');
  const [owner, setOwner] = useState(readOwner);
  const [status, setStatus] = useState('');
  const [activation, setActivation] = useState(null);
  const session = useRef(null);
  session.current = isAuthenticated ? accountId : null;
  const requestBackup = useRef(null);

  async function enableBackup() {
    if (!accountId) return;
    try {
      await withBrowserLock(() => {
        const existing = readOwner();
        if (existing) {
          setOwner(existing);
          return;
        }
        const connection = { accountId, browserId: crypto.randomUUID() };
        localStorage.setItem(OWNER_KEY, JSON.stringify(connection));
        setOwner(connection);
      });
    } catch {
      setStatus('Safari momentálne nedovoľuje uložiť nastavenie zálohy.');
    }
  }

  useEffect(() => {
    if (!isCloudRestoreEnabled) return;
    if (!isAuthenticated || !accountId) {
      setActivation(null);
      if (!isLoading && !isAuthenticated) {
        try { localStorage.removeItem(ACTIVATION_KEY); } catch { /* storage unavailable */ }
      }
      return;
    }
    let active = true;
    let retry;
    const stillSignedIn = () => active && session.current === accountId;
    async function activate() {
      if (!stillSignedIn()) return;
      setStatus('Načítavam pokrok…');
      try {
        const result = await withBrowserLock(() => activateProgressAccount({
          accountId, ownerKey: OWNER_KEY, activationKey: ACTIVATION_KEY, readOwner, stillSignedIn,
          listBackups: id => convex.query(api.gameBackups.listForAccount, { accountId: id }),
          readBackup: (backupId, id) => convex.query(api.gameBackups.readForAccount, { backupId, accountId: id })
        }));
        if (result && stillSignedIn()) {
          setOwner(result.owner);
          setActivation({ ...result, accountId });
        }
      } catch {
        if (stillSignedIn()) {
          setStatus('Pokrok sa zatiaľ nepodarilo načítať. Skúsim to znova.');
          retry = setTimeout(activate, 5000);
        }
      }
    }
    activate();
    return () => { active = false; clearTimeout(retry); };
  }, [isAuthenticated, isLoading, accountId, convex]);

  useEffect(() => {
    function updateOwner(event) {
      if (event.key === OWNER_KEY || event.key === null) setOwner(readOwner());
    }
    window.addEventListener('storage', updateOwner);
    return () => window.removeEventListener('storage', updateOwner);
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !accountId || owner?.accountId !== accountId ||
        (isCloudRestoreEnabled && activation?.accountId !== accountId)) return;

    let active = true;
    let running = false;
    let changed = false;
    let timer;
    let lastSaved = isCloudRestoreEnabled && !activation?.seed ? activation?.baseline : undefined;
    setStatus('Pripravujem zálohu…');

    function schedule(delay = 800) {
      if (!active) return;
      changed = true;
      clearTimeout(timer);
      if (!running) timer = setTimeout(upload, delay);
    }

    async function upload() {
      if (running || !active) return;
      if (navigator.onLine === false) {
        setStatus('Záloha počká na internetové pripojenie.');
        return;
      }

      running = true;
      changed = false;
      let failed = false;
      try {
        await withBrowserLock(async () => {
          const stillOwns = () => {
            const current = readOwner();
            return active && session.current === accountId && current?.accountId === accountId && current?.browserId === owner.browserId;
          };
          if (!stillOwns()) return;
          const snapshot = readGameSnapshot();
          const serialized = JSON.stringify(snapshot);
          if (lastSaved === serialized) {
            setStatus('Pokrok z tohto prehliadača je uložený.');
            return;
          }
          setStatus('Ukladám zálohu…');
          const updatedAt = await save({ accountId, browserId: owner.browserId, snapshot });
          lastSaved = serialized;
          if (active) setStatus('Pokrok bol zálohovaný ' + new Intl.DateTimeFormat('sk-SK', {
            dateStyle: 'medium', timeStyle: 'short'
          }).format(updatedAt) + '.');
        });
      } catch {
        failed = true;
        if (active) setStatus('Záloha sa nepodarila. Skúsim to znova.');
      } finally {
        running = false;
        if (failed || changed) schedule(failed ? 30000 : 800);
      }
    }

    const onWrite = () => schedule();
    const onOpen = () => schedule(0);
    const onVisibility = () => { if (document.visibilityState === 'visible') onOpen(); };
    const onStorage = event => { if (event.key !== OWNER_KEY) onWrite(); };
    window.addEventListener(GAME_STORAGE_EVENT, onWrite);
    window.addEventListener('storage', onStorage);
    window.addEventListener('online', onOpen);
    window.addEventListener('pageshow', onOpen);
    document.addEventListener('visibilitychange', onVisibility);
    requestBackup.current = onOpen;
    onOpen();

    return () => {
      requestBackup.current = null;
      active = false;
      clearTimeout(timer);
      window.removeEventListener(GAME_STORAGE_EVENT, onWrite);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('online', onOpen);
      window.removeEventListener('pageshow', onOpen);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isAuthenticated, accountId, owner, save, activation]);

  const showGames = !isCloudRestoreEnabled || (isAuthenticated && accountId && activation?.accountId === accountId);
  // A snapshot restore or a returning device must not undo the current name.
  // Mirror the same name to game storage rather than keeping a separate UI name.
  useEffect(() => {
    if (!showGames || !accountId || typeof cloudPlayerName !== 'string') return;
    const syncName = () => {
      if (session.current !== accountId) return;
      if (getPlayerName() !== cloudPlayerName) setPlayerName(cloudPlayerName, { restoreLegacyProgress: false });
    };
    syncName();
    window.addEventListener(GAME_STORAGE_EVENT, syncName);
    window.addEventListener('storage', syncName);
    return () => {
      window.removeEventListener(GAME_STORAGE_EVENT, syncName);
      window.removeEventListener('storage', syncName);
    };
  }, [showGames, accountId, cloudPlayerName]);

  const renamePlayer = name => accountId && session.current === accountId
    ? rename({ accountId, name })
    : Promise.resolve({ status: 'unavailable' });
  return <CloudContext.Provider value={{ isLoading, isAuthenticated, accountId, owner, enableBackup, backupNow: () => requestBackup.current?.(), status, renamePlayer }}>
    {showGames ? children : <main className="cloud-activation">
      {isLoading || isAuthenticated
        ? <p role="status">{status || 'Načítavam pokrok…'}</p>
        : <CloudAccountPage />}
    </main>}
  </CloudContext.Provider>;
}

export function CloudAccountProvider({ children }) {
  if (!client) return children;
  return <ConvexAuthProvider client={client} api={authApi}>
    <CloudBackup>{children}</CloudBackup>
  </ConvexAuthProvider>;
}

const authErrors = {
  USERNAME_TAKEN: 'Toto používateľské meno už existuje.',
  USERNAME_TOO_SHORT: 'Používateľské meno je príliš krátke.',
  USERNAME_TOO_LONG: 'Používateľské meno je príliš dlhé.',
  USERNAME_HAS_INVALID_CHARACTERS: 'Použi písmená bez diakritiky, čísla alebo podčiarkovník.'
};

function CredentialsForm({ initialRegister, showModeSwitch }) {
  const [register, setRegister] = useState(initialRegister);
  const [linkDevice, setLinkDevice] = useState(false);
  const [usePassword, setUsePassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { signIn } = useSignInWithUsernamePassword(authApi);
  const { signUp } = useSignUpWithUsernamePassword(authApi);

  async function submit(event) {
    event.preventDefault();
    if (submitting) return;
    const form = new FormData(event.currentTarget);
    const username = form.get('username').trim().toLowerCase();
    const pin = form.get('pin');
    const linkCode = linkDevice ? form.get('linkCode').replace(/\s/g, '').toLowerCase() : undefined;
    setError('');
    setSubmitting(true);
    try {
      const credentials = usePassword ? { password: pin } : await getPinCredentials(username, pin, { register, linkCode });
      if (!credentials) {
        setError(linkDevice ? 'Skontroluj kód na pridanie zariadenia.'
          : 'Na novom zariadení použi kód z prehliadača, kde si už prihlásená.');
        return;
      }

      const result = await (register ? signUp : signIn)({ username, password: credentials.password });
      if (result.status === 'complete') {
        if (!usePassword) rememberPinDevice(result.tokens.userId, username, credentials.code);
        return;
      }
      setError(register ? authErrors[result.userError?.error] ?? 'Účet sa nepodarilo vytvoriť.'
        : usePassword ? 'Skontroluj používateľské meno a heslo.' : 'Skontroluj používateľské meno, PIN a prípadný kód zariadenia.');
    } catch {
      setError('Pripojenie k účtu sa nepodarilo. Skús to znova.');
    } finally {
      setSubmitting(false);
    }
  }

  return <>
    <h2>{register ? 'Vytvoriť účet' : 'Prihlásiť sa'}</h2>
    <form className="cloud-account-form" key={register} autoComplete="off" onSubmit={submit}>
      <label>Používateľské meno<input name="username" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} required /></label>
      {usePassword ? <label>Heslo<input name="pin" type="password" autoComplete="current-password" required /></label> : <label>Štvormiestny PIN
        <input className="cloud-pin-input" name="pin" type="text" inputMode="numeric" autoComplete="off" spellCheck={false} autoCorrect="off"
               pattern={PIN_PATTERN} minLength={PIN_LENGTH} maxLength={PIN_LENGTH} required />
      </label>}
      {linkDevice && <label>Kód z prihláseného zariadenia
        <input name="linkCode" autoComplete="off" autoCapitalize="none" spellCheck={false} required />
      </label>}
      <button type="submit" disabled={submitting}>{register ? 'Vytvoriť účet' : 'Prihlásiť sa'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {showModeSwitch && <button type="button" className="cloud-account-secondary" disabled={submitting} onClick={() => {
      setError('');
      setLinkDevice(false);
      setUsePassword(false);
      setRegister(!register);
    }}>
      {register ? 'Už mám účet' : 'Chcem vytvoriť účet'}
    </button>}
    {!register && !usePassword && <button type="button" className="cloud-account-secondary" disabled={submitting} onClick={() => {
      setError('');
      setLinkDevice(!linkDevice);
    }}>
      {linkDevice ? 'Skryť pole pre kód' : 'Pridávam nové zariadenie'}
    </button>}
    {!register && <button type="button" className="cloud-account-secondary" disabled={submitting} onClick={() => {
      setError('');
      setLinkDevice(false);
      setUsePassword(!usePassword);
    }}>
      {usePassword ? 'Prihlásiť sa PIN-om' : 'Mám starší účet s heslom'}
    </button>}
  </>;
}

function SignedInAccount({ cloud }) {
  const { signOut } = useAuthActions();
  const [error, setError] = useState('');
  const [showLinkCode, setShowLinkCode] = useState(false);
  const linkCode = cloud.accountId ? getPinLinkCode(cloud.accountId) : null;
  const accountMismatch = cloud.owner && cloud.owner.accountId !== cloud.accountId;
  const canEnable = cloud.accountId && !cloud.owner;

  return <>
    <h2>Záloha pokroku</h2>
    {accountMismatch && cloud.accountId && <p>Tento prehliadač už zálohuje pod iným účtom.</p>}
    {canEnable && !isCloudRestoreEnabled && <>
      <p>Uložíme všetok doterajší pokrok a nastavenia z tohto prehliadača do tvojho účtu. Ďalšie zmeny uložíme automaticky.</p>
      <button type="button" onClick={cloud.enableBackup}>Zapnúť zálohu</button>
    </>}
    {!accountMismatch && <p role="status">{cloud.status || (cloud.owner ? 'Pripravujem zálohu…' : '')}</p>}
    {cloud.accountId && cloud.owner && !accountMismatch && (
      <button type="button" className="cloud-account-secondary" onClick={cloud.backupNow}>Zálohovať teraz</button>
    )}
    {error && <p role="alert">{error}</p>}
    {linkCode && <div>
      <button type="button" className="cloud-account-secondary" aria-expanded={showLinkCode} onClick={() => setShowLinkCode(!showLinkCode)}>
        {showLinkCode ? 'Skryť kód zariadenia' : 'Zobraziť kód pre ďalšie zariadenie'}
      </button>
      {showLinkCode && <div className="cloud-account-form">
        <p>Na druhom zariadení vyber „Pridávam nové zariadenie“ a zadaj tento kód spolu s menom a PIN-om. Kód si bezpečne odlož pre prípad, že sa údaje prehliadača vymažú.</p>
        <label>Kód na pridanie zariadenia<input value={linkCode} readOnly onFocus={event => event.currentTarget.select()} /></label>
      </div>}
    </div>}
    {cloud.accountId && !accountMismatch && (isCloudRestoreEnabled ? <details>
      <summary>Ďalšie možnosti obnovy</summary>
      <CloudRestore key={cloud.accountId} accountId={cloud.accountId} browserId={cloud.owner?.browserId} />
      <GameProgressTransfer key={'file-' + cloud.accountId} accountId={cloud.accountId} />
    </details> : <GameProgressTransfer key={'file-' + cloud.accountId} accountId={cloud.accountId} />)}
    <button type="button" className="cloud-account-secondary" onClick={async () => {
      try { await signOut(); }
      catch { setError('Odhlásenie sa nepodarilo. Skús to znova.'); }
    }}>Odhlásiť sa</button>
  </>;
}

export function ProfileSignOut() {
  const { signOut } = useAuthActions();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function handleSignOut() {
    setPending(true);
    setError(false);
    try { await signOut(); }
    catch { setError(true); }
    finally { setPending(false); }
  }

  return <>
    <button type="button" className="profile-sign-out" disabled={pending} onClick={handleSignOut}>Odhlásiť sa</button>
    {error && <span className="profile-sign-out-error" role="alert">Odhlásenie sa nepodarilo.</span>}
  </>;
}

export function useCloudAccount() {
  return useContext(CloudContext);
}

export function CloudAccountPage({ initialRegister = false, showModeSwitch = true } = {}) {
  const cloud = useCloudAccount();
  return <section className="cloud-account">
    {!cloud ? <p>Záloha na tejto adrese zatiaľ nie je pripojená.</p>
      : cloud.isLoading ? <p role="status">Načítavam účet…</p>
        : cloud.isAuthenticated ? <SignedInAccount cloud={cloud} /> : <CredentialsForm key={initialRegister} initialRegister={initialRegister} showModeSwitch={showModeSwitch} />}
  </section>;
}
