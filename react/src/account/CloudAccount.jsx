import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ConvexAuthProvider, useAuthActions } from '@convex-dev/auth/react';
import { useSignInWithUsernamePassword, useSignUpWithUsernamePassword } from '@convex-dev/auth/methods/username-password/react';
import { ConvexReactClient, useConvex, useConvexAuth, useMutation, useQuery } from 'convex/react';
import { makeFunctionReference } from 'convex/server';
import { CupiLupiPairing } from './CupiLupiPairing';
import { api } from '../../convex/_generated/api';
import { GAME_STORAGE_EVENT, readGameSnapshot } from '../utils/gameStorage';
import { getPinCredentials, getPinLinkCode, rememberPinDevice, PIN_LENGTH, PIN_PATTERN } from './devicePin.js';
import CloudRestore from './CloudRestore';
import GameProgressTransfer from './GameProgressTransfer';
import { activateProgressAccount } from './automaticProgress';
import { saveOwnedProgress } from './ownedBackup';
import { connectPlayHistory } from './playHistory.js';
import { validatePinSetup } from './localProgressMigration';
import './CloudAccount.css';

const authApi = api.auth;
const pairAvailable=makeFunctionReference('cupilupiPairing:available');
const pairClaim=makeFunctionReference('cupilupiPairing:claimFromPhone');
const deployPairing=import.meta.env.VITE_ENABLE_CONVEX_BACKUP==='true';
const portablePinEnabled = import.meta.env.VITE_ENABLE_PORTABLE_PIN === 'true';
const portableCredentials = { signInWithUsernamePassword: authApi.signInWithPortablePin, signUpWithUsernamePassword: authApi.createPortablePinAccount };
const OWNER_KEY = 'laurickaBackupOwnerV1';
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
  const submitHistory = useMutation(api.playHistory.record);
  const [owner, setOwner] = useState(readOwner);
  const [status, setStatus] = useState('');
  const [activation, setActivation] = useState(null);
  const session = useRef(null);
  session.current = isAuthenticated ? accountId : null;
  const requestBackup = useRef(null);
  const requestHomeBackup = useRef(null);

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
          accountId, ownerKey: OWNER_KEY, readOwner, stillSignedIn,
          listBackups: id => convex.query(api.gameBackups.listForAccount, { accountId: id }),
          readBackup: (backupId, id) => convex.query(api.gameBackups.readForAccount, { backupId, accountId: id }),
          readAccountLogin: portablePinEnabled ? async () => (await convex.query(authApi.myPinProfile, {}))?.username : undefined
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
    let inFlight;
    let changed = false;
    let timer;
    let lastSaved = isCloudRestoreEnabled && !activation?.seed ? activation?.baseline : undefined;
    setStatus('Pripravujem zálohu…');

    function schedule(delay = 800) {
      if (!active) return;
      changed = true;
      clearTimeout(timer);
      if (!inFlight) timer = setTimeout(upload, delay);
    }

    function upload(force = false) {
      if (inFlight || !active) return Promise.resolve({ state: 'not_ready' });
      if (navigator.onLine === false) {
        setStatus('Záloha počká na internetové pripojenie.');
        return Promise.resolve({ state: 'offline' });
      }

      changed = false;
      let failed = false;
      inFlight = withBrowserLock(async () => {
        const stillOwns = () => {
          const current = readOwner();
          return active && session.current === accountId && current?.accountId === accountId && current?.browserId === owner.browserId;
        };
        const result = await saveOwnedProgress({
          accountId, browserId: owner.browserId, stillOwns, readSnapshot: readGameSnapshot,
          save: args => { setStatus('Ukladám zálohu…'); return save(args); },
          lastSaved, force,
        });
        if (result.state === 'unchanged') setStatus('Pokrok z tohto prehliadača je uložený.');
        if (result.state === 'saved') {
          lastSaved = result.serialized;
          setStatus('Pokrok bol zálohovaný ' + new Intl.DateTimeFormat('sk-SK', {
            dateStyle: 'medium', timeStyle: 'short'
          }).format(result.updatedAt) + '.');
        }
        return { state: result.state };
      }).catch(() => {
        failed = true;
        if (active) setStatus('Záloha sa nepodarila. Skúsim to znova.');
        return { state: 'failed' };
      }).finally(() => {
        inFlight = undefined;
        if (failed || changed) schedule(failed ? 30000 : 800);
      });
      return inFlight;
    }

    async function backupFromHome() {
      while (active && inFlight) await inFlight;
      if (!active) return { state: 'not_ready' };
      clearTimeout(timer);
      // The manual action must get a server reply, even for an unchanged save.
      return upload(true);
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
    requestHomeBackup.current = backupFromHome;
    onOpen();

    return () => {
      requestBackup.current = null;
      requestHomeBackup.current = null;
      active = false;
      clearTimeout(timer);
      window.removeEventListener(GAME_STORAGE_EVENT, onWrite);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('online', onOpen);
      window.removeEventListener('pageshow', onOpen);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isAuthenticated, accountId, owner, save, activation]);

  useEffect(() => {
    if (import.meta.env.VITE_ENABLE_PLAY_HISTORY !== 'true' || !isAuthenticated || !accountId ||
        owner?.accountId !== accountId || (isCloudRestoreEnabled && activation?.accountId !== accountId)) return;
    return connectPlayHistory({ accountId, submit: submitHistory, stillOwns: () => {
      const current = readOwner();
      return session.current === accountId && current?.accountId === accountId && current?.browserId === owner.browserId;
    } });
  }, [isAuthenticated, accountId, owner, activation, submitHistory]);

  const showGames = !isCloudRestoreEnabled || (isAuthenticated && accountId && activation?.accountId === accountId);
  return <CloudContext.Provider value={{ isLoading, isAuthenticated, accountId, owner, enableBackup, backupNow: () => requestBackup.current?.(), backupHomeNow: () => navigator.onLine === false
      ? Promise.resolve({ state: 'offline' }) : requestHomeBackup.current?.() ?? Promise.resolve({ state: 'not_ready' }), status }}>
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

