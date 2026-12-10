import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ParentMasteryToggle } from './ParentMode';
import { DOPLNOVACKY_B_GROUPS, DOPLNOVACKY_DTNL_GROUPS, SLOVA_YI_GROUPS } from '../data/tasks';
import { DELENIE_5_GROUPS } from '../data/delenie5Data';
import { NASOBENIE_5_GROUPS } from '../data/nasobenie5Data';
import { VYBRANE_B_GROUPS } from '../data/vybraneBSlova';
import { VYBRANE_M_GROUPS } from '../data/vybraneMSlova';
import { VYBRANE_P_GROUPS } from '../data/vybranePSlova';
import { VYBRANE_R_GROUPS } from '../data/vybraneRSlova';
import { VYBRANE_S_GROUPS } from '../data/vybraneSSlova';
import { VYBRANE_V_GROUPS } from '../data/vybraneVSlova';
import { VYBRANE_Z_GROUPS } from '../data/vybraneZSlova';
import { RATANIE_LEVEL_COUNT } from '../games/matematika/RatanieGame';
import { CUDZIE_LEVEL_COUNT } from '../games/slovencina/CudzieGame';
import { BLOCK_OUT_LEVELS } from '../games/odmeny/levels';
import { PYRAMID_PLANTS } from '../games/matematika/pyramidPlants';
import { getMasteredPyramidLevels, loadGarden, setPyramidLevelMastered } from '../games/matematika/pyramidGarden';
import { PYRAMID_STORAGE_KEY, writeGameStorage } from '../utils/gameStorage';
import { NASOBILKA_PROGRESS_ID } from '../utils/adaptiveRepetition';
import { getAdaptiveProgress, getBestStars, getLevelStars, setParentGameMastered } from '../utils/player';

const numbers = [
  ['/ratanie', 'Plus a mínus', 'ratanie', RATANIE_LEVEL_COUNT],
  ['/nasobenie-5', 'Násobenie do 5', 'nasobenie5', NASOBENIE_5_GROUPS.length],
  ['/delenie-5', 'Delenie do 5', 'delenie5', DELENIE_5_GROUPS.length],
  ['/kvietkova-pyramida', 'Kvietková pyramída', null, PYRAMID_PLANTS.length]
];
const words = [
  ['/yi', 'Mäkké a tvrdé', 'yi'],
  ['/obojake', 'Obojaké', 'obojake'],
  ['/slova', 'Slová', 'slovaYi', SLOVA_YI_GROUPS.length || 1],
  ['/cudzie', 'Cudzie slová', 'cudzie', CUDZIE_LEVEL_COUNT]
];
const fill = [
  ['/doplnovacky/dtnl', 'Doplňovačky DTNL', 'doplnovacky_dtnl', DOPLNOVACKY_DTNL_GROUPS.length],
  ['/doplnovacky/b', 'Doplňovačky B', 'doplnovacky_b', DOPLNOVACKY_B_GROUPS.length]
];
const selectedWords = Object.entries({
  b: VYBRANE_B_GROUPS, m: VYBRANE_M_GROUPS, p: VYBRANE_P_GROUPS, r: VYBRANE_R_GROUPS,
  s: VYBRANE_S_GROUPS, v: VYBRANE_V_GROUPS, z: VYBRANE_Z_GROUPS
}).map(([letter, groups]) => [`/vybrane-${letter}`, `Vybrané slová po ${letter.toUpperCase()}`, `vybrane${letter.toUpperCase()}`, groups.length]);
const rewards = [['/block-out', 'Block Out', 'blockOut', BLOCK_OUT_LEVELS.length]];
const groups = [
  ['Matematika', numbers], ['Slovenčina', words], ['Doplňovačky', fill],
  ['Vybrané slová', selectedWords], ['Odmeny', rewards]
];
const allGames = groups.flatMap(([, games]) => games);
const gardenProgress = () => getAdaptiveProgress(NASOBILKA_PROGRESS_ID);

function GameLinks({ lists }) {
  return lists.map(([title, games]) => <section key={title}>
    <h2>{title}</h2>
    <ul className="parent-progress-grid">
      {games.map(([path, label]) => <li key={path}><Link to={path}>{label}</Link></li>)}
    </ul>
  </section>);
}

function LevelControls({ title, gameId, count }) {
  const [stars, setStars] = useState(() => count ? getLevelStars(gameId, count) : [getBestStars(gameId)]);
  return <ul className="parent-progress-grid">
    {stars.map((value, index) => {
      const label = count ? `Level ${index + 1}` : title;
      return <li key={index}>
        <strong>{label}</strong>
        <ParentMasteryToggle label={label} mastered={value === 5}
          {...(count ? {gameId, levelIndex: index, levelCount: count, onUpdate: setStars}
            : {onChange: mastered => setStars([setParentGameMastered(gameId, mastered)])})} />
      </li>;
    })}
  </ul>;
}

function PyramidControls() {
  const [garden, setGarden] = useState(() => loadGarden(gardenProgress()));
  const mastered = getMasteredPyramidLevels(garden);
  return <ul className="parent-progress-grid">
    {PYRAMID_PLANTS.map((plant, index) => {
      const label = `Level ${index + 1}: ${plant.name}`;
      return <li key={plant.id}><strong>{label}</strong>
        <ParentMasteryToggle label={label} mastered={mastered.includes(index + 1)}
          onChange={value => {
            const updated = setPyramidLevelMastered(loadGarden(gardenProgress()), index + 1, value);
            writeGameStorage(PYRAMID_STORAGE_KEY, JSON.stringify(updated));
            setGarden(updated);
          }} />
      </li>;
    })}
  </ul>;
}

export default function ParentProgressView() {
  const { pathname } = useLocation();
  const normalizedPath = pathname.replace(/\/+$/, '').replace(/^(\/nasobenie|\/delenie)-3$/, '$1-5');
  const game = allGames.find(([path]) => path === normalizedPath);
  return <section className="parent-progress" aria-labelledby="parent-progress-heading">
    <h2 id="parent-progress-heading">Rodičovský mód</h2>
    <p>Tu môžeš označiť alebo odznačiť zvládnuté úrovne. Ak chceš hrať, vypni rodiča hore.</p>
    {!game ? (normalizedPath === '/doplnovacky'
      ? <GameLinks lists={[['Doplňovačky', fill]]} />
      : <GameLinks lists={groups} />)
      : <section aria-label={game[1]}>
        {game[2] ? <LevelControls key={game[0]} title={game[1]} gameId={game[2]} count={game[3]} />
          : <PyramidControls />}
      </section>}
  </section>;
}
