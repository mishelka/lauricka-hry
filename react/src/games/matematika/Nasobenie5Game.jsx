import AnswerProgress from '../../atomic/AnswerProgress';
import { learningSounds } from '../../utils/learningSounds';
import NumericKeypad from '../../atomic/NumericKeypad';
import MathGameLayout from '../../atomic/MathGameLayout';
import { GameToolbar, GameStatus } from '../../atomic/GameLayout';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { NASOBENIE_5_GROUPS, NASOBENIE_5_RULES } from '../../data/nasobenie5Data';
import { getMathFactId } from '../../data/nasobenieDelenieData';
import { NASOBILKA_PROGRESS_ID, pickAdaptiveRound } from '../../utils/adaptiveRepetition';
import { getStarCount, triggerFireworks } from '../../utils/gameUtils';
import { getAdaptiveProgress, getLevelStars, recordNasobilkaAnswer, updateLevelBestStars } from '../../utils/player';
import useDevUnlock from '../../utils/useDevUnlock';
import BlockOutGame from '../odmeny/BlockOutGame';
import { isBlockOutLevelImplemented } from '../odmeny/blockOutLevels';
import { RestartIcon, NextLevelIcon, LevelsMenuIcon, GameIcon, HelpIcon } from '../../atomic/Icons';
import { TopActionsContext } from '../../App';

const QUESTIONS_PER_LEVEL = 10;
const MAX_STARS = 5;

function renderStars(stars) {
  return `${'★'.repeat(stars)}${'☆'.repeat(MAX_STARS - stars)}`;
}

