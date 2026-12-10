import { useId, useRef, useState } from 'react';
import { ParentMasteryToggle } from './ParentMode';
import { PYRAMID_PLANTS } from '../games/matematika/pyramidPlants';
import { getMasteredPyramidLevels, loadGarden, PYRAMID_LEVEL_COUNT, setParentPyramidCurrentLevel } from '../games/matematika/pyramidGarden';
import { PYRAMID_STORAGE_KEY, writeGameStorage } from '../utils/gameStorage';
import { NASOBILKA_PROGRESS_ID } from '../utils/adaptiveRepetition';
import { getAdaptiveProgress, getBestStars, getLevelStars, setParentCurrentLevel, setParentGameMastered } from '../utils/player';

function firstUnfinished(stars) {
  const index = stars.findIndex(value => value !== 5);
  return index < 0 ? stars.length + 1 : index + 1;
}

function LevelPicker({ label, current, count, onChange, caption, stars }) {
  const [failed, setFailed] = useState(false);
  return <div className="parent-menu-field">
    <select aria-label={`Aktuálny level: ${label}`} value={current} onChange={event => {
      setFailed(false);
      try { onChange(Number(event.target.value)); }
      catch { setFailed(true); }
    }}>
      {Array.from({ length: count }, (_, index) => <option value={index + 1} key={index}>
        {caption ? `${caption}: ` : ''}Level {index + 1} z {count}{stars[index] === 5 && index + 1 !== current ? ' · zvládnuté' : ''}
      </option>)}
      <option value={count + 1}>{caption ? `${caption}: ` : ''}Hotovo</option>
    </select>
    {failed && <small role="alert">Zmenu sa nepodarilo uložiť.</small>}
  </div>;
}

export function ParentLevelPicker({ label, gameId, count, caption }) {
  const [stars, setStars] = useState(() => getLevelStars(gameId, count));
  return <LevelPicker label={label} count={count} current={firstUnfinished(stars)} caption={caption} stars={stars}
    onChange={next => setStars(setParentCurrentLevel(gameId, next, count))} />;
}

export function ParentSingleGameToggle({ label, gameId }) {
  const [stars, setStars] = useState(() => getBestStars(gameId));
  return <ParentMasteryToggle label={label} mastered={stars === 5}
    onChange={value => setStars(setParentGameMastered(gameId, value))} />;
}

function FlowerPicture({ plant }) {
  if (plant.illustration) {
    return <span aria-hidden="true" className="parent-flower-picture" style={plant.illustration} />;
  }
  if (plant.photos?.[0]?.src) {
    return <img className="parent-flower-picture" src={plant.photos[0].src} alt="" loading="lazy" decoding="async" />;
  }
  return <span aria-hidden="true" className="parent-flower-picture parent-flower-sprite"
    style={{ backgroundImage: `url("${plant.sprite}")` }} />;
}

export function ParentPyramidPicker() {
  const progress = () => getAdaptiveProgress(NASOBILKA_PROGRESS_ID);
  const [garden, setGarden] = useState(() => loadGarden(progress()));
  const [failed, setFailed] = useState(false);
  const dialog = useRef(null);
  const heading = useId();
  const mastered = new Set(getMasteredPyramidLevels(garden));
  const index = firstUnfinished(Array.from({ length: PYRAMID_LEVEL_COUNT }, (_, i) => mastered.has(i + 1) ? 5 : 0));
  const finished = index > PYRAMID_LEVEL_COUNT;

  function choose(next) {
    try {
      if (next !== index) {
        const practice = progress();
        const updated = setParentPyramidCurrentLevel(loadGarden(practice), next, practice);
        writeGameStorage(PYRAMID_STORAGE_KEY, JSON.stringify(updated));
        setGarden(updated);
      }
      dialog.current.close();
    } catch { setFailed(true); }
  }

  return <>
    <button className="parent-flower-open" type="button" aria-haspopup="dialog" aria-label="Aktuálny level: Kvietky"
      onClick={() => {
        setFailed(false);
        dialog.current.showModal();
        dialog.current.querySelector('.parent-flower-options')?.scrollTo(0, 0);
      }}>
      {finished ? 'Hotovo' : `Level ${index} z ${PYRAMID_LEVEL_COUNT}`} <span aria-hidden="true">⌄</span>
    </button>
    <dialog ref={dialog} className="parent-flower-drawer" aria-labelledby={heading}>
      <div className="parent-flower-header">
        <h2 id={heading}>Kvietky: vyber aktuálny level</h2>
        <button type="button" onClick={() => dialog.current.close()} autoFocus>Zavrieť</button>
      </div>
      {failed && <p role="alert">Zmenu sa nepodarilo uložiť.</p>}
      <div className="parent-flower-options">
        {PYRAMID_PLANTS.map((plant, i) => {
          const level = i + 1;
          const current = index === level;
          return <button key={plant.id} type="button" className="parent-flower-option"
            aria-current={current ? 'true' : undefined} onClick={() => choose(level)}>
            <FlowerPicture plant={plant} />
            <strong>Level {level} · {plant.name}</strong>
            <small>{current ? 'Aktuálny' : mastered.has(level) ? 'Zvládnutý' : 'Nezvládnutý'}</small>
          </button>;
        })}
        <button type="button" className="parent-flower-option parent-flower-all"
          aria-current={finished ? 'true' : undefined} onClick={() => choose(PYRAMID_LEVEL_COUNT + 1)}>
          {finished ? 'Hotovo · všetky levely zvládnuté' : 'Označiť všetky levely ako zvládnuté'}
        </button>
      </div>
    </dialog>
  </>;
}