function FamilyInviteForm({ token }) {
  const { signIn } = useSignInWithUsernamePassword({ signInWithUsernamePassword: authApi.signInWithFamilyInvite });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const values = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    try {
      const result = await signIn({ username: String(values.get('username')).trim(), password: token + ':' + values.get('pin') });
      if (result.status !== 'complete') {
        setError(result.userError?.error === 'OTHER_ERROR' ? 'Nepodarilo sa pripojiť. Skús to znova.' : 'Skontroluj meno a PIN. Ak je odkaz už použitý, obráť sa na mamku.');
        return;
      }
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    } finally { setPending(false); }
  }
  return <>
    <h2>Prihlásiť sa</h2>
    <form className="cloud-account-form" onSubmit={submit}>
      <label>Meno hráča<input name="username" autoComplete="username" maxLength={60} required disabled={pending} /></label>
      <label>PIN<input name="pin" type="password" autoComplete="current-password" inputMode="numeric"
        pattern={PIN_PATTERN} minLength={PIN_LENGTH} maxLength={PIN_LENGTH} required disabled={pending} /></label>
      <button type="submit" disabled={pending}>{pending ? 'Prihlasujem…' : 'Prihlásiť sa'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
  </>;
}

function PortableCredentialsForm({ initialRegister, showModeSwitch }) {
  const [register, setRegister] = useState(initialRegister);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const { signIn } = useSignInWithUsernamePassword(portableCredentials);
  const { signUp } = useSignUpWithUsernamePassword(portableCredentials);
  const { signIn: signInLegacy } = useSignInWithUsernamePassword(authApi);

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    const username = String(fields.get('username')).trim();
    const pin = String(fields.get('pin'));
    setPending(true);
    setError('');
    try {
      const result = await (register ? signUp : signIn)({ username, password: pin });
      if (result.status === 'complete') return;
      if (!register && result.userError?.error === 'INVALID_CREDENTIALS') {
        // Keep access on a previously linked device, without asking for a device code.
        // The fallback never submits a bare PIN to the legacy password endpoint.
        const legacyName = username.toLowerCase();
        const legacy = await getPinCredentials(legacyName, pin);
        if (legacy && (await signInLegacy({ username: legacyName, password: legacy.password })).status === 'complete') return;
      }
      const code = result.userError?.error;
      setError(code === 'WEAK_PIN' ? 'Vyber PIN, ktorý sa nedá ľahko uhádnuť.'
        : code === 'INVALID_USERNAME' ? 'Použi meno s písmenami alebo číslicami.'
        : code === 'USERNAME_TAKEN' ? 'Toto meno už niekto používa.'
        : code === 'OTHER_ERROR' ? 'Pripojenie sa nepodarilo. Skús to znova.'
        : 'Skontroluj meno a PIN. Ak je to starší účet, nastav PIN v profile na pôvodnom zariadení.');
    } finally { setPending(false); }
  }

  return <>
    <h2>{register ? 'Vytvoriť účet' : 'Prihlásiť sa'}</h2>
    <form className="cloud-account-form" onSubmit={submit} key={register}>
      <label>Meno hráča<input name="username" autoComplete="username" required maxLength={60} disabled={pending} /></label>
      <label>Štvormiestny PIN<input name="pin" type="password" autoComplete={register ? 'new-password' : 'current-password'}
        inputMode="numeric" pattern={PIN_PATTERN} maxLength={PIN_LENGTH} minLength={PIN_LENGTH} required disabled={pending} /></label>
      <button type="submit" disabled={pending}>{register ? 'Vytvoriť účet' : 'Prihlásiť sa'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {showModeSwitch && <button type="button" className="cloud-account-secondary" disabled={pending}
      onClick={() => {setRegister(!register); setError('');}}>{register ? 'Už mám účet' : 'Vytvoriť účet'}</button>}
  </>;
}

