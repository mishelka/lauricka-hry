import { useEffect, useRef, useState } from "react";
import { Button, Icon } from "../components/glass/atoms";
import s from "./PreschoolLetters.module.scss";

const LETTERS = [
  ["A", "á"], ["B", "bé"], ["C", "cé"], ["D", "dé"], ["E", "é"], ["F", "ef"],
  ["G", "gé"], ["H", "há"], ["I", "í"], ["K", "ká"], ["L", "el"], ["M", "em"],
  ["N", "en"], ["O", "ó"], ["P", "pé"], ["R", "er"], ["S", "es"], ["T", "té"],
  ["U", "ú"], ["V", "vé"], ["Z", "zet"],
] as const;
const GOAL = 10;
const STORAGE_KEY = "cupilupi:glass-preview:preschool-letters:v1";
type Letter = typeof LETTERS[number][0];
type Progress = { upper: number; lower: number };
type AudioState = "ready" | "loading" | "unavailable";
type Answer = "correct" | "retry" | null;

function shuffled<T>(values: readonly T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeRound(previous?: Letter) {
  const target = shuffled(LETTERS.filter(([letter]) => letter !== previous))[0];
  const choices = shuffled([target, ...shuffled(LETTERS.filter(([letter]) => letter !== target[0])).slice(0, 3)]);
  return { target, choices };
}

function readProgress(): Progress {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    const count = (value: unknown) =>
      typeof value === "number" && Number.isInteger(value) ? Math.min(GOAL, Math.max(0, value)) : 0;
    const upper = count(saved?.upper);
    return { upper, lower: upper === GOAL ? count(saved?.lower) : 0 };
  } catch {
    return { upper: 0, lower: 0 };
  }
}

export function PreschoolLetters({ soundEnabled = true }: { soundEnabled?: boolean }) {
  const [progress, setProgress] = useState(readProgress);
  const [stage, setStage] = useState<"upper" | "lower">(() => progress.upper === GOAL ? "lower" : "upper");
  const [round, setRound] = useState(makeRound);
  const [answer, setAnswer] = useState<Answer>(null);
  const [heard, setHeard] = useState(false);
  const [misses, setMisses] = useState<Letter[]>([]);
  const [audio, setAudio] = useState<AudioState>("ready");
  const [practice, setPractice] = useState(false);
  const currentSpeech = useRef<SpeechSynthesisUtterance | null>(null);
  const audioTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sound = useRef<HTMLButtonElement | null>(null);
  const next = useRef<HTMLButtonElement | null>(null);
  const count = progress[stage];
  const completed = count === GOAL;
  const showChoices = heard && soundEnabled;

  function stopSpeech() {
    if (audioTimer.current !== null) clearTimeout(audioTimer.current);
    audioTimer.current = null;
    if (currentSpeech.current) {
      currentSpeech.current = null;
      window.speechSynthesis?.cancel();
    }
  }

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // The game remains playable when browser storage is disabled.
    }
  }, [progress]);

  useEffect(() => stopSpeech, []);
  useEffect(() => {
    if (!soundEnabled) {
      stopSpeech();
      setHeard(false);
      setAudio("ready");
    }
  }, [soundEnabled]);

  useEffect(() => {
    if (answer === "correct") next.current?.focus();
  }, [answer]);

  function speak(name: string) {
    if (!soundEnabled) return;
    stopSpeech();
    const synthesis = window.speechSynthesis;
    const voice = synthesis?.getVoices().find(({ lang }) => /^sk(?:[-_]|$)/i.test(lang));
    if (!synthesis || !voice || !("SpeechSynthesisUtterance" in window)) {
      setAudio("unavailable");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(name);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    utterance.rate = 0.78;
    currentSpeech.current = utterance;
    setAudio("loading");
    const settle = (played: boolean) => {
      if (currentSpeech.current !== utterance) return;
      if (audioTimer.current !== null) clearTimeout(audioTimer.current);
      audioTimer.current = null;
      currentSpeech.current = null;
      setAudio(played ? "ready" : "unavailable");
      if (played) setHeard(true);
      else synthesis.cancel();
    };
    utterance.onend = () => settle(true);
    utterance.onerror = () => settle(false);
    audioTimer.current = setTimeout(() => settle(false), 3500);
    try {
      synthesis.speak(utterance);
    } catch {
      settle(false);
    }
  }

  function choose(letter: Letter) {
    if (!showChoices || answer === "correct" || misses.includes(letter)) return;
    if (letter !== round.target[0]) {
      setMisses([...misses, letter]);
      setAnswer("retry");
      return;
    }
    if (misses.length === 0) setProgress((previous) => ({
      ...previous,
      [stage]: Math.min(GOAL, previous[stage] + 1),
    }));
    stopSpeech();
    setAudio("ready");
    setAnswer("correct");
  }

  function advance() {
    if (completed) {
      if (stage === "upper") setStage("lower");
      else setPractice(true);
    }
    const newRound = makeRound(round.target[0]);
    setRound(newRound);
    setAnswer(null);
    setMisses([]);
    setHeard(false);
    speak(newRound.target[1]);
    sound.current?.focus();
  }

  function label(letter: Letter) {
    return stage === "upper" ? letter : letter.toLocaleLowerCase("sk");
  }

  return <section className={s.root} aria-labelledby="preschool-letters-heading">
    <header className={s.header}>
      <div>
        <h1 id="preschool-letters-heading">Písmenká</h1>
        <p>{stage === "upper" ? "Veľké tlačené písmená" : "Malé tlačené písmená"}</p>
      </div>
      <span className={s.count} aria-label={`Správne na prvý pokus: ${count} z ${GOAL}`}>{count} / {GOAL}</span>
    </header>
    <div className={s.panel}>
      <h2>Počúvaj a vyber písmenko</h2>
      <Button className={s.listen} disabled={!soundEnabled || audio === "loading" || answer === "correct"}
        icon={<Icon name="volume" />} onClick={() => speak(round.target[1])}>
        <span ref={(node) => { sound.current = node?.parentElement as HTMLButtonElement | null; }}>
          {audio === "loading" ? "Počúvaj…" : heard ? "Pustiť znova" : "Pustiť písmenko"}
        </span>
      </Button>
      <div className={s.choices} aria-label="Možnosti">
        {round.choices.map(([letter]) => <Button variant="secondary" key={letter}
          disabled={!showChoices || misses.includes(letter) || answer === "correct"}
          className={`${s.choice} ${answer === "correct" && letter === round.target[0] ? s.correct : ""}`}
          onClick={() => choose(letter)}>{label(letter)}</Button>)}
      </div>
      <p role="status" className={s.status}>
        {!soundEnabled ? "Najprv zapni zvuk." :
          audio === "unavailable" ? "Na tomto zariadení sa nepodarilo prehrať slovenský hlas." :
          answer === "correct" ? (completed && !practice ? "Výborne, zvládla si to!" : "Výborne!") :
          answer === "retry" ? "Skús ešte raz." : heard ? "Ktoré písmenko si počula?" : "Ťukni na reproduktor."}
      </p>
      {answer === "correct" && <Button onClick={advance} icon={<Icon name="play" />} iconPosition="end">
        <span ref={(node) => { next.current = node?.parentElement as HTMLButtonElement | null; }}>
          {completed && !practice ? (stage === "upper" ? "Skúsiť malé písmená" : "Hrať ďalej") : "Ďalšie písmenko"}
        </span>
      </Button>}
    </div>
  </section>;
}
