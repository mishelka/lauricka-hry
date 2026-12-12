import { useId } from "react";
import s from "./MasteryProgress.module.scss";

type Props = {
  label: string;
  total: number;
  mastered?: number;
  almost?: number;
  learning?: number;
  showLegend?: boolean;
};

const labels = {
  mastered: "Viem dobre",
  almost: "Už skoro viem",
  learning: "Učím sa",
  fresh: "Ešte neprecvičené",
} as const;

const toCount = (value: number) => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;

export function MasteryProgress({ label, total, mastered = 0, almost = 0, learning = 0, showLegend = true }: Props) {
  const titleId = useId();
  const limit = toCount(total);
  const known = Math.min(limit, toCount(mastered));
  const nearly = Math.min(limit - known, toCount(almost));
  const inPractice = Math.min(limit - known - nearly, toCount(learning));
  const segments = [
    { level: "mastered", count: known },
    { level: "almost", count: nearly },
    { level: "learning", count: inPractice },
    { level: "fresh", count: limit - known - nearly - inPractice },
  ] as const;

  return <figure className={s.root} aria-labelledby={titleId}>
    <figcaption className={s.caption}>
      <strong id={titleId}>{label}</strong>
      <span>{limit > 0 ? `${known} z ${limit} zvládnutých` : "Zatiaľ bez príkladov"}</span>
    </figcaption>
    <div className={s.track} aria-hidden="true">
      {segments.filter(({ count }) => count > 0).map(({ level, count }) =>
        <span key={level} data-mastery={level} className={s.segment} style={{ flexGrow: count }} />)}
    </div>
    {limit > 0 && <ul className={showLegend ? s.legend : s.hiddenLegend} aria-label="Rozpis zvládnutia">
      {segments.map(({ level, count }) =>
        <li key={level} className={s.legendItem}>
          <span className={s.swatch} data-mastery={level} aria-hidden="true" />
          <span>{labels[level]}</span><b>{count}</b>
        </li>)}
    </ul>}
  </figure>;
}
