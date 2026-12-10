import { useParentMode, ParentMasteryToggle } from '../../parent/ParentMode';
import { PYRAMID_STORAGE_KEY, writeGameStorage } from '../../utils/gameStorage';
import { useEffect, useRef, useState } from 'react';
import { GARDEN_GROWTH_START, GARDEN_WATER_START, learningSounds } from '../../utils/learningSounds';
import { NASOBILKA_PROGRESS_ID } from '../../utils/adaptiveRepetition';
import { getAdaptiveProgress, recordNasobilkaAnswer } from '../../utils/player';
import { PYRAMID_PLANTS } from './pyramidPlants';
import {
  activePyramidRow, getMasteredPyramidLevels, getPyramidFact, getPyramidFlowerCount, getPyramidLevel,
  getPyramidMaxTable, getPyramidRoundSize, loadGarden, plantPyramid, PYRAMID_LEVEL_COUNT, saveGarden, setPyramidLevelMastered, waterPlant
} from './pyramidGarden';
import styles from './PyramidGardenGame.module.scss';

const STAGES = ['Semiačko', 'Prvé lístky', 'Púčik', 'Rozkvitnutý kvietok', 'Rastlinka v plnom kvete'];

function practiceProgress() {
  return getAdaptiveProgress(NASOBILKA_PROGRESS_ID);
}

function Watering() {
  return (
    <span className={styles.watering}>
      <span className={styles.wateringCan}>
        <span className={styles.canHandle} />
        <span className={styles.canSpout} />
        <span className={styles.canBody} />
      </span>
      {[-5, 5, 13, -2, 8, 2].map((drift, index) => (
        <span className={styles.waterDrop} key={drift}
              style={{ '--delay': `${GARDEN_WATER_START + index * 85}ms`, '--drift': `${drift}cqw` }} />
      ))}
    </span>
  );
}

function Plant({ flower, stage, solved, watering, justGrew }) {
  const position = [null, '0 0', '100% 0', '0 100%', '100% 100%'][stage];
  return (
    <div className={styles.plant} aria-hidden="true" data-stage={stage}
         style={{ '--growth': `${Math.min(100, 85 + solved * 1.5)}%` }}>
      {stage === 4 && <span className={styles.bloomAura} />}
      <span className={styles.soil} />
      {stage === 0 ? <span className={styles.seed} /> : (
        <span className={styles.sprout}
              style={stage === 4 && flower.illustration ? flower.illustration : { backgroundImage: `url("${flower.sprite}")`, backgroundPosition: position }} />
      )}
      {stage === 4 && (
        <span className={styles.bloomStars}>
          <span /><span /><span />
        </span>
      )}
      {justGrew && (
        <span className={styles.growthStars} key={solved}>
          <span /><span /><span />
        </span>
      )}
      {watering > 0 && <Watering key={watering} />}
    </div>
  );
}

function PlantDetails({ plant, onClose }) {
  const dialog = useRef(null);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  return (
    <dialog className={styles.plantDetails} ref={dialog} onClose={onClose} aria-labelledby="plant-details-name">
      <header className={styles.detailHeading}>
        <div>
          <h2 id="plant-details-name">{plant.name}</h2>
          <i lang="la">{plant.scientificName}</i>
        </div>
        <button className={styles.primary} type="button" onClick={() => dialog.current.close()}>Zavrieť</button>
      </header>
      {plant.facts && <div className={styles.detailNotes}>
        <h3>Zaujímavosti</h3>
        <ul className={styles.facts}>
          {plant.facts.map(fact => <li key={fact}>{fact}</li>)}
        </ul>
        <a href={plant.source} target="_blank" rel="noreferrer">Viac v atlase rastlín</a>
      </div>}
      {plant.photos && <div className={styles.photoGallery}>
        {plant.photos.map((photo, index) => (
          <figure key={photo.src}>
            <a href={photo.source} target="_blank" rel="noreferrer">
              <img src={photo.src} alt={photo.alt}
                   loading={index === 0 ? 'eager' : 'lazy'} />
            </a>
            <figcaption>
              <span><a href={photo.source} target="_blank" rel="noreferrer">{photo.author}</a>
                {' · '}<a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a></span>
            </figcaption>
          </figure>
        ))}
      </div>}

        {plant.illustration && <div className={styles.detailIllustration} style={plant.illustration} role="img" aria-label={`Ilustrácia – ${plant.name}`} />}
    </dialog>
  );
}

