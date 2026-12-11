import { useState } from 'react';
import { PORTABLE_PIN_LENGTH, PORTABLE_PIN_PATTERN, validatePinSetup } from './localProgressMigration';

// The caller provides a real account-creation operation. This view does not
// alter game storage, claim an existing account, or upload progress itself.
export default function LocalProgressPinSetup({ playerName, createAccount, onDefer, onSignIn }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const pin = data.get('pin');
    const invalid = validatePinSetup({ pin, confirmation: data.get('confirmation') });
    if (invalid || !name) {
      setError(invalid || 'Zadaj meno hráča.');
      return;
    }
    setError('');
    setPending(true);
    try {
      const result = await createAccount({ name, pin });
      if (result?.status === 'invalid-name') setError('Použi meno s písmenami alebo číslicami.');
      else if (result?.status === 'name-taken') setError('Toto meno už niekto používa. Vyber iné meno alebo sa prihlás.');
      else if (result?.status === 'weak-pin') setError('Vyber PIN, ktorý sa nedá ľahko uhádnuť.');
      else if (result?.status !== 'complete') setError('Účet sa zatiaľ nepodarilo vytvoriť. Pokrok ostal na tomto zariadení.');
    } catch {
      setError('Spojenie sa nepodarilo. Pokrok ostal na tomto zariadení.');
    } finally { setPending(false); }
  }

  return <section className="cloud-account" aria-labelledby="local-pin-heading">
    <h2 id="local-pin-heading">Ulož si svoj pokrok</h2>
    <p>Nastav si PIN a potom môžeš pokračovať v hre aj na inom zariadení.</p>
    <form className="cloud-account-form" onSubmit={submit}>
      <label>Meno hráča<input name="name" defaultValue={playerName} autoComplete="username" required disabled={pending} /></label>
      <label>Nový PIN<input name="pin" type="password" autoComplete="new-password" inputMode="numeric"
        minLength={PORTABLE_PIN_LENGTH} maxLength={PORTABLE_PIN_LENGTH} pattern={PORTABLE_PIN_PATTERN} required disabled={pending} /></label>
      <label>Zopakuj PIN<input name="confirmation" type="password" autoComplete="new-password" inputMode="numeric"
        minLength={PORTABLE_PIN_LENGTH} maxLength={PORTABLE_PIN_LENGTH} pattern={PORTABLE_PIN_PATTERN} required disabled={pending} /></label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={pending}>{pending ? 'Vytváram účet…' : 'Uložiť pokrok'}</button>
    </form>
    <button type="button" className="cloud-account-secondary" disabled={pending} onClick={onSignIn}>Už mám účet</button>{' '}
    <button type="button" className="cloud-account-secondary" disabled={pending} onClick={onDefer}>Neskôr</button>
  </section>;
}
