import { useId, useRef } from "react";
import s from "./VariantCarousel.module.scss";

type Props<V extends string> = {
  label: string;
  options: readonly V[];
  value: V;
  onChange: (value: V) => void;
};

export function VariantCarousel<V extends string>({ label, options, value, onChange }: Props<V>) {
  const statusId = useId();
  const swipeStart = useRef<{ id: number; x: number; y: number } | null>(null);
  const index = Math.max(0, options.indexOf(value));

  function step(direction: -1 | 1) {
    if (options.length > 1) {
      onChange(options[(index + direction + options.length) % options.length]);
    }
  }

  return <div className={s.root} role="group" aria-label={label}
    onKeyDown={event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    }}>
    <button className={s.arrow} type="button" aria-label={label + ": predchádzajúci"}
      aria-describedby={statusId} disabled={options.length < 2} onClick={() => step(-1)}>
      <svg className={s.chevron} aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor">
        <path d="M10 3 5 8l5 5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
    <div className={s.status} id={statusId} aria-live="polite" aria-atomic="true"
      onPointerDown={event => {
        if (event.pointerType === "mouse" || !event.isPrimary) return;
        swipeStart.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerUp={event => {
        const start = swipeStart.current;
        swipeStart.current = null;
        if (!start || start.id !== event.pointerId) return;
        const x = event.clientX - start.x;
        const y = event.clientY - start.y;
        if (Math.abs(x) >= 32 && Math.abs(x) > Math.abs(y)) step(x < 0 ? 1 : -1);
      }}
      onPointerCancel={() => { swipeStart.current = null; }}>
      <span>{options[index]}</span>
      <span className={s.counter}>{index + 1} / {options.length}</span>
    </div>
    <button className={s.arrow} type="button" aria-label={label + ": nasledujúci"}
      aria-describedby={statusId} disabled={options.length < 2} onClick={() => step(1)}>
      <svg className={s.chevron} aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor">
        <path d="m6 3 5 5-5 5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  </div>;
}
