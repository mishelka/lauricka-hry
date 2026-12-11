import { useSyncExternalStore } from 'react';
import { GAME_STORAGE_EVENT } from './gameStorage';
import { getPlayerName } from './player';

function subscribe(notify) {
  window.addEventListener(GAME_STORAGE_EVENT, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(GAME_STORAGE_EVENT, notify);
    window.removeEventListener('storage', notify);
  };
}

export function usePlayerName() {
  return useSyncExternalStore(subscribe, getPlayerName, () => '');
}
