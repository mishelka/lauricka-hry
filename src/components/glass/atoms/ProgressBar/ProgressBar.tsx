import { join } from "../join";
import s from "./ProgressBar.module.scss";

type Props = {
  label: string;
  value: number;
  max?: number;
  valueText?: string;
  className?: string;
  percentSuffix?: string;
  percentSuffixClassName?: string;
};

export function ProgressBar({ label, value, max = 100, valueText, className, percentSuffix, percentSuffixClassName }: Props) {
  const limit = Number.isFinite(max) && max > 0 ? max : 100;
  const amount = Math.min(limit, Math.max(0, Number.isFinite(value) ? value : 0));
  return <div className={join(s.root, className)}>
    <progress className={s.track} aria-label={label} aria-valuetext={valueText} value={amount} max={limit} />
    <span className={s.value} aria-hidden="true">
      {valueText ?? (max === 100 ? `${Math.round(amount / limit * 100)} %` : `${amount} / ${limit}`)}
      {!valueText && max === 100 && percentSuffix && <span className={percentSuffixClassName}>{` ${percentSuffix}`}</span>}
    </span>
  </div>;
}
