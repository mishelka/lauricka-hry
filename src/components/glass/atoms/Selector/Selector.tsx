import { useId } from "react";
type Option<T> = { value: T; label: string; disabled?: boolean };
type Props<T extends string> = { label: string; options: readonly Option<T>[]; value: T; onChange: (value: T) => void; className?: string; previewFocus?: boolean };
import { join } from "../join";
import s from "./Selector.module.scss";

export function Selector<T extends string>({ label, options, value, onChange, className, previewFocus }: Props<T>) {
  const name = useId();
  return <fieldset data-demo-focus={previewFocus || undefined} className={join(s.root, className)}>
    <legend className={s.legend}>{label}</legend>
    {options.map(option => <label key={option.value} className={s.option}>
      <input className={s.input} type="radio" name={name} value={option.value} checked={value === option.value}
        disabled={option.disabled} onChange={() => onChange(option.value)} />
      <span className={s.label}>{option.label}</span>
    </label>)}
  </fieldset>;
}
