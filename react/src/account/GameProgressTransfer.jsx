import { useState } from 'react';
import { exportGameProgress, GAME_TRANSFER_LIMIT, importGameProgress, previewGameTransfer, readPreviousGameProgress } from '../utils/gameStorage';

export default function GameProgressTransfer({ accountId }) {
  const [pendingFile, setPendingFile] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  function downloadProgress(file, filename = 'laurickine-hry-pokrok.json') {
    setError('');
    try {
      const progress = file ?? exportGameProgress(accountId);
      previewGameTransfer(progress, accountId);
      const url = URL.createObjectURL(new Blob([progress], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setStatus('Súbor nájdeš v stiahnutých súboroch. Prenes ho na druhé zariadenie.');
    } catch (error) {
      setError(error.message);
    }
  }

  const recovery = readPreviousGameProgress(accountId);

  return <section className="game-progress-transfer">
    <h3>Prenos pokroku</h3>
    <p>Na tablete stiahni pokrok. Na telefóne sa prihlás do toho istého účtu a otvor stiahnutý súbor.</p>
    <button className="cloud-account-secondary" type="button" onClick={() => downloadProgress()}>Stiahnuť pokrok</button>
    {recovery && <button className="cloud-account-secondary" type="button"
      onClick={() => downloadProgress(recovery, 'laurickine-hry-pred-prenosom.json')}>Stiahnuť pokrok spred prenosu</button>}
    <label className="game-progress-file">Načítať pokrok zo súboru
      <input type="file" accept=".json,application/json" onChange={async event => {
        const input = event.currentTarget;
        const file = input.files[0];
        input.value = '';
        setPendingFile(null);
        setError('');
        setStatus('');
        if (!file) return;
        try {
          if (file.size > GAME_TRANSFER_LIMIT) throw new Error('Súbor je príliš veľký.');
          const raw = await file.text();
          previewGameTransfer(raw, accountId);
          setPendingFile(raw);
        } catch (error) {
          setError(error.message);
        }
      }} />
    </label>
    {pendingFile && <>
      <p>Spojíme získané hviezdičky, smajlíky a pokrok v násobilke. Pri Kvietkoch vyberieme ďalej rozohratú zbierku. Pred zmenou uložíme kópiu tvojich súčasných údajov.</p>
      <button type="button" onClick={() => {
        try {
          if (importGameProgress(pendingFile, accountId)) window.location.reload();
          else {
            setPendingFile(null);
            setStatus('V zálohe nie je ďalší pokrok na pridanie.');
          }
        } catch {
          setError('Pokrok sa nepodarilo uložiť. Pôvodný súbor si ponechaj a skús to znova.');
        }
      }}>Zlúčiť pokrok zo súboru</button>
      <button className="cloud-account-secondary" type="button" onClick={() => setPendingFile(null)}>Zrušiť</button>
    </>}
    {status && <p role="status">{status}</p>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
