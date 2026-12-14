import { useEffect, useLayoutEffect, useRef, useState, type TouchEvent } from "react";
import { Button, Icon } from "../../components/glass/atoms";
import { practiceStates, type PracticeFact } from "../../features/prototype/mathProgress";
import { MathTablePicker, type MathTables } from "./MathTablePicker";
import { getTableSwipeStep, startsInSwipeArea, type SwipePoint } from "../../features/prototype/mathSwipe";
import s from "./MathProgress.module.scss";

function PracticePanel({ title, facts, revealed, onReveal, outgoing }: {
  title: string; facts: readonly PracticeFact[]; revealed: string | null; onReveal: (id: string) => void; outgoing?: boolean;
}) {
  const mastered = facts.filter(fact => fact.state === "mastered").length;
  return <section className={s.panel} aria-label={title}>
    <header className={s.panelHeading}><h3>{title}</h3><strong>{mastered} z {facts.length}</strong></header>
    <ul className={s.examples}>
      {facts.map(fact => {
        const open = revealed === fact.id;
        const state = practiceStates.find(state => state.id === fact.state)!;
        return <li key={fact.id}>
          <button type="button" className={s.fact} data-practice={fact.state} data-revealed={open}
            aria-label={`${open ? `${fact.expression} = ${fact.result}. Skryť výsledok` : `${fact.expression}. Ukázať výsledok`}. ${state.label}, ${fact.streak} z ${fact.target}`}
            aria-pressed={open} tabIndex={outgoing ? -1 : undefined} onClick={() => onReveal(fact.id)}>
            <span className={s.flip} aria-hidden="true">
              <span className={s.face}>
                {fact.expression}
                <span className={s.dots}>{Array.from({ length: fact.target }, (_, index) =>
                  <i key={index} data-earned={index < fact.streak || undefined} />)}</span>
              </span>
              <span className={`${s.face} ${s.answer}`}>{fact.result}</span>
            </span>
          </button>
        </li>;
      })}
    </ul>
  </section>;
}

function TableContent({ active, revealed, onReveal, outgoing = false }: {
  active: MathTables[number]; revealed: string | null; onReveal: (id: string) => void; outgoing?: boolean;
}) {
  return <>
    <div className={s.panels}>
      <PracticePanel title="Násobenie" facts={active.multiplication} revealed={revealed} onReveal={onReveal} outgoing={outgoing} />
      <PracticePanel title="Delenie" facts={active.division} revealed={revealed} onReveal={onReveal} outgoing={outgoing} />
    </div>
    <section className={s.panel} aria-labelledby={outgoing ? undefined : "multiplication-reference"}>
      <header className={s.panelHeading}><h3 id={outgoing ? undefined : "multiplication-reference"}>Zopakuj si</h3></header>
      <ul className={s.equations}>
        {active.multiplication.map(item => <li key={item.id}>{item.expression} = <strong>{item.result}</strong></li>)}
      </ul>
    </section>
  </>;
}

export function MathProgress({ tables, table, onTableChange, onPlay }: {
  tables: MathTables; table: number; onTableChange: (table: number) => void; onPlay: () => void;
}) {
  const active = tables[table - 1];
  const [revealed, setRevealed] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const sync = () => {
      const width = viewport.getBoundingClientRect().width;
      const duration = Math.min(850, 480 + Math.max(0, width - 480) * .48);
      viewport.style.setProperty("--table-slide-time", Math.round(duration) + "ms");
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);
  const swipe = useRef<{ id: number; start: SwipePoint } | null>(null);
  const suppressClickUntil = useRef(0);
  const [motion, setMotion] = useState<{ current: number; previous: number | null }>({ current: table, previous: null });
  if (motion.current !== table) {
    setMotion({ current: table, previous: motion.current });
    setRevealed(null);
  }
  const direction = motion.previous === null ? undefined : table > motion.previous ? "next" : "previous";

  function startSwipe(event: TouchEvent<HTMLElement>) {
    const touch = event.touches[0];
    const width = window.visualViewport?.width ?? window.innerWidth;
    swipe.current = event.touches.length === 1 && startsInSwipeArea(touch.clientX, width)
      ? { id: touch.identifier, start: { x: touch.clientX, y: touch.clientY } } : null;
  }

  function trackSwipe(event: TouchEvent<HTMLElement>) {
    const gesture = swipe.current;
    const touch = event.touches[0];
    if (!gesture || event.touches.length !== 1 || touch.identifier !== gesture.id) {
      swipe.current = null;
      return;
    }
    const vertical = Math.abs(touch.clientY - gesture.start.y);
    const horizontal = Math.abs(touch.clientX - gesture.start.x);
    if (vertical > 24 && vertical > horizontal * .8) swipe.current = null;
  }

  function finishSwipe(event: TouchEvent<HTMLElement>) {
    const gesture = swipe.current;
    swipe.current = null;
    if (!gesture || event.touches.length) return;
    const touch = Array.from(event.changedTouches).find(candidate => candidate.identifier === gesture.id);
    if (!touch) return;
    const next = getTableSwipeStep(gesture.start, { x: touch.clientX, y: touch.clientY }, table);
    if (next === table) return;
    suppressClickUntil.current = performance.now() + 350;
    onTableChange(next);
  }
  useEffect(() => {
    if (!revealed) return;
    const timer = window.setTimeout(() => setRevealed(null), 3000);
    return () => window.clearTimeout(timer);
  }, [revealed]);
  const reveal = (id: string) => setRevealed(previous => previous === id ? null : id);

  return <div className={s.root}>
    <MathTablePicker tables={tables} table={table} onTableChange={next => { setRevealed(null); onTableChange(next); }} />
    <div className={s.carouselViewport} ref={viewportRef}>
      <div className={s.carousel} data-table-direction={direction}
        onTouchStart={startSwipe} onTouchMove={trackSwipe} onTouchEnd={finishSwipe}
        onTouchCancel={() => { swipe.current = null; }}
        onClickCapture={event => {
          if (event.detail > 0 && performance.now() < suppressClickUntil.current) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}>
        {motion.previous !== null && <div key={`old-${table}`} className={`${s.slide} ${s.outgoing}`} aria-hidden="true">
          <TableContent active={tables[motion.previous - 1]} revealed={null} onReveal={reveal} outgoing />
        </div>}
        <div key={`table-${table}`} className={`${s.slide} ${s.incoming}`}
          onAnimationEnd={event => {
            if (event.target === event.currentTarget && motion.previous !== null) setMotion({ current: table, previous: null });
          }}>
          <TableContent active={active} revealed={revealed} onReveal={reveal} />
        </div>
      </div>
    </div>
    <ul className={s.legend} aria-label="Legenda zvládnutia">
      {practiceStates.map(state => <li key={state.id}><i data-practice={state.id} aria-hidden="true" />{state.label}</li>)}
    </ul>
    <Button className={s.play} variant="secondary" onClick={onPlay}>
      <Icon name="calculator" size="s" /> Rátať ďalej <Icon name="chevron" size="s" />
    </Button>
  </div>;
}
