import { useId, type ReactNode } from "react";
import { SlidingSelection, useSlidingSelection } from "../SlidingSelection/SlidingSelection";
import { join } from "../join";
import s from "./Selector.module.scss";

type Option<T> = { value: T; label: string; icon?: ReactNode; disabled?: boolean };
type Props<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  previewFocus?: boolean;
  followTrack?: boolean | "compact";
  tone?: "soft" | "accent";
};

export function Selector<T extends string>({ label, options, value, onChange, className, previewFocus, followTrack = false, tone = "soft" }: Props<T>) {
  const name = useId();
  const { track, frame } = useSlidingSelection('[data-selected="true"]', options, value, followTrack !== true);
  const index = followTrack ? options.findIndex(option => option.value === value) : -1;
  const segment = index >= 0 ? { index, count: options.length } : undefined;

  return <fieldset data-demo-focus={previewFocus || undefined} data-has-indicator={!!(segment ?? frame)} data-tone={tone} className={join(s.root, className)}>
    <legend className={s.legend}>{label}</legend>
    <div className={s.track} ref={track} data-segmented={!!followTrack || undefined} data-adaptive-width={followTrack === "compact" || undefined}>
      <SlidingSelection frame={frame} segment={segment} tone={tone} />
      {followTrack === "compact" && <SlidingSelection frame={frame} tone={tone} />}
      {options.map(option => <label key={option.value} className={s.option} data-selected={option.value === value || undefined}>
        <input className={s.input} type="radio" name={name} value={option.value} checked={value === option.value}
          disabled={option.disabled} onChange={() => onChange(option.value)} />
        <span className={s.label} data-selector-with-icon={!!option.icon || undefined}>
          {option.icon ? <>{option.icon}<span data-selector-text>{option.label}</span></> : option.label}
        </span>
      </label>)}
    </div>
  </fieldset>;
}
