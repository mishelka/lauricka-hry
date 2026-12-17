/** Persist only this device's save under the currently authenticated owner. */
export async function saveOwnedProgress({ accountId, browserId, stillOwns, readSnapshot, save, lastSaved, force = false }) {
  if (!stillOwns()) return { state: 'not_ready' };
  const snapshot = readSnapshot();
  const serialized = JSON.stringify(snapshot);
  if (!force && lastSaved === serialized) return { state: 'unchanged' };
  const updatedAt = await save({ accountId, browserId, snapshot });
  if (!stillOwns()) return { state: 'not_ready' };
  if (!Number.isFinite(updatedAt) || updatedAt <= 0) throw new Error('Zálohu nepotvrdil server.');
  return { state: 'saved', updatedAt, serialized };
}