export default function Nasobenie5Game() {
  const { setRightAction } = useContext(TopActionsContext);
  const groups = useMemo(() => NASOBENIE_5_GROUPS, []);
  const [levelStars, setLevelStars] = useState(() => getLevelStars('nasobenie5', groups.length));
  useDevUnlock({ gameId: 'nasobenie5', levelCount: groups.length, onUnlock: setLevelStars });
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [playingRewardLevel, setPlayingRewardLevel] = useState(null);
  const [showRules, setShowRules] = useState(false);

  useEffect(() => {
    if (selectedLevel !== null || playingRewardLevel !== null) {
      setRightAction(null);
      return;
    }
    setRightAction(
      <button
        type="button"
        className={`btn-top-action btn-help${showRules ? ' active' : ''}`}
        onClick={() => setShowRules(prev => !prev)}
        title={showRules ? 'Skryť pravidlá' : 'Pravidlá násobenia do 5'}
        aria-label="Pravidlá násobenia do 5"
      >
        <HelpIcon size={24} />
      </button>
    );
    return () => setRightAction(null);
  }, [showRules, selectedLevel, playingRewardLevel, setRightAction]);

  const [examples, setExamples] = useState([]);
  const [index, setIndex] = useState(0);
  const [hit, setHit] = useState(0);
  const [miss, setMiss] = useState(0);
  const [wrongItems, setWrongItems] = useState(new Set());
  const [inputDigits, setInputDigits] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'correct' | 'wrong'
  const [activeHint, setActiveHint] = useState('');
  const [mistakesOnCurrent, setMistakesOnCurrent] = useState(0);
  const [resultVisible, setResultVisible] = useState(false);
  const fireworksRef = useRef(null);

  const current = examples[index] || null;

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
    const pool = groups[level].map(fact => ({ ...fact, id: getMathFactId('multiply', fact.a, fact.b) }));
    const questions = pickAdaptiveRound(pool, getAdaptiveProgress(NASOBILKA_PROGRESS_ID), QUESTIONS_PER_LEVEL);
    setSelectedLevel(level);
    setShowRules(false);
    setExamples(questions);
    setIndex(0);
    setHit(0);
    setMiss(0);
    setWrongItems(new Set());
    setInputDigits('');
    setStatus('idle');
    setActiveHint('');
    setMistakesOnCurrent(0);
    setResultVisible(questions.length === 0);
    if (questions.length === 0) setLevelStars(updateLevelBestStars('nasobenie5', level, MAX_STARS, groups.length));
  }

  function finishLevel(finalMiss, wrongSet) {
    learningSounds.complete();
    const stars = getStarCount(finalMiss);
    const previous = levelStars[selectedLevel] || 0;
    const best = Math.max(previous, stars);
    const updated = updateLevelBestStars('nasobenie5', selectedLevel, best, groups.length);
    setLevelStars(updated);
    setWrongItems(new Set(wrongSet));
    setResultVisible(true);
  }

  function nextQuestion(nextOrder, nextIndex, currentMiss, currentWrong) {
    if (nextIndex >= nextOrder.length) {
      finishLevel(currentMiss, currentWrong);
      return;
    }
    setIndex(nextIndex);
    setInputDigits('');
    setStatus('idle');
    setActiveHint('');
    setMistakesOnCurrent(0);
  }

  function pressDigit(d) {
    if (status === 'correct' || resultVisible) return;
    setInputDigits(prev => {
      if (prev.length >= 3) return prev;
      return prev + d;
    });
  }

  function backspace() {
    if (status === 'correct' || resultVisible) return;
    setInputDigits(prev => prev.slice(0, -1));
  }

  function submitAnswer() {
    if (status !== 'idle' || resultVisible || !current) return;
    if (inputDigits === '') return;

    const value = Number(inputDigits);
    if (value === current.result) {
      learningSounds.correct();
      setStatus('correct');
      if (current.hint) setActiveHint(current.hint);
      const isFirstAttempt = mistakesOnCurrent === 0;
      if (isFirstAttempt) {
        setHit(prev => prev + 1);
        recordNasobilkaAnswer(current.id, true);
      }
      triggerFireworks(fireworksRef.current);

      setTimeout(() => {
        nextQuestion(examples, index + 1, miss, wrongItems);
      }, 1200);
      return;
    }

    recordNasobilkaAnswer(current.id, false);
    setStatus('wrong');
    const newMiss = miss + 1;
    setMiss(newMiss);
    learningSounds.incorrect();
    setMistakesOnCurrent(prev => prev + 1);
    if (current.hint) setActiveHint(current.hint);
    const nextWrong = new Set(wrongItems);
    nextWrong.add(`${current.text} = ${current.result}`);
    setWrongItems(nextWrong);

    setTimeout(() => {
      setStatus('idle');
      setInputDigits('');
    }, 1000);
  }

  if (playingRewardLevel !== null) {
    return (
      <BlockOutGame
        rewardLevel={playingRewardLevel}
        onCloseReward={() => setPlayingRewardLevel(null)}
        onNextVybraneLevel={() => {
          setPlayingRewardLevel(null);
          if (selectedLevel !== null && selectedLevel < groups.length - 1) {
            startLevel(selectedLevel + 1);
          }
        }}
      />
    );
  }

  const levelDone = selectedLevel !== null ? (levelStars[selectedLevel] || 0) === MAX_STARS : false;
  const hasNextLevel = selectedLevel !== null && selectedLevel < groups.length - 1;

  if (selectedLevel === null) {
    return (
      <div>
        <GameToolbar title="Násobenie do 5" />
        <p className="level-menu-help">
          Na odomknutie ďalšieho levelu potrebuješ 5 hviezd v aktuálnom leveli.
        </p>

        {showRules && (
          <div className="rules-panel">
            <h3>
              <span>Pravidlá násobenia do 5</span>
              <button
                type="button"
                className="btn-rules-close"
                onClick={() => setShowRules(false)}
                title="Zavrieť pravidlá"
              >
                ✕ Zavrieť
              </button>
            </h3>
            <ul>
              {NASOBENIE_5_RULES.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="levels-grid">
          {groups.map((_, level) => {
            const best = levelStars[level] || 0;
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
                  {`Level ${level + 1}`}
                  <small>{renderStars(best)}</small>
                  {!unlocked && <small>{`Najprv získaj 5★ v leveli ${level}`}</small>}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (resultVisible) {
    const stars = getStarCount(miss);
    const isRewardImplemented = selectedLevel !== null && isBlockOutLevelImplemented(selectedLevel);
    return (
      <div className="result-box">
        <GameToolbar onBack={() => setSelectedLevel(null)} onRestart={() => startLevel(selectedLevel)} />
        <h2>{examples.length === 0 ? 'Všetky príklady v tomto leveli vieš perfektne!' : 'Koniec hry!'}</h2>
        <div className="stars">
          {Array.from({ length: 5 }).map((_, idx) => (
            <span key={idx} className={idx < stars ? 'star-gold' : 'star-grey'}>★</span>
          ))}
        </div>
        <div className="level-progress-message">
          {levelDone
            ? (hasNextLevel ? 'Level splnený na 5★! Odomkla sa ti odmena Block Out a ďalší level.' : 'Fantastické! Zvládla si všetky úrovne násobenia do 5!')
            : `Získala si ${stars}/5 ★. Na postup do ďalšieho levelu a odmenu potrebuješ 5/5 ★.`}
        </div>
        <div className="wrong-list">
          {wrongItems.size > 0 ? `Precvič si: ${Array.from(wrongItems).join(', ')}` : 'Výborne, žiadne chyby! Všetko správne! 🎉'}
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
              <button
                type="button"
                className={`btn-icon-action btn-icon-reward${!isRewardImplemented ? ' disabled' : ''}`}
                onClick={() => isRewardImplemented && setPlayingRewardLevel(selectedLevel)}
                disabled={!isRewardImplemented}
                title={
                  isRewardImplemented
                    ? `Hrať odmenu: Block Out (${selectedLevel + 1}. level)`
                    : `Odmena (Block Out - Level ${selectedLevel + 1}) zatiaľ nie je implementovaná`
                }
              >
                <GameIcon size={26} />
              </button>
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

  if (!current) return null;

  return (
    <div className="game-screen">
      <div ref={fireworksRef} className="fireworks-container" />

      <GameToolbar title="Násobenie do 5" onBack={() => setSelectedLevel(null)} onRestart={() => startLevel(selectedLevel)} />
      <div className="card">
        <MathGameLayout variant="math">
          <GameStatus variant="math" inline>
            <div className="round-info">
              Level {selectedLevel + 1} • Úloha {index + 1}/{examples.length}
            </div>
            <div className="score-live">
              Správne: <span className="score-hit">{hit}</span> | Chyby: <span className="score-miss">{miss}</span>
              <AnswerProgress
                answered={index + (mistakesOnCurrent > 0 || status === 'correct' ? 1 : 0)}
                total={examples.length}
              />
            </div>

            <div className="math-horizontal-container">
              <div className="math-expr-text">
                {current.text} =
              </div>
              <div className={`math-input-box ${status}`}>
                {inputDigits === '' ? <span className="math-cursor">|</span> : inputDigits}
              </div>
            </div>

            {activeHint && (
              <div className="hint-text" style={{ marginTop: '10px' }}>
                💡 {activeHint}
              </div>
            )}

          </GameStatus>
          <NumericKeypad
            onDigit={pressDigit} onBackspace={backspace} onSubmit={submitAnswer}
            disabled={status === 'correct'} canSubmit={inputDigits !== ''} canBackspace={inputDigits !== ''}
          />
        </MathGameLayout>
      </div>
    </div>
  );
}
