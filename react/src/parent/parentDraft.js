import { getAdaptiveProgress, prepareParentPlayerChanges } from '../utils/player.js';
import { PYRAMID_STORAGE_KEY, writeGameStorageBatch } from '../utils/gameStorage.js';
import { NASOBILKA_PROGRESS_ID } from '../utils/adaptiveRepetition.js';
import { loadGarden, setParentPyramidCurrentLevel } from '../games/matematika/pyramidGarden.js';

export function saveParentDraft(drafts) {
  const changes = Object.values(drafts);
  if (!changes.length) return;
  const entries = [];
  const playerChanges = changes.filter(change => change.kind !== 'pyramid');
  if (playerChanges.length) entries.push(prepareParentPlayerChanges(playerChanges));
  const pyramid = changes.find(change => change.kind === 'pyramid');
  if (pyramid) {
    const practice = getAdaptiveProgress(NASOBILKA_PROGRESS_ID, { persistMigration: false });
    const garden = setParentPyramidCurrentLevel(loadGarden(practice), pyramid.nextLevel, practice);
    entries.push([PYRAMID_STORAGE_KEY, JSON.stringify(garden)]);
  }
  writeGameStorageBatch(entries);
}
