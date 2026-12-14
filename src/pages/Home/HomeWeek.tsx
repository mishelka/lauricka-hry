import { useId } from "react";
import { Icon, type IconName } from "../../components/glass/atoms/Icon/Icon";
import { Typography } from "../../components/glass/atoms";
import s from "./HomeWeek.module.scss";

// The Glass prototype has no weekly history yet. Show the Figma sample without saving it.
const sample = [
  { icon: "game", value: 8, label: "dokončených hier" },
  { icon: "star", value: 14, label: "nových hviezd" },
  { icon: "check", value: 4, label: "dni hrania za sebou" },
  { icon: "trophy", value: 126, label: "hviezd celkom" },
] as const satisfies readonly { icon: IconName; value: number; label: string }[];

export function HomeWeek() {
  const titleId = useId();
  return <section className={s.root} aria-labelledby={titleId}>
    <div className={s.intro}>
      <Typography variant="eyebrow" className={s.kicker}>Tvoj týždeň</Typography>
      <h2 id={titleId}>Ide ti to výborne!</h2>
    </div>
    <ul className={s.stats}>
      {sample.map(({ icon, value, label }) => <li className={s.stat} key={icon}>
        <div className={s.value}><Icon name={icon} size="s" /><strong>{value}</strong></div>
        <span className={s.label}>{label}</span>
      </li>)}
    </ul>
  </section>;
}