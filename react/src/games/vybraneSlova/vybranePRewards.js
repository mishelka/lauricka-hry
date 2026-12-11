import { VYBRANE_B_GROUPS } from '../../data/vybraneBSlova.js';
import { VYBRANE_M_GROUPS } from '../../data/vybraneMSlova.js';
import { VYBRANE_P_GROUPS } from '../../data/vybranePSlova.js';

export function getVybranePBlockOutIndex(level) {
  if (!Number.isInteger(level) || level < 0 || level >= VYBRANE_P_GROUPS.length) return null;
  return VYBRANE_B_GROUPS.length + VYBRANE_M_GROUPS.length + level;
}
