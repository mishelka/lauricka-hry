import assert from 'node:assert/strict';
import test from 'node:test';
import { restoreLauraVybraneProgressOnce } from './lauraVybraneProgress.js';

const iPadSafari = { userAgent: 'Macintosh AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1', maxTouchPoints: 5 };

test('recovers the P level 5 unlock once and retains a local copy of the old records', () => {
  const original = {
    playerName: ' Laurička ',
    games: {
      vybraneP: { bestStars: 5, levelStars: Array(9).fill(5), levelPlays: [2, 1, 3] },
      vybraneR: { bestStars: 5, levelStars: [5, 5] },
      ratanie: { levelStars: [5, 3] }
    },
    oneTimeUnlocks: { previouslyApplied: true },
    smileys: ['reward']
  };
  const restored = restoreLauraVybraneProgressOnce(original, iPadSafari);
  assert.ok(restored.games.vybraneB.levelStars.length && restored.games.vybraneB.levelStars.every(stars => stars === 5));
  assert.ok(restored.games.vybraneM.levelStars.length && restored.games.vybraneM.levelStars.every(stars => stars === 5));
  assert.equal(restored.games.vybraneP.levelStars.length, original.games.vybraneP.levelStars.length);
  assert.deepEqual(restored.games.vybraneP.levelStars.slice(0, 6), [5, 5, 5, 5, 0, 0]);
  assert.ok(restored.games.vybraneR.levelStars.every(stars => stars === 0));
  assert.deepEqual(restored.games.vybraneP.levelPlays, original.games.vybraneP.levelPlays);
  assert.deepEqual(restored.games.ratanie, original.games.ratanie);
  assert.deepEqual(restored.smileys, original.smileys);
  const [backup] = Object.values(restored.localProgressBackups);
  assert.deepEqual(backup, { vybraneP: original.games.vybraneP, vybraneR: original.games.vybraneR });
  assert.equal(restored.oneTimeUnlocks.previouslyApplied, true);
  restored.games.vybraneP.levelStars[4] = 5;
  assert.equal(restoreLauraVybraneProgressOnce(restored, iPadSafari), null);
  assert.equal(restored.games.vybraneP.levelStars[4], 5);
});

test('only applies to Laurička in iPad Safari and keeps her partial stars on level 5', () => {
  const state = { playerName: 'Laura', games: { vybraneP: { levelStars: [5, 5, 5, 5, 3] } } };
  assert.equal(restoreLauraVybraneProgressOnce(state, { ...iPadSafari, maxTouchPoints: 0 }), null);
  assert.equal(restoreLauraVybraneProgressOnce(state, { ...iPadSafari, userAgent: 'iPad CriOS/140 Safari/604.1' }), null);
  assert.equal(restoreLauraVybraneProgressOnce({ ...state, playerName: 'Eva' }, iPadSafari), null);
  const mobileSafari = { userAgent: 'iPad AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' };
  assert.equal(restoreLauraVybraneProgressOnce(state, mobileSafari).games.vybraneP.levelStars[4], 3);
});