function getStage(solved, total) {
  if (solved === 0) return 0;
  if (solved === total) return 4;
  if (solved / total >= .7) return 3;
  if (solved / total >= .4) return 2;
  return 1;
}

export default function PyramidGardenGame() {
  const { enabled: parentMode } = useParentMode();
  const [garden, setGarden] = useState(() => loadGarden(practiceProgress()));
  const [selected, setSelected] = useState(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [watering, setWatering] = useState(0);
  const [plantGrowth, setPlantGrowth] = useState(() => ({ solved: garden.solved.length, animate: false }));
  const [plantDetails, setPlantDetails] = useState(null);
  const answerField = useRef(null);
  const nextSeed = useRef(null);
  const growthTimers = useRef(new Set());
  useEffect(() => {
    const timers = growthTimers.current;
    return () => timers.forEach(clearTimeout);
  }, []);
  const row = activePyramidRow(garden);
  const roundSize = getPyramidRoundSize(garden);
  const level = getPyramidLevel(garden);
  const masteredLevels = getMasteredPyramidLevels(garden);
  const complete = masteredLevels.includes(level) || (roundSize > 0 && row === -1);
  const collectionCount = masteredLevels.length;
  const canPlant = complete && collectionCount < PYRAMID_LEVEL_COUNT;
  const id = selected ?? garden.rows[row]?.find(factId => !garden.solved.includes(factId));
  const current = getPyramidFact(id);
  const solved = garden.solved.length;
  const flower = PYRAMID_PLANTS[level - 1];
  const stage = getStage(plantGrowth.solved, roundSize);

  function chooseFact(factId) {
    setSelected(factId);
    setAnswer('');
    setFeedback(null);
    answerField.current?.focus();
  }

  function submitAnswer(event) {
    event.preventDefault();
    if (!current || answer === '') return;
    const updated = waterPlant(garden, id, Number(answer));
    const updatedSolved = updated.solved.length;
    const grows = updatedSolved > solved;
    const completes = updatedSolved === roundSize;
    if (!grows || !garden.missed.includes(id)) recordNasobilkaAnswer(id, grows);
    setGarden(updated);
    saveGarden(updated);
    setAnswer('');

    if (!grows) {
      learningSounds.incorrect();
      setFeedback({ wrong: true, text: current.op === 'multiply'
        ? `Skús ešte raz. Pripočítaj ${current.a} postupne ${current.b}-krát.`
        : `Skús ešte raz. Ktoré číslo krát ${current.b} dá ${current.a}?` });
      answerField.current?.focus({ preventScroll: true });
      return;
    }

    setWatering(previous => previous + 1);
    learningSounds.gardenWatering({ grows, completes });

    const timer = setTimeout(() => {
      growthTimers.current.delete(timer);
      setPlantGrowth({ solved: updatedSolved, animate: true });
    }, GARDEN_GROWTH_START);
    growthTimers.current.add(timer);
    setSelected(null);
    if (completes) {
      setFeedback({ text: 'Zvládla si vrchol! Rastlinka pribudla do zbierky.' });
      requestAnimationFrame(() => nextSeed.current?.focus({ preventScroll: true }));
      return;
    }

    setFeedback({ text: activePyramidRow(updated) === row ? 'Správne! Kvietok podrástol.' : 'Správne! Postúpila si o poschodie.' });
    answerField.current?.focus({ preventScroll: true });
  }

  function plantNextSeed() {
    const updated = plantPyramid(garden, practiceProgress());
    saveGarden(updated);
    setGarden(updated);
    setFeedback(null);
    setWatering(0);
    growthTimers.current.forEach(clearTimeout);
    growthTimers.current.clear();
    setPlantGrowth({ solved: 0, animate: false });
    requestAnimationFrame(() => answerField.current?.focus({ preventScroll: true }));
  }

  return (
    <div className={styles.garden}>
      <div className={styles.playArea}>
        <section className={styles.board} aria-labelledby="pyramid-heading">
          <h2 id="pyramid-heading">Násobenie a delenie do {getPyramidMaxTable(level)}</h2>
          <p>Úroveň {level} z {PYRAMID_LEVEL_COUNT}</p>
          <div className={styles.pyramid} style={{ '--floors': garden.rows.length }}>
            {garden.rows.map((ids, index) => ids.length > 0 && (
              <div className={styles.row} style={{ '--tiles': ids.length }} role="group"
                   aria-label={`${index + 1}. poschodie`} key={index}>
                {ids.map(factId => {
                  const fact = getPyramidFact(factId);
                  const done = garden.solved.includes(factId);
                  return (
                    <button className={styles.tile} key={factId} type="button" disabled={complete || index !== row || done}
                            data-done={done} aria-pressed={id === factId} onClick={() => chooseFact(factId)}>
                      {fact.text}{done && <span> = {fact.result}</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {current ? (
            <form className={styles.answerForm} onSubmit={submitAnswer}>
              <label htmlFor="pyramid-answer">{current.text} =</label>
              <input id="pyramid-answer" ref={answerField} type="text" inputMode="numeric" enterKeyHint="done" autoComplete="off"
                     maxLength={3} value={answer} aria-label={`Výsledok príkladu ${current.text}`}
                     onChange={event => setAnswer(event.target.value.replace(/\D/g, ''))} />
              <button className={styles.primary} type="submit" disabled={answer === ''}>Poliať</button>
            </form>
          ) : canPlant ? (
            <button type="button" className={styles.primary} ref={nextSeed} onClick={plantNextSeed}>
              Zasadiť ďalšie semiačko
            </button>
          ) : <p>Získala si všetkých 30 kvietkov!</p>}
          <p className={styles.feedback} role="status" data-wrong={Boolean(feedback?.wrong)}>{feedback?.text}</p>
        </section>

        {roundSize > 0 && <section className={styles.plantPanel} aria-labelledby="plant-heading">
          <div className={styles.plantScene}>
            <Plant flower={flower} stage={stage} solved={plantGrowth.solved}
                   watering={watering} justGrew={plantGrowth.animate} />
          </div>
          <div className={styles.plantCaption}>
            <h2 id="plant-heading">{flower.name}</h2>
            <p>{STAGES[stage]} · {solved} z {roundSize} príkladov</p>
            <progress aria-label="Vyriešené príklady" value={solved} max={roundSize} />
          </div>
        </section>}
      </div>

      {parentMode && <section className="parent-pyramid-levels" aria-labelledby="parent-pyramid-heading">
        <h2 id="parent-pyramid-heading">Úrovne pyramídy</h2>
        <ul>{PYRAMID_PLANTS.map((item, index) => (
          <li key={item.id}>
            <strong>Level {index + 1}: {item.name}</strong>
            <ParentMasteryToggle label={`Kvietková pyramída, level ${index + 1}`}
              mastered={masteredLevels.includes(index + 1)} onChange={mastered => {
                const updated = setPyramidLevelMastered(garden, index + 1, mastered);
                writeGameStorage(PYRAMID_STORAGE_KEY, JSON.stringify(updated));
                setGarden(updated);
              }} />
          </li>
        ))}</ul>
      </section>}
      <section className={styles.collection} aria-labelledby="collection-heading">
        <div className={styles.collectionHeading}>
          <h2 id="collection-heading">Moja zbierka</h2>
          <span>{collectionCount} zo {PYRAMID_PLANTS.length} druhov</span>
        </div>
        {collectionCount === 0 ? <p>Prvý kvietok pribudne, keď vyriešiš príklad na vrchole.</p> : (
          <ul>
            {masteredLevels.map(masteredLevel => {
              const index = masteredLevel - 1;
              const item = PYRAMID_PLANTS[index];
              return (
              <li key={item.id}>
                <button className={styles.plantCard} type="button" aria-haspopup="dialog"
                        onClick={() => setPlantDetails(item)}>
                  {item.illustration
                    ? <span className={styles.cardIllustration} style={item.illustration} aria-hidden="true" />
                    : <img className={styles.cardPhoto} src={item.photos[0].src} alt="" loading="lazy" />}
                  <span className={styles.cardName}>
                    <strong>{item.name}</strong>
                    <i lang="la">{item.scientificName}</i>
                  </span>
                  <span className={styles.flowerCount}>×{getPyramidFlowerCount(garden, index)}</span>
                </button>
              </li>
            ); })}
          </ul>
        )}
      </section>
      {plantDetails && <PlantDetails plant={plantDetails} onClose={() => setPlantDetails(null)} />}
    </div>
  );
}
