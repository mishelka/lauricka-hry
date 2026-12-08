import { VYBRANE_B_GROUPS } from '../data/vybraneBSlova.js';
import { VYBRANE_M_GROUPS } from '../data/vybraneMSlova.js';
import { VYBRANE_P_GROUPS } from '../data/vybranePSlova.js';
import { VYBRANE_R_GROUPS } from '../data/vybraneRSlova.js';
import { VYBRANE_S_GROUPS } from '../data/vybraneSSlova.js';
import { VYBRANE_V_GROUPS } from '../data/vybraneVSlova.js';
import { VYBRANE_Z_GROUPS } from '../data/vybraneZSlova.js';
import { isLauraPlayer } from './lauraMathProgress.js';

const CORRECTION_ID = 'laura_ipad_vybrane_p_level_5_v1';
const GROUPS = {
  vybraneB: VYBRANE_B_GROUPS,
  vybraneM: VYBRANE_M_GROUPS,
  vybraneP: VYBRANE_P_GROUPS,
  vybraneR: VYBRANE_R_GROUPS,
  vybraneS: VYBRANE_S_GROUPS,
  vybraneV: VYBRANE_V_GROUPS,
  vybraneZ: VYBRANE_Z_GROUPS
};

export function restoreLauraVybraneProgressOnce(state, { userAgent = '', maxTouchPoints = 0 } = {}) {
  const iPad = /iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  const safari = /Version\/[\d.]+.*Safari\//.test(userAgent);
  if (!iPad || !safari || !isLauraPlayer(state.playerName) || state.oneTimeUnlocks?.[CORRECTION_ID]) return null;

  const games = { ...state.games };
  const previousGames = {};
  for (const [gameId, groups] of Object.entries(GROUPS)) {
    const previous = games[gameId];
    if (previous) previousGames[gameId] = previous;

    const finished = gameId === 'vybraneB' || gameId === 'vybraneM' ? groups.length : gameId === 'vybraneP' ? 4 : 0;
    const levelStars = groups.map((_, index) => index < finished ? 5 : 0);
    const fifth = previous?.levelStars?.[4];
    if (gameId === 'vybraneP' && Number.isInteger(fifth) && fifth > 0 && fifth < 5) levelStars[4] = fifth;
    games[gameId] = { ...previous, bestStars: Math.max(0, ...levelStars), levelStars };
  }

  return {
    ...state,
    games,
    oneTimeUnlocks: { ...state.oneTimeUnlocks, [CORRECTION_ID]: true },
    localProgressBackups: { ...state.localProgressBackups, [CORRECTION_ID]: previousGames }
  };
}
