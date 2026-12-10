import { useState } from 'react';
import { useConvex, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { importGameProgress, previewGameTransfer, serializeGameTransfer } from '../utils/gameStorage';

const backupDate = new Intl.DateTimeFormat('sk-SK', { dateStyle: 'medium', timeStyle: 'short' });

export default function CloudRestore({ accountId, browserId }) {
  const convex = useConvex();
  const backups = useQuery(api.gameBackups.listForAccount, {});
  const [backupId, setBackupId] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [transfer, setTransfer] = useState(null);

  async function loadBackup(event) {
    event.preventDefault();
    if (!backupId || pending) return;
    setError('');
    setStatus('');
    setPending(true);
    try {
      const snapshot = await convex.query(api.gameBackups.readForAccount, { backupId });
      if (!snapshot) throw new Error('Záloha už nie je dostupná.');
      const raw = serializeGameTransfer(accountId, snapshot);
      previewGameTransfer(raw, accountId);
      setTransfer(raw);
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  return <section className="game-progress-transfer">
    <h3>Obnovenie z cloudovej zálohy</h3>
    {backups === undefined ? <p role="status">Načítavam zálohy…</p>
      : backups.length === 0 ? <p>V tomto účte ešte nie je žiadna cloudová záloha.</p>
        : <form className="cloud-account-form" onSubmit={loadBackup}>
          <label>Zariadenie a čas zálohy
            <select value={backupId} disabled={pending} onChange={event => {
              setBackupId(event.target.value);
              setTransfer(null);
              setError('');
              setStatus('');
            }} required>
              <option value="">Vyber zálohu</option>
              {backups.map(item => (
                <option key={item.id} value={item.id}>
                  {item.browserId === browserId ? 'Tento prehliadač' : 'Iné zariadenie'} · {backupDate.format(item.updatedAt)}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={!backupId || pending}>{pending ? 'Načítavam…' : 'Načítať zálohu'}</button>
        </form>}
    {transfer && <>
      <p>Pokrok zo zálohy spojíme s tým, čo máš uložené v tomto prehliadači. Pred zmenou uložíme miestnu kópiu.</p>
      <button type="button" onClick={() => {
        try {
          if (importGameProgress(transfer, accountId)) window.location.reload();
          else {
            setTransfer(null);
            setStatus('V zálohe nie je ďalší pokrok na pridanie.');
          }
        } catch (error) {
          setError(error.message);
        }
      }}>Zlúčiť pokrok zo zálohy</button>
      <button className="cloud-account-secondary" type="button" onClick={() => setTransfer(null)}>Zrušiť</button>
    </>}
    {status && <p role="status">{status}</p>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
