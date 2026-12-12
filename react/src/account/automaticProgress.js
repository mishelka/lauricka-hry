import { readGameSnapshot, replaceProgressFromAccount } from '../utils/gameStorage.js';
import { updateLauraServerMultiplication } from '../utils/lauraMathProgress.js';

const hasItems = value => Boolean(value && typeof value === 'object' && Object.keys(value).length);
const anyPositive = array => Array.isArray(array) && array.some(n => Number(n) > 0);

// Migrations initialize empty records even before a player has started a game.
// Treat unrecognized or unreadable local progress conservatively.
export function hasLocalGameProgress(snapshot, { protectUnknown = true } = {}) {
  for (const [field, raw] of Object.entries(snapshot || {})) {
    if (!/^(player|pyramid|yiStars(?:V1)?|obojakeStars(?:V1)?|ratanieStars(?:V1)?|slovaLevels(?:V1)?|slovaGameV1)$/.test(field)) continue;
    try {
      const value = JSON.parse(raw);
      if (field === 'player') {
        if (!value || Array.isArray(value) || typeof value !== 'object') { if (protectUnknown) return true; continue; }
        if (protectUnknown && typeof value.playerName === 'string' && value.playerName.trim()) return true;
        if (hasItems(value.smileys) || hasItems(value.localProgressBackups)) return true;
        for (const game of Object.values(value.games || {})) {
          if (!game || typeof game !== 'object') { if (protectUnknown) return true; continue; }
          if (game.bestStars > 0 || anyPositive(game.levelStars) || anyPositive(game.levelPlays) ||
              hasItems(game.savedStates) || hasItems(game.adaptive) ||
              game.parentEditedBest || hasItems(game.parentEditedLevels)) return true;
        }
      } else if (field === 'pyramid') {
        if (!value || Array.isArray(value) || typeof value !== 'object') { if (protectUnknown) return true; continue; }
        if (value.flowers > 0 || hasItems(value.solved) || hasItems(value.missed) ||
            Array.isArray(value.masteredLevels) || hasItems(value.parentSavedBoards)) return true;
      } else if (/Stars/.test(field)) {
        if (Number(value) > 0) return true;
      } else if (/Levels/.test(field)) {
        if (anyPositive(value)) return true;
      } else if (hasItems(value)) return true;
    } catch { if (protectUnknown) return true; }
  }
  return false;
}

// Called before the first upload in an authenticated session. If the read fails,
// callers must keep uploads disabled rather than seed over an existing backup.
export async function activateProgressAccount({ accountId, ownerKey, readOwner, stillSignedIn, listBackups, readBackup, readAccountLogin }) {
  if (!stillSignedIn()) return null;
  const backups = await listBackups(accountId);
  if (!Array.isArray(backups)) throw new Error('Server returned an invalid backup list.');
  let snapshot = null;
  for (const backup of backups) {
    if (!stillSignedIn()) return null;
    const candidate = await readBackup(backup.id, accountId);
    if (!stillSignedIn()) return null;
    if (candidate == null) continue;
    // The latest server snapshot is authoritative even when it legitimately
    // contains no progress. Never seed unrelated local data over a stored save.
    snapshot = candidate;
    break;
  }
  if (!stillSignedIn()) return null;
  if (!snapshot && backups.length) throw new Error('Server backup changed before it could be read.');
  let updatedSnapshot = false;
  if (snapshot?.player && readAccountLogin) {
    const username = await readAccountLogin();
    if (!stillSignedIn()) return null;
    const player = JSON.parse(snapshot.player);
    const updated = updateLauraServerMultiplication(player, username);
    if (updated !== player) {
      snapshot = { ...snapshot, player: JSON.stringify(updated) };
      updatedSnapshot = true;
    }
  }
  const existing = readOwner();
  const switching = Boolean(existing && existing.accountId !== accountId);
  const owner = !existing || switching ? { accountId, browserId: crypto.randomUUID() } : existing;
  // A successful empty listing means this account starts fresh. Preserve the
  // displaced progress locally, but never upload it into the signed-in account.
  replaceProgressFromAccount({ accountId, snapshot, previousAccountId: existing?.accountId, ownerKey, owner });
  return { owner, seed: !snapshot || updatedSnapshot, baseline: JSON.stringify(readGameSnapshot()) };
}
