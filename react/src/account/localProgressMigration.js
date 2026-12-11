import { hasLocalGameProgress } from './automaticProgress.js';

// Local data is evidence of progress, never of ownership of an online account.
export function getLocalMigrationOffer({ snapshot, hasAccountOwner }) {
  if (hasAccountOwner || !hasLocalGameProgress(snapshot, { protectUnknown: false })) return null;

  let playerName = '';
  try {
    const value = JSON.parse(snapshot.player ?? '{}');
    playerName = typeof value?.playerName === 'string' ? value.playerName.trim() : '';
  } catch { /* a recognized legacy game may still have progress */ }

  return { playerName };
}

export const PORTABLE_PIN_LENGTH = 4;
export const PORTABLE_PIN_PATTERN = '[0-9]{4}';

export function validatePinSetup({ pin, confirmation }) {
  if (typeof pin !== 'string' || !/^[0-9]{4}$/.test(pin)) return 'Zadaj presne štyri číslice.';
  if (pin !== confirmation) return 'Zadané PIN-y sa nezhodujú.';
  return null;
}
