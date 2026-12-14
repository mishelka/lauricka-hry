import { VYBRANE_B_GROUPS } from "../../../react/src/data/vybraneBSlova.js";
import { VYBRANE_M_GROUPS } from "../../../react/src/data/vybraneMSlova.js";
import { VYBRANE_P_GROUPS } from "../../../react/src/data/vybranePSlova.js";
import { VYBRANE_R_GROUPS } from "../../../react/src/data/vybraneRSlova.js";
import { VYBRANE_S_GROUPS } from "../../../react/src/data/vybraneSSlova.js";
import { VYBRANE_V_GROUPS } from "../../../react/src/data/vybraneVSlova.js";
import { VYBRANE_Z_GROUPS } from "../../../react/src/data/vybraneZSlova.js";

const groups = [
  ["B", VYBRANE_B_GROUPS.length], ["M", VYBRANE_M_GROUPS.length],
  ["P", VYBRANE_P_GROUPS.length], ["R", VYBRANE_R_GROUPS.length],
  ["S", VYBRANE_S_GROUPS.length], ["V", VYBRANE_V_GROUPS.length],
  ["Z", VYBRANE_Z_GROUPS.length],
] as const;

export const wordSections = groups.map(([letter, total]) => ({
  letter, total, id: `vybrane${letter}`, route: `/vybrane-${letter.toLowerCase()}`,
}));

export function getWordProgress(readStars: (id: string) => readonly number[]) {
  return wordSections.map(section => {
    const stars = readStars(section.id).slice(0, section.total);
    const completed = stars.filter(value => value === 5).length;
    // Match the game picker: only a consecutive run of mastered levels unlocks the next one.
    let level = 1;
    while (level < section.total && stars[level - 1] === 5) level++;
    const levels = Array.from({ length: section.total }, (_, index) => stars[index] === 5);
    return { ...section, level, completed, levels, started: stars.some(value => value > 0) };
  });
}

export function getWordsResume(readStars: (id: string) => readonly number[]) {
  const sections = getWordProgress(readStars);
  const firstIncomplete = sections.find(section => section.completed < section.total);
  return {
    ...((firstIncomplete ?? sections.at(-1))!),
    started: sections.some(section => section.started),
  };
}

