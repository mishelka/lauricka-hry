import { createContext, useContext, useEffect, useState } from 'react';
import { ConvexAuthProvider, useAuthActions } from '@convex-dev/auth/react';
import { useSignInWithUsernamePassword, useSignUpWithUsernamePassword } from '@convex-dev/auth/methods/username-password/react';
import { DEFAULT_MIN_PASSWORD_LENGTH } from '@convex-dev/auth/methods/username-password';
import { ConvexReactClient, useConvexAuth, useMutation, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { GAME_STORAGE_EVENT, readGameSnapshot } from '../utils/gameStorage';
import './CloudAccount.css';

const authApi = api.auth;
const OWNER_KEY = 'laurickaBackupOwnerV1';
const cloudUrl = import.meta.env.VITE_CONVEX_URL;
export const isCloudBackupConfigured = import.meta.env.VITE_ENABLE_CONVEX_BACKUP === 'true' && Boolean(cloudUrl);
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
  const accountId = useQuery(api.gameBackups.viewer, isAuthenticated ? {} : 'skip');
  const save = useMutation(api.gameBackups.save);
  const [owner, setOwner] = useState(readOwner);
  const [status, setStatus] = useState('');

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
    function updateOwner(event) {
      if (event.key === OWNER_KEY || event.key === null) setOwner(readOwner());
    }
    window.addEventListener('storage', updateOwner);
    return () => window.removeEventListener('storage', updateOwner);
  }, []);

  useEffect(() => {
    if (!accountId || owner?.accountId !== accountId) return;

    let active = true;
    let running = false;
    let changed = false;
    let timer;
    let lastSaved;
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
          if (!active || readOwner()?.browserId !== owner.browserId) return;
          const snapshot = readGameSnapshot();
          const serialized = JSON.stringify(snapshot);
          if (lastSaved === serialized) return;
          setStatus('Ukladám zálohu…');
          await save({ accountId, browserId: owner.browserId, snapshot });
          lastSaved = serialized;
          if (active) setStatus('Pokrok z tohto prehliadača je uložený.');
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
    onOpen();

    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener(GAME_STORAGE_EVENT, onWrite);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('online', onOpen);
      window.removeEventListener('pageshow', onOpen);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [accountId, owner, save]);

  return <CloudContext.Provider value={{ isLoading, isAuthenticated, accountId, owner, enableBackup, status }}>
    {children}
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
  USERNAME_HAS_INVALID_CHARACTERS: 'Použi písmená bez diakritiky, čísla alebo podčiarkovník.',
  PASSWORD_TOO_SHORT: `Heslo musí mať aspoň ${DEFAULT_MIN_PASSWORD_LENGTH} znakov.`,
  PASSWORD_TOO_LONG: 'Heslo je príliš dlhé.',
  PASSWORD_TOO_COMMON: 'Vyber si menej bežné heslo.'
};

function CredentialsForm() {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const { signIn, pending: signingIn } = useSignInWithUsernamePassword(authApi);
  const { signUp, pending: signingUp } = useSignUpWithUsernamePassword(authApi);
  const pending = signingIn || signingUp;

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const credentials = { username: form.get('username').trim().toLowerCase(), password: form.get('password') };
    setError('');
    try {
      const result = await (register ? signUp : signIn)(credentials);
      if (result.status === 'complete') return;
      setError(register ? authErrors[result.userError?.error] ?? 'Účet sa nepodarilo vytvoriť.' : 'Skontroluj používateľské meno a heslo.');
    } catch {
      setError('Pripojenie k účtu sa nepodarilo. Skús to znova.');
    }
  }

  return <>
    <h2>{register ? 'Vytvoriť účet' : 'Prihlásiť sa'}</h2>
    <form className="cloud-account-form" key={register} onSubmit={submit}>
      <label>Používateľské meno<input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required /></label>
      <label>Heslo<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'}
                         minLength={register ? DEFAULT_MIN_PASSWORD_LENGTH : undefined} required /></label>
      <button type="submit" disabled={pending}>{register ? 'Vytvoriť účet' : 'Prihlásiť sa'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    <button type="button" className="cloud-account-secondary" disabled={pending} onClick={() => { setError(''); setRegister(!register); }}>
      {register ? 'Už mám účet' : 'Chcem vytvoriť účet'}
    </button>
  </>;
}

function SignedInAccount({ cloud }) {
  const { signOut } = useAuthActions();
  const [error, setError] = useState('');
  const accountMismatch = cloud.owner && cloud.owner.accountId !== cloud.accountId;
  const canEnable = cloud.accountId && !cloud.owner;

  return <>
    <h2>Záloha pokroku</h2>
    {accountMismatch && cloud.accountId && <p>Tento prehliadač už zálohuje pod iným účtom.</p>}
    {canEnable && <>
      <p>Uložíme všetok doterajší pokrok a nastavenia z tohto prehliadača do tvojho účtu. Ďalšie zmeny uložíme automaticky.</p>
      <button type="button" onClick={cloud.enableBackup}>Zapnúť zálohu</button>
    </>}
    {!accountMismatch && <p role="status">{cloud.status || (cloud.owner ? 'Pripravujem zálohu…' : '')}</p>}
    {error && <p role="alert">{error}</p>}
    <button type="button" className="cloud-account-secondary" onClick={async () => {
      try { await signOut(); }
      catch { setError('Odhlásenie sa nepodarilo. Skús to znova.'); }
    }}>Odhlásiť sa</button>
  </>;
}

export function CloudAccountPage() {
  const cloud = useContext(CloudContext);
  return <section className="cloud-account">
    {!cloud ? <p>Záloha na tejto adrese zatiaľ nie je pripojená.</p>
      : cloud.isLoading ? <p role="status">Načítavam účet…</p>
        : cloud.isAuthenticated ? <SignedInAccount cloud={cloud} /> : <CredentialsForm />}
  </section>;
}
