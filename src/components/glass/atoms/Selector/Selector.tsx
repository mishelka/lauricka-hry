import { useId, useLayoutEffect, useRef, useState } from "react";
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
};

type IndicatorFrame = { x: number; y: number; width: number; height: number };

function sameFrame(a: IndicatorFrame | null, b: IndicatorFrame) {
  return a !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export function Selector<T extends string>({ label, options, value, onChange, className, previewFocus }: Props<T>) {
  const name = useId();
  const track = useRef<HTMLDivElement>(null);
  const selected = useRef<HTMLLabelElement>(null);
  const [frame, setFrame] = useState<IndicatorFrame | null>(null);

  useLayoutEffect(() => {
    const group = track.current;
    const option = selected.current;
    if (!group || !option) {
      setFrame(null);
      return;
    }

    function measure(group: HTMLDivElement, option: HTMLLabelElement) {
      const area = group.getBoundingClientRect();
      const bounds = option.getBoundingClientRect();
      const next = { x: bounds.left - area.left, y: bounds.top - area.top, width: bounds.width, height: bounds.height };
      setFrame(previous => sameFrame(previous, next) ? previous : next);
    }

    measure(group, option);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measure(group, option));
    observer.observe(group);
    for (const item of group.querySelectorAll("label")) observer.observe(item);
    return () => observer.disconnect();
  }, [value, options]);

  return <fieldset data-demo-focus={previewFocus || undefined} data-has-indicator={!!frame} className={join(s.root, className)}>
    <legend className={s.legend}>{label}</legend>
    <div className={s.track} ref={track}>
      {frame && <span className={s.indicator} data-selector-indicator aria-hidden="true" style={{
        transform: `translate(${frame.x}px, ${frame.y}px)`, width: frame.width, height: frame.height,
      }} />}
      {options.map(option => <label key={option.value} className={s.option} ref={option.value === value ? selected : undefined}>
        <input className={s.input} type="radio" name={name} value={option.value} checked={value === option.value}
          disabled={option.disabled} onChange={() => onChange(option.value)} />
        <span className={s.label}>{option.label}</span>
      </label>)}
    </div>
  </fieldset>;
}
