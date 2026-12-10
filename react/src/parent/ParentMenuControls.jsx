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

function LevelPicker({ label, through, count, onChange, caption }) {
  const prefix = caption ? `${caption}: ` : '';
  return <div className="parent-menu-field">
    <select aria-label={`Zvládnuté po level: ${label}`} value={through} onChange={event => onChange(Number(event.target.value))}>
      <option value={0}>{prefix}Zatiaľ žiadny</option>
      {Array.from({ length: count }, (_, index) => <option value={index + 1} key={index}>
        {prefix}Po level {index + 1} z {count}
      </option>)}
    </select>
  </div>;
}

export function ParentLevelPicker({ label, gameId, count, caption }) {
  const { drafts, stage } = useParentMode();
  const [savedStars] = useState(() => getLevelStars(gameId, count));
  const savedLevel = firstUnfinished(savedStars);
  const next = drafts[gameId]?.nextLevel ?? savedLevel;
  return <LevelPicker label={label} count={count} through={next - 1} caption={caption}
    onChange={through => {
      const nextLevel = through + 1;
      const changed = previewParentCurrentLevel(savedStars, nextLevel).some((value, i) => value !== savedStars[i]);
      stage(gameId, changed ? { kind: 'level', gameId, nextLevel, count } : null);
    }} />;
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
  const savedMastered = getMasteredPyramidLevels(garden);
  const savedSet = new Set(savedMastered);
  const savedThrough = firstUnfinished(Array.from({ length: PYRAMID_LEVEL_COUNT }, (_, i) => savedSet.has(i + 1) ? 5 : 0)) - 1;
  const through = drafts.pyramid ? drafts.pyramid.nextLevel - 1 : savedThrough;
  const mastered = drafts.pyramid ? new Set(Array.from({ length: through }, (_, i) => i + 1)) : savedSet;

  function choose(level) {
    const changed = savedMastered.length !== level || savedMastered.some((value, i) => value !== i + 1);
    stage('pyramid', changed ? { kind: 'pyramid', nextLevel: level + 1 } : null);
    dialog.current.close();
  }

  return <>
    <button className="parent-flower-open" type="button" aria-haspopup="dialog" aria-label="Zvládnuté po level: Kvietky"
      onClick={() => {
        dialog.current.showModal();
        dialog.current.querySelector('.parent-flower-options')?.scrollTo(0, 0);
      }}>
      {through ? `Po level ${through} z ${PYRAMID_LEVEL_COUNT}` : 'Zatiaľ žiadny'} <span aria-hidden="true">⌄</span>
    </button>
    <dialog ref={dialog} className="parent-flower-drawer" aria-labelledby={heading}>
      <div className="parent-flower-header">
        <h2 id={heading}>Kvietky: zvládnuté po level</h2>
        <button type="button" onClick={() => dialog.current.close()} autoFocus>Zavrieť</button>
      </div>
      <div className="parent-flower-options">
        <button type="button" className="parent-flower-option parent-flower-all"
          aria-current={through === 0 ? 'true' : undefined} onClick={() => choose(0)}>Zatiaľ žiadny zvládnutý level</button>
        {PYRAMID_PLANTS.map((plant, i) => {
          const level = i + 1;
          const current = through === level;
          return <button key={plant.id} type="button" className="parent-flower-option"
            aria-current={current ? 'true' : undefined} onClick={() => choose(level)}>
            <FlowerPicture plant={plant} />
            <strong>Level {level} · {plant.name}</strong>
            <small>{mastered.has(level) ? 'Zvládnutý' : 'Nezvládnutý'}</small>
          </button>;
        })}
      </div>
    </dialog>
  </>;
}
