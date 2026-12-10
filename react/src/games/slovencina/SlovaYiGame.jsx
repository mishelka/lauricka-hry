import { ParentMasteryToggle } from '../../parent/ParentMode';
import AnswerProgress from '../../atomic/AnswerProgress';
import { learningSounds } from '../../utils/learningSounds';
import { GameToolbar, GameStatus } from '../../atomic/GameLayout';
import { useMemo, useRef, useState } from 'react';
import { SLOVA_YI_GROUPS, SLOVA_YI_TASKS } from '../../data/tasks';
import { getStarCount, getVybraneOptionId, shuffleArray, triggerFireworks } from '../../utils/gameUtils';
import { getLevelStars, updateLevelBestStars } from '../../utils/player';
import useDevUnlock from '../../utils/useDevUnlock';
import AudioTalePlayer from '../../atomic/AudioTalePlayer';
import { AUDIO_TALES } from '../../data/audioTales';
import { RestartIcon, NextLevelIcon, LevelsMenuIcon, PlayIcon, PauseIcon, HeadphonesIcon } from '../../atomic/Icons';
import IyChoiceButtons from '../../atomic/IyChoiceButtons';

const MAX_STARS = 5;

function renderStars(stars) {
  return `${'★'.repeat(stars)}${'☆'.repeat(MAX_STARS - stars)}`;
}

