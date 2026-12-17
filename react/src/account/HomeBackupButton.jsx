import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation } from 'convex/react';
import { makeFunctionReference } from 'convex/server';
import { CupiLupiPairing } from './CupiLupiPairing';
import { useCloudAccount } from './CloudAccount';

const backupMessages = {
  saved: 'Záloha pokroku je uložená na serveri.',
  offline: 'Si bez pripojenia. Po pripojení skús zálohovať znova.',
  sign_in: 'Najprv sa prihlás do účtu, ktorého pokrok chceš zálohovať.',
  not_ready: 'Záloha ešte nie je pripravená. Skontroluj prihlásenie v účte.',
  unavailable: 'Zálohovanie na tejto adrese nie je dostupné.',
  failed: 'Server zálohu nepotvrdil. Skús to znova.',
};

function BackupControl({ cloud }) {
  const [state, setState] = useState('');
  async function save() {
    if (state === 'pending') return;
    if (!cloud) return setState('unavailable');
    if (cloud.isLoading) return setState('not_ready');
    if (!cloud.isAuthenticated) return setState('sign_in');
    setState('pending');
    try {
      const result = await cloud.backupHomeNow();
      setState(backupMessages[result?.state] ? result.state : 'failed');
    } catch { setState('failed'); }
  }

  return <section className="home-progress-backup" aria-label="Záloha pokroku">
    <button className="home-progress-backup-button" type="button" onClick={save} disabled={state === 'pending'}>
      {state === 'pending' ? 'Zálohujem pokrok…' : 'Zálohovať pokrok'}
    </button>
    <div role="status">
      {state !== 'pending' && backupMessages[state] && <p>{backupMessages[state]}</p>}
      {state === 'sign_in' && <Link to="/ucet">Prejsť na prihlásenie</Link>}
    </div>
  </section>;
}

const claimPairing=makeFunctionReference('cupilupiPairing:claimFromPhone');

function HomeCupiLupiPairing({ cloud }) {
  const claim=useMutation(claimPairing);
  return <CupiLupiPairing pair={({code})=>claim({code,browserId:cloud.owner.browserId})} />;
}

export default function HomeBackupButton() {
  const cloud = useCloudAccount();
  const migration=new URLSearchParams(useLocation().search).get('prenos')==='1';
  const canPair=cloud?.isAuthenticated&&cloud?.accountId&&cloud.owner?.accountId===cloud.accountId&&cloud.owner?.browserId;
  return <>
    <BackupControl key={cloud?.accountId || 'no-account'} cloud={cloud} />
    {migration && canPair && <HomeCupiLupiPairing key={'pair-'+cloud.accountId} cloud={cloud} />}
    {migration && !canPair && !cloud?.isLoading &&
      <p role="status">Na prenos otvor tento odkaz v prehliadači, kde je Laurička prihlásená a má uloženú zálohu.</p>}
  </>;
}
