import { useRef, useState } from 'react';
import { learningSounds } from '../../utils/learningSounds';
import { getAdaptiveProgress } from '../../utils/player';
import {
  activePyramidRow, getPyramidFact, loadGarden, plantPyramid, ROUND_SIZE, saveGarden, waterPlant
} from './pyramidGarden';
import styles from './PyramidGardenGame.module.scss';

const FLOWERS = [
  { name: 'Ružová krasuľka', petal: '#e3548c', light: '#ffb8d5', shape: 'round' },
  { name: 'Zlatá slnečnica', petal: '#f4a319', light: '#ffe76b', shape: 'pointed' },
  { name: 'Fialová astra', petal: '#8853cc', light: '#cfb3f7', shape: 'pointed' },
  { name: 'Modrá nezábudka', petal: '#4389cc', light: '#b5e3ff', shape: 'round' },
  { name: 'Biela margarétka', petal: '#ebdfed', light: '#fff', shape: 'pointed' },
  { name: 'Červená veternica', petal: '#d34a46', light: '#ffaaa0', shape: 'round' }
];
const STAGES = ['Semiačko', 'Prvé lístky', 'Púčik', 'Rozkvitnutý kvietok', 'Rastlinka s tromi kvetmi'];

function practiceProgress() {
  return getAdaptiveProgress('adaptivneOpakovanie');
}

function Bloom({ className }) {
  return <span className={`${styles.bloom} ${className}`}>
    {Array.from({ length: 8 }, (_, index) => (
      <i key={index} style={{ '--angle': `${index * 45}deg` }} />
    ))}
  </span>;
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
              style={{ '--delay': `${180 + index * 85}ms`, '--drift': `${drift}cqw` }} />
      ))}
    </span>
  );
}

function Plant({ flower, stage, solved, watering }) {
  return (
    <div className={styles.plant} aria-hidden="true" data-stage={stage} data-shape={flower.shape}
         style={{ '--petal': flower.petal, '--light': flower.light, '--growth': `${76 + solved * 2}%` }}>
      <span className={styles.soil} />
      {stage === 0 ? <span className={styles.seed} /> : (
        <div className={styles.sprout}>
          <span className={styles.stem} />
          <span className={`${styles.leaf} ${styles.leftLeaf}`} />
          <span className={`${styles.leaf} ${styles.rightLeaf}`} />
          {stage === 2 && <span className={styles.bud} />}
          {stage >= 3 && <Bloom className={styles.mainBloom} />}
          {stage === 4 && <>
            <span className={`${styles.branch} ${styles.leftBranch}`} />
            <span className={`${styles.branch} ${styles.rightBranch}`} />
            <Bloom className={styles.leftBloom} />
            <Bloom className={styles.rightBloom} />
          </>}
        </div>
      )}
      {watering > 0 && <Watering key={watering} />}
    </div>
  );
}

function getStage(solved) {
  if (solved === ROUND_SIZE) return 4;
  if (solved >= 7) return 3;
  if (solved >= 4) return 2;
  return Number(solved > 0);
}

