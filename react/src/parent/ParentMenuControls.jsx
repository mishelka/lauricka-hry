import { useId, useRef, useState } from 'react';
import { ParentMasteryToggle, useParentMode } from './ParentMode';
import { PYRAMID_PLANTS } from '../games/matematika/pyramidPlants';
import { getMasteredPyramidLevels, loadGarden, PYRAMID_LEVEL_COUNT } from '../games/matematika/pyramidGarden';
import { NASOBILKA_PROGRESS_ID } from '../utils/adaptiveRepetition';
import { getAdaptiveProgress, getBestStars, getLevelStars, previewParentCurrentLevel } from '../utils/player';

function firstUnfinished(stars) {
  const index = stars.findIndex(value => value !== 5);
  return index < 0 ? stars.length + 1 : index + 1;
}

function LevelPicker({ label, current, count, onChange, caption, stars }) {
  return <div className="parent-menu-field">
    <select aria-label={`Aktuálny level: ${label}`} value={current} onChange={event => onChange(Number(event.target.value))}>
      {Array.from({ length: count }, (_, index) => <option value={index + 1} key={index}>
        {caption ? `${caption}: ` : ''}Level {index + 1} z {count}{stars[index] === 5 && index + 1 !== current ? ' · zvládnuté' : ''}
      </option>)}
      <option value={count + 1}>{caption ? `${caption}: ` : ''}Hotovo</option>
    </select>
  </div>;
}

export function ParentLevelPicker({ label, gameId, count, caption }) {
  const { drafts, stage } = useParentMode();
  const [savedStars] = useState(() => getLevelStars(gameId, count));
  const savedLevel = firstUnfinished(savedStars);
  const current = drafts[gameId]?.nextLevel ?? savedLevel;
  const stars = current === savedLevel ? savedStars : previewParentCurrentLevel(savedStars, current);
  return <LevelPicker label={label} count={count} current={current} caption={caption} stars={stars}
    onChange={nextLevel => stage(gameId, nextLevel === savedLevel ? null : { kind: 'level', gameId, nextLevel, count })} />;
}

export function ParentSingleGameToggle({ label, gameId }) {
  const { drafts, stage } = useParentMode();
  const [saved] = useState(() => getBestStars(gameId) === 5);
  return <ParentMasteryToggle label={label} mastered={drafts[gameId]?.mastered ?? saved}
    onChange={mastered => stage(gameId, mastered === saved ? null : { kind: 'single', gameId, mastered })} />;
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
  const { drafts, stage } = useParentMode();
  const [garden] = useState(() => loadGarden(getAdaptiveProgress(NASOBILKA_PROGRESS_ID)));
  const dialog = useRef(null);
  const heading = useId();
  const mastered = new Set(getMasteredPyramidLevels(garden));
  const savedIndex = firstUnfinished(Array.from({ length: PYRAMID_LEVEL_COUNT }, (_, i) => mastered.has(i + 1) ? 5 : 0));
  const index = drafts.pyramid?.nextLevel ?? savedIndex;
  if (index !== savedIndex) {
    for (let level = 1; level < index; level++) mastered.add(level);
    mastered.delete(index);
  }
  const finished = index > PYRAMID_LEVEL_COUNT;

  function choose(nextLevel) {
    stage('pyramid', nextLevel === savedIndex ? null : { kind: 'pyramid', nextLevel });
    dialog.current.close();
  }

  return <>
    <button className="parent-flower-open" type="button" aria-haspopup="dialog" aria-label="Aktuálny level: Kvietky"
      onClick={() => {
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
