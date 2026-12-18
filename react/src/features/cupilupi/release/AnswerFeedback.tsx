import { Icon } from "./preschoolControls";
import s from "./AnswerFeedback.module.scss";

const SPARKS = [0, 1, 2, 3, 4, 5, 6, 7];
export type AnswerResult = "correct" | "incorrect";

export function AnswerFeedback({ result, placement }: { result: AnswerResult; placement: "choice" | "scene" }) {
  return <span className={`${s.mark} ${s[placement]}`} data-answer-feedback={result} aria-hidden="true">
    {result === "correct"
      ? <span className={s.sparks}>{SPARKS.map(direction => <i key={direction} data-direction={direction} />)}</span>
      : placement === "choice" ? (
        <svg className={s.penCross} viewBox="0 0 64 64" fill="none" focusable="false">
          <path pathLength="1" d="M10 10 Q28 26 54 54" />
          <path pathLength="1" d="M54 12 Q31 31 11 53" />
        </svg>
      ) : <span className={s.missMark}><Icon name="close" /></span>}
  </span>;
}