export default function SlovaYiGame() {
  const groups = useMemo(() => (SLOVA_YI_GROUPS.length > 0 ? SLOVA_YI_GROUPS : [SLOVA_YI_TASKS]), []);
  const [levelStars, setLevelStars] = useState(() => getLevelStars('slovaYi', groups.length));
  useDevUnlock({ gameId: 'slovaYi', levelCount: groups.length, onUnlock: setLevelStars });
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [order, setOrder] = useState([]);
  const [index, setIndex] = useState(0);
  const [hit, setHit] = useState(0);
  const [miss, setMiss] = useState(0);
  const [wrongItems, setWrongItems] = useState(new Set());
  const [displayWord, setDisplayWord] = useState('?');
  const [resultVisible, setResultVisible] = useState(false);
  const [mistakesOnCurrent, setMistakesOnCurrent] = useState(0);
  const [disabledOptions, setDisabledOptions] = useState(new Set());
  const [feedbackMap, setFeedbackMap] = useState({});
  const fireworksRef = useRef(null);

  function highestUnlockedLevel(starsByLevel) {
    let highest = 0;
    for (let i = 0; i < starsByLevel.length - 1; i++) {
      if (starsByLevel[i] === MAX_STARS) highest = i + 1;
      else break;
    }
    return highest;
  }

  function isLevelUnlocked(level) {
    return level <= highestUnlockedLevel(levelStars);
  }

  function startLevel(level) {
    if (!isLevelUnlocked(level)) return;
    const shuffled = shuffleArray(groups[level]);
    setSelectedLevel(level);
    setOrder(shuffled);
    setIndex(0);
    setHit(0);
    setMiss(0);
    setWrongItems(new Set());
    setDisplayWord(shuffled[0]?.vypis ?? '?');
    setResultVisible(false);
    setMistakesOnCurrent(0);
    setDisabledOptions(new Set());
    setFeedbackMap({});
  }

  function resetQuestionState(nextIndex, nextOrder) {
    const question = nextOrder[nextIndex];
    setDisplayWord(question?.vypis ?? '?');
    setMistakesOnCurrent(0);
    setDisabledOptions(new Set());
    setFeedbackMap({});
  }

  function finishLevel(finalMiss, wrongSet) {
    learningSounds.complete();
    const stars = getStarCount(finalMiss);
    const previous = levelStars[selectedLevel] || 0;
    const best = Math.max(previous, stars);
    const updated = updateLevelBestStars('slovaYi', selectedLevel, best, groups.length);
    setLevelStars(updated);
    setWrongItems(new Set(wrongSet));
    setResultVisible(true);
  }

  function check(optionId) {
    const task = order[index];
    if (!task || resultVisible || disabledOptions.has(optionId)) return;

    const correctOptionId = getVybraneOptionId(task);
    if (optionId === correctOptionId) {
      learningSounds.correct();
      setFeedbackMap(prev => ({ ...prev, [optionId]: 'correct' }));
      setDisabledOptions(new Set(['makke', 'makke-dlhe', 'tvrde', 'tvrde-dlhe']));
      if (mistakesOnCurrent === 0) setHit(prev => prev + 1);
      setDisplayWord(task.cele);
      triggerFireworks(fireworksRef.current);

      setTimeout(() => {
        const nextIndex = index + 1;
        if (nextIndex >= order.length) {
          finishLevel(miss, wrongItems);
          return;
        }
        setIndex(nextIndex);
        resetQuestionState(nextIndex, order);
      }, 1200);
      return;
    }

    learningSounds.incorrect();
    setFeedbackMap(prev => ({ ...prev, [optionId]: 'wrong' }));
    setDisabledOptions(prev => {
      const next = new Set(prev);
      next.add(optionId);
      return next;
    });
    setMistakesOnCurrent(prev => prev + 1);
    setMiss(prev => prev + 1);
    setWrongItems(prev => {
      const next = new Set(prev);
      next.add(task.cele);
      return next;
    });
  }

  const levelDone = selectedLevel !== null ? (levelStars[selectedLevel] || 0) === MAX_STARS : false;
  const hasNextLevel = selectedLevel !== null && selectedLevel < groups.length - 1;

  if (selectedLevel === null) {
    return (
      <div>
        <GameToolbar title="Slová: Levely 1-8" />
        <p className="level-menu-help">Na odomknutie ďalšieho levelu potrebuješ 5 hviezd v aktuálnom leveli.</p>
        <div className="levels-grid">
          {groups.map((_, level) => {
            const best = levelStars[level] || 0;
            const levelTaleUrl = AUDIO_TALES.slovaYiLevels[level] || AUDIO_TALES.slovaYiLevels[0];
            const unlocked = isLevelUnlocked(level);
            const classes = ['level-btn'];
            if (best === MAX_STARS) classes.push('completed');
            if (!unlocked && best < MAX_STARS) classes.push('locked');

            return (
              <div key={level} className="level-row">
                <button
                  className={classes.join(' ')}
                  disabled={!unlocked}
                  onClick={() => startLevel(level)}
                >
                  <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'center', gap: '0.5rem', paddingBottom: '0.125rem'}}>
                    <div>{`Level ${level + 1}`}</div>
                    <small>{renderStars(best)}</small>
                  </div>
                  {!unlocked && <small>{`Najprv získaj 5★ v leveli ${level}`}</small>}
                </button>
                <ParentMasteryToggle label={`Level ${level + 1}`} mastered={best === MAX_STARS}
                  gameId={'slovaYi'} levelIndex={level} levelCount={groups.length} onUpdate={setLevelStars} />
                {best === MAX_STARS && (
                  <AudioTalePlayer
                    taleUrl={levelTaleUrl}
                    className="level-play-btn"
                    playLabel={<PlayIcon size={22} />}
                    pauseLabel={<PauseIcon size={22} />}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (resultVisible) {
    const stars = getStarCount(miss);
    const levelTaleUrl = AUDIO_TALES.slovaYiLevels[selectedLevel] || AUDIO_TALES.slovaYiLevels[0];
    return (
      <div className="result-box">
        <GameToolbar onBack={() => setSelectedLevel(null)} onRestart={() => startLevel(selectedLevel)} />
        <h2>Koniec hry!</h2>
        <div className="stars">
          {Array.from({ length: 5 }).map((_, idx) => (
            <span key={idx} className={idx < stars ? 'star-gold' : 'star-grey'}>★</span>
          ))}
        </div>
        <div className="level-progress-message">
          {levelDone
            ? (hasNextLevel ? 'Level splnený na 5★. Môžeš pokračovať ďalej.' : 'Výborne, dokončil(a) si všetky levely!')
            : `Získal(a) si ${stars}/5 ★. Pre ďalší level potrebuješ 5/5 ★.`}
        </div>
        <div className="wrong-list">
          {wrongItems.size > 0 ? `Precvič si: ${Array.from(wrongItems).join(', ')}` : 'Výborne, žiadne chyby!'}
        </div>
        <div className="result-actions">
          <div className="result-actions-icons">
            <button
              type="button"
              className="btn-icon-action btn-icon-restart"
              onClick={() => startLevel(selectedLevel)}
              title="Opakovať level"
            >
              <RestartIcon size={26} />
            </button>
            {stars === 5 && (
              <AudioTalePlayer
                taleUrl={levelTaleUrl}
                className="btn-icon-action btn-icon-reward"
                playLabel={<HeadphonesIcon size={26} />}
                pauseLabel={<PauseIcon size={26} />}
                title="Prehrať rozprávku"
              />
            )}
          </div>
          <div className="result-actions-nav">
            <button className="btn-secondary btn-levels-menu" onClick={() => setSelectedLevel(null)}>
              <LevelsMenuIcon />
              <span>Menu levelov</span>
            </button>
            {hasNextLevel && levelDone && (
              <button className="btn-next-level" onClick={() => startLevel(selectedLevel + 1)}>
                <NextLevelIcon />
                <span>Ďalší level</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentTask = order[index];

  return (
    <>
      <div className="game-ui">
        <GameToolbar title="Doplň správne i/y:" onBack={() => setSelectedLevel(null)} onRestart={() => startLevel(selectedLevel)} />
        <GameStatus variant="spelling">
          <div className="current-level">{`Level ${selectedLevel + 1} • Najlepšie: ${levelStars[selectedLevel] || 0}/5 ★`}</div>
          <div className="score-board">
            Správne: <span className="score-hit">{hit}</span> | Chyby: <span className="score-miss">{miss}</span>
            <AnswerProgress
              answered={index + (mistakesOnCurrent > 0 || Object.values(feedbackMap).includes('correct') ? 1 : 0)}
              total={order.length}
            />
          </div>
          <div className="prompt prompt-words">{displayWord}</div>
        </GameStatus>
        <IyChoiceButtons
          className="button-grid-2x2 word-answer-grid"
          task={currentTask}
          onCheck={check}
          disabledOptions={disabledOptions}
          feedbackMap={feedbackMap}
        />
      </div>
      <div className="fireworks-overlay" ref={fireworksRef} />
    </>
  );
}
