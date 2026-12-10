import { useState } from 'react';
import { exportGameProgress, GAME_TRANSFER_LIMIT, importGameProgress, previewGameTransfer } from '../utils/gameStorage';

export default function GameProgressTransfer({ accountId }) {
  const [pendingFile, setPendingFile] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  function downloadProgress() {
    setError('');
    try {
      const file = exportGameProgress(accountId);
      previewGameTransfer(file, accountId);
      const url = URL.createObjectURL(new Blob([file], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'laurickine-hry-pokrok.json';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setStatus('Súbor nájdeš v stiahnutých súboroch. Prenes ho na druhé zariadenie.');
    } catch (error) {
      setError(error.message);
    }
  }

  return <section className="game-progress-transfer">
    <h3>Prenos pokroku</h3>
    <p>Na tablete stiahni pokrok. Na telefóne sa prihlás do toho istého účtu a otvor stiahnutý súbor.</p>
    <button className="cloud-account-secondary" type="button" onClick={downloadProgress}>Stiahnuť pokrok</button>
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
      <p>Týmto nahradíš pokrok iba v tomto prehliadači. Pokrok na tablete sa nezmení. Ak si už na tomto zariadení hrala, najprv si odlož jeho pokrok tlačidlom vyššie.</p>
      <button type="button" onClick={() => {
        try {
          importGameProgress(pendingFile, accountId);
          window.location.reload();
        } catch {
          setError('Pokrok sa nepodarilo uložiť. Pôvodný súbor si ponechaj a skús to znova.');
        }
      }}>Použiť pokrok zo súboru</button>
      <button className="cloud-account-secondary" type="button" onClick={() => setPendingFile(null)}>Zrušiť</button>
    </>}
    {status && <p role="status">{status}</p>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