export function ProfilePinSettings() {
  const account = useCloudAccount();
  const status = useQuery(authApi.myPinProfile, portablePinEnabled && account?.isAuthenticated ? {} : 'skip');
  const save = useMutation(authApi.setMyPortablePin);
  const [opened, setOpened] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  if (!portablePinEnabled || !status) return null;

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const pin = values.get('pin');
    const invalid = validatePinSetup({ pin, confirmation: values.get('confirmation') });
    if (invalid) return setMessage(invalid);
    setPending(true);
    setMessage('');
    try {
      const result = await save({ pin, ...(status.hasPin ? { currentPin: values.get('current') } : {}) });
      if (result.status === 'saved') {
        form.reset();
        setOpened(false);
        setMessage('PIN je uložený.');
      } else setMessage(result.userError?.error === 'WEAK_PIN'
        ? 'Vyber PIN, ktorý sa nedá ľahko uhádnuť.' : 'PIN sa nepodarilo zmeniť. Skontroluj doterajší PIN a skús to neskôr.');
    } catch { setMessage('PIN sa nepodarilo uložiť. Skús to znova.'); }
    finally { setPending(false); }
  }

  const field = (name, label, autocomplete) => <label>{label}<input name={name} type="password" autoComplete={autocomplete}
    inputMode="numeric" pattern={PIN_PATTERN} minLength={PIN_LENGTH} maxLength={PIN_LENGTH} required disabled={pending} /></label>;

  return <div>
    <button type="button" className="profile-sign-out" aria-expanded={opened} disabled={pending}
      onClick={() => { setMessage(''); setOpened(!opened); }}>{status.hasPin ? 'Zmeniť PIN' : 'Nastaviť PIN'}</button>
    {opened && <form className="cloud-account-form" onSubmit={submit}>
      <p>Prihlasovacie meno: <strong>{status.username}</strong></p>
      {status.hasPin && field('current', 'Doterajší PIN', 'current-password')}
      {field('pin', 'Nový PIN', 'new-password')}
      {field('confirmation', 'Zopakuj PIN', 'new-password')}
      <button type="submit" disabled={pending}>Uložiť PIN</button>
    </form>}
    {message && <p role="status">{message}</p>}
  </div>;
}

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
  const legacyProfile=useQuery(authApi.myPinProfile,deployPairing && !accountMismatch && cloud.owner?.browserId?{}:'skip');
  const pairingPilot=legacyProfile?.username?.normalize('NFKC').trim().toLowerCase()==='laura';
  const pairReady=useQuery(pairAvailable,pairingPilot?{}:'skip');
  const pair=useMutation(pairClaim);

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
    {pairReady===true && cloud.owner?.browserId && !accountMismatch &&
      <CupiLupiPairing key={cloud.accountId} pair={({code})=>pair({code,browserId:cloud.owner.browserId})} />}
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
  const familyToken = /^#rodina=([0-9a-f]{64})$/.exec(window.location.hash)?.[1];
  return <section className="cloud-account">
    {!cloud ? <p>Záloha na tejto adrese zatiaľ nie je pripojená.</p>
      : cloud.isLoading ? <p role="status">Načítavam účet…</p>
        : cloud.isAuthenticated ? <SignedInAccount cloud={cloud} /> : familyToken ? <FamilyInviteForm token={familyToken} /> : portablePinEnabled
          ? <PortableCredentialsForm key={initialRegister} initialRegister={initialRegister} showModeSwitch={showModeSwitch} />
          : <CredentialsForm key={initialRegister} initialRegister={initialRegister} showModeSwitch={showModeSwitch} />}
  </section>;
}
