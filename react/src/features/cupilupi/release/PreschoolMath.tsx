import {PRESCHOOL_MATH_ROUND_SIZE as ROUND_SIZE} from "./preschoolMathPractice";
import { useLayoutEffect, useRef, useState } from "react";
import { makePreschoolMathRound, startAnswerClock, type PreschoolMathStage } from "./preschoolMathPractice";
import { Card } from "./preschoolControls";
import { learningSounds } from "../../../utils/learningSounds.js";
import { AnswerFeedback } from "./AnswerFeedback";
import { ChildGamePrimaryButton, GameChoices } from "./GameChoices";
import type {createPreschoolProgress} from "../childPreschoolProgress";
import { countArithmeticEvidence } from "../../../../convex/cupilupiRules/preschoolArithmeticEvidence.mjs";
import s from "./PreschoolMath.module.scss";

export function PreschoolMath({persistence}:{persistence:ReturnType<typeof createPreschoolProgress>["math"]}) {
  const {readPreschoolMathStage,recordPreschoolMathRound,readPreschoolArithmeticEvidence,recordPreschoolArithmeticAnswer}=persistence;
  const [mode, setMode] = useState(readPreschoolMathStage);
  const [round, setRound] = useState(() => makePreschoolMathRound(mode, readPreschoolArithmeticEvidence()));
  const [index, setIndex] = useState(0);
  const [correctFirstTry, setCorrectFirstTry] = useState(0);
  const [mistakes, setMistakes] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [incorrect, setIncorrect] = useState<number[]>([]);
  const [nextStage, setNextStage] = useState<PreschoolMathStage | null>(null);
  const finished = nextStage !== null;
  const problem = round[index];
  const clock = useRef<ReturnType<typeof startAnswerClock> | null>(null);
  const responses = useRef<number[]>([]);

  useLayoutEffect(() => {
    if (finished) return;
    const timer = startAnswerClock(performance.now(), !document.hidden);
    clock.current = timer;
    function visibility() { timer.visibility(performance.now(), !document.hidden); }
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      clock.current = null;
    };
  }, [round, index, finished]);

  function start(next: PreschoolMathStage) {
    responses.current = [];
    setMode(next);
    setRound(makePreschoolMathRound(next, readPreschoolArithmeticEvidence()));
    setIndex(0);
    setMistakes(false);
    setCorrectFirstTry(0);
    setAnswered(false);
    setIncorrect([]);
    setNextStage(null);
  }

  function answer(value: number) {
    if (answered || incorrect.includes(value)) return;
    if (responses.current.length === index && clock.current) {
      responses.current.push(clock.current.firstAnswer(performance.now()));
    }
    if (value !== problem.result) {
      learningSounds.incorrect();
      setMistakes(true);
      setIncorrect(previous => [...previous, value]);
      return;
    }
    recordPreschoolArithmeticAnswer(problem);
    learningSounds.correct();
    if (!incorrect.length) setCorrectFirstTry(previous => previous + 1);
    setAnswered(true);
  }

  function advance() {
    if (!answered) return;
    if (index + 1 === ROUND_SIZE) {
      recordPreschoolMathRound(mode, correctFirstTry, responses.current);
      setNextStage(readPreschoolMathStage());
      learningSounds.complete();
      return;
    }
    setIndex(index + 1);
    setAnswered(false);
    setIncorrect([]);
  }

  const practiced = finished ? countArithmeticEvidence(readPreschoolArithmeticEvidence()) : 0;
  return <section className={s.root} aria-label="Plus a mínus">
    <Card className={s.board} hoverable={false}>
      {nextStage ? <>
        <h2 className={s.title}>Kolo je hotové!</h2>
        <p className={s.hint}>{nextStage !== mode
          ? nextStage === "minus" ? "Teraz ideme na odčítanie do 10." : "Teraz budeme striedať plus a mínus."
          : !mistakes ? "Všetkých 10 príkladov máš správne na prvýkrát."
            : "Všetkých 10 príkladov je hotových."}</p>
        {practiced > 0 && <p className={s.hint}>Spolu s Mini kvietkami: {practiced} rôznych príkladov.</p>}
        <ChildGamePrimaryButton onClick={() => start(nextStage)}>
          Ďalšie kolo
        </ChildGamePrimaryButton>
      </> : <>
        <p className={s.position}>Príklad {index + 1} z {ROUND_SIZE}</p>
        <h2 className={s.equation} aria-live="polite">
          {problem.left} {problem.operation === "plus" ? "+" : "−"} {problem.right} = {answered ? problem.result : "?"}
        </h2>
        <GameChoices label="Možnosti odpovede" onChoose={answer} choices={problem.choices.map(value => {
          const wrong = incorrect.includes(value);
          const correct = answered && value === problem.result;
          return {
            value,
            label: value,
            disabled: answered || wrong,
            status: correct ? "correct" : wrong ? "incorrect" : undefined,
            feedback: correct ? <AnswerFeedback result="correct" placement="choice" /> : undefined,
          };
        })} />
        <div className={s.feedback}>
          <p role="status">{answered ? "Správne!" : incorrect.length ? "Skús ešte raz." : "Vyber správne číslo."}</p>
          {answered && <ChildGamePrimaryButton onClick={advance}>{index + 1 === ROUND_SIZE ? "Hotovo" : "Ďalší príklad"}</ChildGamePrimaryButton>}
        </div>
      </>}
    </Card>
  </section>;
}

