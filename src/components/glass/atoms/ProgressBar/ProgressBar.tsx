type Props = { label: string; value: number; max?: number; className?: string; percentSuffix?: string };
import { join } from "../join";
import s from "./ProgressBar.module.scss";

export function ProgressBar({ label, value, max = 100, className, percentSuffix }: Props) {
  const limit = Number.isFinite(max) && max > 0 ? max : 100;
  const amount = Math.min(limit, Math.max(0, Number.isFinite(value) ? value : 0));
  return <div className={join(s.root, className)}>
    <progress className={s.track} aria-label={label} value={amount} max={limit} />
    <span className={s.value} aria-hidden="true">{max === 100 ? `${Math.round(amount / limit * 100)} %${percentSuffix ? ` ${percentSuffix}` : ""}` : `${amount} / ${limit}`}</span>
  </div>;
}
