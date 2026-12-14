import type { ComponentType } from "react";
import * as legacy from "../../react/src/games/index.js";
import { getLevelStars } from "../../react/src/utils/player.js";
import { wordSections } from "../features/prototype/wordsResume";
import { PreschoolMath } from "./PreschoolMath";
import { PreschoolLetters } from "./PreschoolLetters";

type Subject = "matematika" | "slovencina" | "odmeny";
type GameDefinition = { route: `/${string}`; title: string; subject: Subject; component: ComponentType };
export const gameRoutes = [
  { route: "/predskolske-ratanie", title: "Plus a mínus do 10", subject: "matematika", component: PreschoolMath },
  { route: "/predskolske-pismenka", title: "Písmenká", subject: "slovencina", component: PreschoolLetters },
  { route: "/ratanie", title: "Plus a mínus", subject: "matematika", component: legacy.RatanieGame },
  { route: "/adaptivne-opakovanie", title: "Krát a deleno", subject: "matematika", component: legacy.AdaptivneOpakovanieGame },
  { route: "/kvietkova-pyramida", title: "Kvietky", subject: "matematika", component: legacy.PyramidGardenGame },
  { route: "/nasobenie-5", title: "Násobenie do 5", subject: "matematika", component: legacy.Nasobenie5Game },
  { route: "/delenie-5", title: "Delenie do 5", subject: "matematika", component: legacy.Delenie5Game },
  { route: "/yi", title: "Mäkké či tvrdé?", subject: "slovencina", component: legacy.YiGame },
  { route: "/obojake", title: "Mäkké, tvrdé, obojaké", subject: "slovencina", component: legacy.ObojakeGame },
  { route: "/slova", title: "Doplň i/y", subject: "slovencina", component: legacy.SlovaYiGame },
  { route: "/cudzie", title: "Cudzie slová", subject: "slovencina", component: legacy.CudzieGame },
  { route: "/doplnovacky", title: "i/y po spoluhláskach", subject: "slovencina", component: legacy.DoplnovackyMenu },
  { route: "/doplnovacky/dtnl", title: "Doplňovačky: d, t, n, l", subject: "slovencina", component: legacy.DoplnovackyDtnlGame },
  { route: "/doplnovacky/b", title: "Doplňovačky po B", subject: "slovencina", component: legacy.DoplnovackyBGame },
  { route: "/vybrane-b", title: "Vybrané slová po B", subject: "slovencina", component: legacy.VybraneBGame },
  { route: "/vybrane-m", title: "Vybrané slová po M", subject: "slovencina", component: legacy.VybraneMGame },
  { route: "/vybrane-p", title: "Vybrané slová po P", subject: "slovencina", component: legacy.VybranePGame },
  { route: "/vybrane-r", title: "Vybrané slová po R", subject: "slovencina", component: legacy.VybraneRGame },
  { route: "/vybrane-s", title: "Vybrané slová po S", subject: "slovencina", component: legacy.VybraneSGame },
  { route: "/vybrane-v", title: "Vybrané slová po V", subject: "slovencina", component: legacy.VybraneVGame },
  { route: "/vybrane-z", title: "Vybrané slová po Z", subject: "slovencina", component: legacy.VybraneZGame },
  { route: "/vybrane-opakovanie", title: "Opakovanie vybraných slov", subject: "slovencina", component: legacy.VybraneOpakovanieGame },
  { route: "/block-out", title: "Block Out!", subject: "odmeny", component: legacy.BlockOutGame },
] as const satisfies readonly GameDefinition[];
export type GameRoute = typeof gameRoutes[number]["route"];

export function getPlayableRoute(path: string) {
  const match = /^\/vybrane-([bmprsvz])$/.exec(path);
  if (!match) return path;
  const index = wordSections.findIndex(section => section.route === path);
  const unlocked = wordSections.slice(0, index).every(({ id, total }) => {
    const stars: number[] = getLevelStars(id, total);
    return stars.filter(value => value === 5).length === total;
  });
  return unlocked ? path : "/vybrane-b";
}