export default function PyramidGardenGame() {
  const [garden, setGarden] = useState(() => loadGarden(practiceProgress()));
  const [selected, setSelected] = useState(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [watering, setWatering] = useState(0);
  const answerField = useRef(null);
  const nextSeed = useRef(null);
  const row = activePyramidRow(garden);
  const complete = row === -1;
  const id = selected ?? garden.rows[row]?.find(factId => !garden.solved.includes(factId));
  const current = getPyramidFact(id);
  const solved = garden.solved.length;
  const flower = FLOWERS[(garden.flowers - Number(complete)) % FLOWERS.length];
  const stage = getStage(solved);
  const collectionCount = Math.min(garden.flowers, FLOWERS.length);

  function chooseFact(factId) {
    setSelected(factId);
    setAnswer('');
    setFeedback(null);
    answerField.current?.focus({ preventScroll: true });
  }

  function submitAnswer(event) {
    event.preventDefault();
    if (!current || answer === '') return;
    setWatering(previous => previous + 1);

    const updated = waterPlant(garden, id, Number(answer));
    setGarden(updated);
    saveGarden(updated);
    setAnswer('');

    if (updated.solved.length === solved) {
      learningSounds.incorrect();
      setFeedback({ wrong: true, text: current.op === 'multiply'
        ? `Skús ešte raz. Pripočítaj ${current.a} postupne ${current.b}-krát.`
        : `Skús ešte raz. Ktoré číslo krát ${current.b} dá ${current.a}?` });
      answerField.current?.focus({ preventScroll: true });
      return;
    }

    setSelected(null);
    if (updated.solved.length === ROUND_SIZE) {
      learningSounds.complete();
      setFeedback({ text: 'Zvládla si vrchol! Rastlinka pribudla do zbierky.' });
      requestAnimationFrame(() => nextSeed.current?.focus({ preventScroll: true }));
      return;
    }

    learningSounds.correct();
    setFeedback({ text: activePyramidRow(updated) === row ? 'Správne! Kvietok podrástol.' : 'Správne! Postúpila si o poschodie.' });
    answerField.current?.focus({ preventScroll: true });
  }

  function plantNextSeed() {
    const updated = plantPyramid(garden, practiceProgress());
    saveGarden(updated);
    setGarden(updated);
    setFeedback(null);
    setWatering(0);
    requestAnimationFrame(() => answerField.current?.focus({ preventScroll: true }));
  }

  return (
    <div className={styles.garden}>
      <div className={styles.playArea}>
        <section className={styles.board} aria-labelledby="pyramid-heading">
          <h2 id="pyramid-heading">Násobenie a delenie do 5</h2>
          <p>Začni naspodku a vyrieš príklady až po vrchol.</p>
          <div className={styles.pyramid}>
            {garden.rows.map((ids, index) => (
              <div className={styles.row} style={{ '--tiles': ids.length }} role="group"
                   aria-label={`${index + 1}. poschodie`} key={index}>
                {ids.map(factId => {
                  const fact = getPyramidFact(factId);
                  const done = garden.solved.includes(factId);
                  return (
                    <button className={styles.tile} key={factId} type="button" disabled={index !== row || done}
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
              <input id="pyramid-answer" ref={answerField} type="text" inputMode="numeric" autoComplete="off"
                     maxLength={2} value={answer} aria-label={`Výsledok príkladu ${current.text}`}
                     onChange={event => setAnswer(event.target.value.replace(/\D/g, ''))} />
              <button className={styles.primary} type="submit" disabled={answer === ''}>Poliať</button>
            </form>
          ) : (
            <button type="button" className={styles.primary} ref={nextSeed} onClick={plantNextSeed}>
              Zasadiť ďalšie semiačko
            </button>
          )}
          <p className={styles.feedback} role="status" data-wrong={Boolean(feedback?.wrong)}>{feedback?.text}</p>
        </section>

        <section className={styles.plantPanel} aria-labelledby="plant-heading">
          <div className={styles.plantScene}>
            <Plant flower={flower} stage={stage} solved={solved} watering={watering} />
          </div>
          <div className={styles.plantCaption}>
            <h2 id="plant-heading">{flower.name}</h2>
            <p>{STAGES[stage]} · {solved} z {ROUND_SIZE} príkladov</p>
            <progress aria-label="Vyriešené príklady" value={solved} max={ROUND_SIZE} />
          </div>
        </section>
      </div>

      <section className={styles.collection} aria-labelledby="collection-heading">
        <div className={styles.collectionHeading}>
          <h2 id="collection-heading">Moja zbierka</h2>
          <span>{collectionCount} zo {FLOWERS.length} druhov</span>
        </div>
        {garden.flowers === 0 ? <p>Prvý kvietok pribudne, keď vyriešiš príklad na vrchole.</p> : (
          <ul>
            {FLOWERS.slice(0, collectionCount).map((item, index) => (
              <li key={item.name}>
                <Plant flower={item} stage={4} solved={ROUND_SIZE} />
                <span>{item.name}</span>
                <span className={styles.flowerCount}>×{Math.ceil((garden.flowers - index) / FLOWERS.length)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
