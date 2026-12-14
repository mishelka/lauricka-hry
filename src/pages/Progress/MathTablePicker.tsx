import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "../../components/glass/atoms";
import { SlidingSelection, useSlidingSelection } from "../../components/glass/atoms/SlidingSelection/SlidingSelection";
import type { buildMathTables } from "../../features/prototype/mathProgress";
import s from "./MathProgress.module.scss";

export type MathTables = ReturnType<typeof buildMathTables>;

type PickerProps = {
  tables: MathTables;
  table: number;
  onTableChange: (table: number) => void;
};

function TableStepButton({ table, step, onTableChange }: Pick<PickerProps, "table" | "onTableChange"> & { step: -1 | 1 }) {
  const next = table + step;
  return <button type="button" className={s.stepButton} data-step={step}
    aria-label={step < 0 ? "Predchádzajúca násobilka" : "Nasledujúca násobilka"}
    disabled={next < 1 || next > 10} onClick={() => onTableChange(next)}>
    <span className={s.stepDisc}><Icon name="chevron" size="s" /></span>
  </button>;
}

export function MathTablePicker({ tables, table, onTableChange, compact = false }: PickerProps & {
  compact?: boolean;
}) {
  const { track, frame } = useSlidingSelection('button[aria-pressed="true"] span', tables, String(table));
  const picker = <div className={s.picker} ref={track} data-has-ring={!!frame} data-math-picker={compact ? "popup" : "inline"}
    role="group" aria-label="Vyber násobilku">
    <SlidingSelection frame={frame} />
    {tables.map(item => <button type="button" key={item.table} aria-pressed={item.table === table}
      aria-label={`Násobilka ${item.table}. ${item.summary}`} onClick={() => onTableChange(item.table)}>
      <span style={{ background: item.background }}>{item.table}</span>
    </button>)}
  </div>;
  if (compact) return picker;
  return <div className={s.pickerWithArrows} data-math-picker-shell>
    <TableStepButton table={table} step={-1} onTableChange={onTableChange} />
    {picker}
    <TableStepButton table={table} step={1} onTableChange={onTableChange} />
  </div>;
}

export function MathTableDropdown({ tables, table, onTableChange }: PickerProps) {
  const [open, setOpen] = useState(false);
  const popupId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeAndFocus = () => {
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  };
  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLButtonElement>('[data-math-picker="popup"] button[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return <div className={`${s.root} ${s.dropdown}`} ref={root}
    onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}
    onKeyDown={event => {
      if (open && event.key === "Escape") { event.preventDefault(); closeAndFocus(); }
    }}>
    <button type="button" className={s.trigger} ref={trigger}
      aria-label={`Zmeniť násobilku, vybrané číslo ${table}`} aria-expanded={open} aria-controls={open ? popupId : undefined}
      onClick={() => setOpen(previous => !previous)}>
      <span style={{ background: tables[table - 1].background }}>{table}</span>
      <Icon name="chevron" size="s" />
    </button>
    {open && <div className={s.popup} id={popupId}>
      <MathTablePicker tables={tables} table={table} compact onTableChange={next => { onTableChange(next); closeAndFocus(); }} />
    </div>}
  </div>;
}

export function MathTableStepper({ tables, table, onTableChange }: PickerProps) {
  const active = tables[table - 1];
  return <div className={`${s.root} ${s.stepper}`} role="group" aria-label="Posun násobilky">
    <TableStepButton table={table} step={-1} onTableChange={onTableChange} />
    <span className={s.stepNumber} style={{ background: active.background }} aria-live="polite" aria-label={`Násobilka ${table}`}>{table}</span>
    <TableStepButton table={table} step={1} onTableChange={onTableChange} />
  </div>;
}
