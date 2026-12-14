import { useState } from "react";
import { Button, Card } from "../components/glass/atoms";
import s from "./PreschoolMath.module.scss";

const STORAGE_KEY = "cupilupi:amalka:preschool-math:v1";
const ROUND_SIZE = 10;
type Mode = "plus" | "minus";
type Problem = { left: number; right: number; result: number; choices: number[] };

function shuffled<T>(values: readonly T[]): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function makeRound(mode: Mode): Problem[] {
  // One unseen exercise per result keeps each round varied and covers the whole range.
  const results = shuffled(Array.from({ length: 11 }, (_, i) => i)).slice(0, ROUND_SIZE);
  return results.map(result => {
    const other = Math.floor(Math.random() * ((mode === "plus" ? result : 10 - result) + 1));
    const wrong = shuffled(Array.from({ length: 11 }, (_, i) => i)
      .filter(n => n !== result && Math.abs(n - result) <= 3)).slice(0, 3);
    return {
      left: mode === "plus" ? result - other : result + other,
      right: other,
      result,
      choices: shuffled([result, ...wrong]),
    };
  });
}

function readUnlocked() {
  try { return window.localStorage.getItem(STORAGE_KEY) === "minus-unlocked"; }
  catch { return false; }
}

export function PreschoolMath() {
  const [unlocked, setUnlocked] = useState(readUnlocked);
  const [mode, setMode] = useState<Mode>("plus");
  const [round, setRound] = useState(() => makeRound("plus"));
  const [index, setIndex] = useState(0);
  const [mistakes, setMistakes] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [incorrect, setIncorrect] = useState<number[]>([]);
  const [justUnlocked, setJustUnlocked] = useState(false);
  const [finished, setFinished] = useState(false);
  const problem = round[index];

  function start(next: Mode) {
    setMode(next);
    setRound(makeRound(next));
    setIndex(0);
    setMistakes(false);
    setAnswered(false);
    setIncorrect([]);
    setJustUnlocked(false);
    setFinished(false);
  }

  function answer(value: number) {
    if (answered || incorrect.includes(value)) return;
    if (value !== problem.result) {
      setMistakes(true);
      setIncorrect(previous => [...previous, value]);
      return;
    }
    setAnswered(true);
  }

  function advance() {
    if (!answered) return;
    if (index + 1 === ROUND_SIZE) {
      if (mode === "plus" && !mistakes && !unlocked) {
        setUnlocked(true);
        setJustUnlocked(true);
        try { window.localStorage.setItem(STORAGE_KEY, "minus-unlocked"); }
        catch { /* The stage is still unlocked for the current visit. */ }
      }
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    setAnswered(false);
    setIncorrect([]);
  }

  return <section className={s.root} aria-label="Plus a mínus">
    <div className={s.modes} aria-label="Vyber si počítanie">
      <Button variant={mode === "plus" ? "primary" : "secondary"} aria-pressed={mode === "plus"}
        onClick={() => mode !== "plus" && start("plus")}>Plus</Button>
      <Button variant={mode === "minus" ? "primary" : "secondary"} aria-pressed={mode === "minus"}
        disabled={!unlocked} onClick={() => mode !== "minus" && start("minus")}>
        {unlocked ? null : <span aria-hidden="true">🔒 </span>}Mínus
      </Button>
    </div>
    {!unlocked && <p className={s.hint}>Keď zvládneš 10 príkladov na plus bez chyby, otvorí sa mínus.</p>}
    <Card className={s.board} hoverable={false}>
      {finished ? <>
        <h2 className={s.title}>{justUnlocked ? "Mínus je odomknuté!" : "Kolo je hotové!"}</h2>
        <p className={s.hint}>{justUnlocked ? "Teraz môžeš skúsiť odčítanie do 10."
          : !mistakes ? "Všetkých 10 príkladov máš správne na prvýkrát."
            : "Vyriešila si všetkých 10 príkladov."}</p>
        <Button onClick={() => start(justUnlocked ? "minus" : mode)}>
          {justUnlocked ? "Skúsiť mínus" : "Hrať znova"}
        </Button>
      </> : <>
        <progress className={s.progress} max={ROUND_SIZE} value={index + Number(answered)}
          aria-label="Vyriešené príklady" />
        <p className={s.hint}>Príklad {index + 1} z {ROUND_SIZE}</p>
        <h2 className={s.equation} aria-live="polite">
          {problem.left} {mode === "plus" ? "+" : "−"} {problem.right} = {answered ? problem.result : "?"}
        </h2>
        <div className={s.answers} aria-label="Možnosti odpovede">
          {problem.choices.map(value => {
            const wrong = incorrect.includes(value);
            const correct = answered && value === problem.result;
            return <Button key={value} className={s.answer} variant="secondary"
              data-state={correct ? "correct" : wrong ? "incorrect" : undefined}
              disabled={answered || wrong} onClick={() => answer(value)}>{value}</Button>;
          })}
        </div>
        <div className={s.feedback}>
          <p role="status">{answered ? "Správne!" : incorrect.length ? "Skús ešte raz." : "Vyber správne číslo."}</p>
          {answered && <Button onClick={advance}>{index + 1 === ROUND_SIZE ? "Hotovo" : "Ďalší príklad"}</Button>}
        </div>
      </>}
    </Card>
  </section>;
}

