import { learningSounds } from "../../../utils/learningSounds.js";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { playNumber, stopNumberAudio } from "./numberAudio";
import { AnswerFeedback } from "./AnswerFeedback";
import { makeNumberPracticeRound, makeNumberRound, NUMBER_MASTERED, NUMBER_ORDER, masteredNumberCount, scoreNumber, type LearnedNumber } from "./numberProgress";
import type { NumberProgress } from "./numberProgress";
import type { GameProgressStore } from "../childGameStore";
import { ChildGamePrimaryButton, GameChoices } from "./GameChoices";
import s from "./PreschoolLetters.module.scss";

const CELEBRATION_MS = 1200;
type PlayerGender = "girl" | "boy" | "unspecified";
type AudioState = "ready" | "loading" | "blocked" | "failed";
type Answer = "correct" | "retry" | null;

export function PreschoolNumbers({ soundEnabled = true, progressTarget, gender, progressStore }: { soundEnabled?: boolean; progressTarget?: HTMLSpanElement | null; gender?: PlayerGender; progressStore: GameProgressStore<NumberProgress> }) {
  const [progress, setProgress] = useState(() => progressStore.read());
  const progressRef = useRef(progress);
  const [practice, setPractice] = useState(() => masteredNumberCount(progress) === NUMBER_ORDER.length);
  const [round, setRound] = useState(() => practice ? makeNumberPracticeRound() : makeNumberRound(progress));
  const [answer, setAnswer] = useState<Answer>(null);
  const [heard, setHeard] = useState(false);
  const [misses, setMisses] = useState<LearnedNumber[]>([]);
  const [tally, setTally] = useState({ correct: 0, incorrect: 0 });
  const [audio, setAudio] = useState<AudioState>("ready");
  const [celebration, setCelebration] = useState("Správne!");
  const attempt = useRef(0);
  const sound = useRef<HTMLButtonElement | null>(null);
  const completedHeading = useRef<HTMLHeadingElement>(null);
  const focusReplay = useRef(false);
  const advanceTimer = useRef<number | null>(null);
  const audibleNow = useRef(soundEnabled);
  audibleNow.current = soundEnabled;
  const goal = NUMBER_ORDER.length;
  const showChoices = heard && soundEnabled;

  function watchPlayback(playback: ReturnType<typeof playNumber>) {
    const id = ++attempt.current;
    setAudio("loading");
    void playback.then(result => {
      if (attempt.current !== id || result === "stopped") return;
      if (result === "played") { setAudio("ready"); setHeard(true); }
      else setAudio(result);
    });
  }

  useEffect(() => {
    if (!soundEnabled || !round) {
      setHeard(false);
      setAudio("ready");
      return;
    }
    watchPlayback(playNumber(round.target));
    return () => { attempt.current++; stopNumberAudio(); };
    // The following clips reuse this already-played audio element.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundEnabled]);

  useEffect(() => {
    if (!round) completedHeading.current?.focus({ preventScroll: true });
    if (round && focusReplay.current) {
      focusReplay.current = false;
      sound.current?.focus({ preventScroll: true });
    }
  }, [round]);

  useEffect(() => () => {
    if (advanceTimer.current !== null) window.clearTimeout(advanceTimer.current);
  }, []);

  function choose(number: LearnedNumber) {
    if (!round || !showChoices || advanceTimer.current !== null || answer === "correct" || misses.includes(number)) return;
    if (number !== round.target) {
      setMisses(previous => [...previous, number]);
      setTally(value => ({ ...value, incorrect: value.incorrect + 1 }));
      if (!practice) updateProgress(-1);
      if (audio === "loading") {
        attempt.current++;
        stopNumberAudio();
        setAudio("ready");
      }
      if (soundEnabled) learningSounds.incorrect();
      setAnswer("retry");
      return;
    }
    setTally(value => ({ ...value, correct: value.correct + 1 }));
    const before = progressRef.current;
    const updated = !practice && misses.length === 0 ? updateProgress(1) : before;
    const points = updated[round.target] ?? 0;
    setCelebration(practice ? "Správne!" : masteredNumberCount(updated) === goal
      ? "Výborne! Poznáš všetky čísielka."
      : (before[round.target] ?? 0) < NUMBER_MASTERED && points === NUMBER_MASTERED
        ? `Správne! Čísielko ${round.target} má všetky tri bodky.`
        : "Správne!");
    attempt.current++;
    stopNumberAudio();
    setAudio("ready");
    if (soundEnabled) learningSounds.correct();
    setAnswer("correct");
    advanceTimer.current = window.setTimeout(() => {
      advanceTimer.current = null;
      advance();
    }, CELEBRATION_MS);
  }

  function updateProgress(delta: -1 | 1) {
    const current = progressRef.current;
    if (!round) return current;
    const updated = scoreNumber(current, round.target, delta);
    if (updated !== current) {
      progressRef.current = updated;
      setProgress(updated);
      progressStore.write(updated);
    }
    return updated;
  }

  function advance() {
    const latest = progressRef.current;
    const newRound = practice ? makeNumberPracticeRound(round?.target) : makeNumberRound(latest, round?.target);
    setRound(newRound);
    setAnswer(null);
    setMisses([]);
    setHeard(false);
    if (newRound && audibleNow.current) watchPlayback(playNumber(newRound.target));
    if (newRound) sound.current?.focus({ preventScroll: true });
  }

  function startPractice() {
    const first = makeNumberPracticeRound();
    setPractice(true);
    setRound(first);
    setAnswer(null);
    setHeard(false);
    setMisses([]);
    if (soundEnabled) watchPlayback(playNumber(first.target));
    focusReplay.current = true;
  }

  const listeningPrompt = gender === "girl" ? "Ktoré čísielko si počula?" : gender === "boy" ? "Ktoré čísielko si počul?" : "Ktoré čísielko to bolo?";

  return <section className={s.root} aria-labelledby="preschool-numbers-prompt">
    {progressTarget && createPortal(
      <span className={s.count} role="status" aria-label={`V tomto hraní: správne ${tally.correct}, nesprávne ${tally.incorrect}.`}>
        <span className={s.correctCount}>{tally.correct}</span>/<span className={s.incorrectCount}>{tally.incorrect}</span>
      </span>,
      progressTarget,
    )}
    <div className={s.panel}>
      {round ? <>
      <h2 id="preschool-numbers-prompt">Počúvaj a vyber čísielko</h2>
      <ChildGamePrimaryButton disabled={!soundEnabled} aria-busy={audio === "loading" || undefined}
        ref={sound} onClick={() => watchPlayback(playNumber(round.target))}>
        <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg>
        <span>
          {heard || audio === "loading" ? "Pustiť znova" : "Pustiť čísielko"}
        </span>
      </ChildGamePrimaryButton>
      <GameChoices label="Možnosti" onChoose={choose} choices={round.choices.map(number => {
        const missed = misses.includes(number);
        const correct = answer === "correct" && number === round.target;
        return {
          value: number,
          label: number,
          disabled: !showChoices || missed || answer === "correct",
          status: correct ? "correct" : missed ? "incorrect" : undefined,
          feedback: correct || missed ? <AnswerFeedback result={correct ? "correct" : "incorrect"} placement="choice" /> : undefined,
        };
      })} />
      <p role="status" className={s.status}>
        {answer === "correct" ? celebration :
          !soundEnabled ? "Zvuk je vypnutý. Zapni ho reproduktorom hore." :
          audio === "loading" ? "Počúvaj…" :
          audio === "blocked" ? "Ťukni na Pustiť čísielko, aby sa zvuk spustil." :
          audio === "failed" ? "Zvuk sa nepodarilo prehrať. Skús ho pustiť znova." :
          answer === "retry" ? "Nesprávne. Skús ešte raz." : heard ? listeningPrompt : "Ťukni na reproduktor."}
      </p>
      {soundEnabled && answer !== "correct" && <details className={s.soundHelp}>
        <summary>Nepočuješ zvuk?</summary>
        <p>Skontroluj hlasitosť zariadenia a skús čísielko pustiť znova.</p>
      </details>}
      </> : <>
        <h2 ref={completedHeading} tabIndex={-1} id="preschool-numbers-prompt">Všetky čísielka zvládnuté!</h2>
        <p className={s.status}>Poznáš všetky čísla od 0 do 10.</p>
        <ChildGamePrimaryButton onClick={startPractice}>Zopakovať čísielka</ChildGamePrimaryButton>
      </>}
    </div>
  </section>;
}
