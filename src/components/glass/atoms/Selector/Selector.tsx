import { useId } from "react";
import { SlidingSelection, useSlidingSelection } from "../SlidingSelection/SlidingSelection";
import { join } from "../join";
import s from "./Selector.module.scss";

type Option<T> = { value: T; label: string; disabled?: boolean };
type Props<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  previewFocus?: boolean;
  tone?: "soft" | "accent";
};

export function Selector<T extends string>({ label, options, value, onChange, className, previewFocus, tone = "soft" }: Props<T>) {
  const name = useId();
  const { track, frame } = useSlidingSelection('[data-selected="true"]', options, value);

  return <fieldset data-demo-focus={previewFocus || undefined} data-has-indicator={!!frame} data-tone={tone} className={join(s.root, className)}>
    <legend className={s.legend}>{label}</legend>
    <div className={s.track} ref={track}>
      <SlidingSelection frame={frame} tone={tone} />
      {options.map(option => <label key={option.value} className={s.option} data-selected={option.value === value || undefined}>
        <input className={s.input} type="radio" name={name} value={option.value} checked={value === option.value}
          disabled={option.disabled} onChange={() => onChange(option.value)} />
        <span className={s.label}>{option.label}</span>
      </label>)}
    </div>
  </fieldset>;
}
