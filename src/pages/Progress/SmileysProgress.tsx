import { useEffect, useId, useRef, useState } from "react";
import { ALL_SMILEYS } from "../../../react/src/data/smileysData.js";
import { Button, FloatingButton, Icon } from "../../components/glass/atoms";
import type { PreviewProgress } from "../../features/prototype/previewProgress";
import s from "./SmileysProgress.module.scss";

const stickerDetails: Record<string, { art: number; category?: string; desc?: string }> = {
  sm_party: { art: 0, category: "Oslava", desc: "Každý malý úspech si zaslúži oslavu!" },
  sm_cool: { art: 1, category: "Smajlíky", desc: "S okuliarmi aj bez nich, najviac ti pristane odvaha skúšať nové veci." },
  sm_rainbow: { art: 2, desc: "Keď sa slnko stretne s dažďom, obloha sa zafarbí do dúhy." },
  sm_cat: { art: 3, desc: "Zvedavá mačička sa nebojí preskúmať každý kút." },
  sm_owl: { art: 4 },
  sm_bear: { art: 5, category: "Hračky", desc: "Mäkký kamarát s mašľou, ktorý ti drží palce pri každej hre." },
};

function SmileyArt({ id, emoji }: { id: string; emoji: string }) {
  const details = stickerDetails[id];
  return details
    ? <span className={s.sticker} aria-hidden="true" style={{ backgroundPosition: `${(details.art % 3) * 50}% ${details.art < 3 ? 0 : 100}%` }} />
    : <span className={s.emoji} aria-hidden="true">{emoji}</span>;
}

export function SmileysProgress({ smileys }: { smileys: PreviewProgress["smileys"] }) {
  const unlocked = smileys.length === 0 && import.meta.env.DEV && ["localhost", "127.0.0.1"].includes(location.hostname)
    ? ALL_SMILEYS.filter(item => Boolean(stickerDetails[item.id]))
    : smileys;
  const unlockedIds = new Set(unlocked.map(item => item.id));
  const [selection, select] = useState<{ id: string; direction: -1 | 0 | 1 } | null>(null);
  const preview = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const detailId = useId();
  const titleId = useId();
  const index = unlocked.findIndex(item => item.id === selection?.id);
  const active = unlocked[index];
  const details = active ? stickerDetails[active.id] : undefined;
  const isOpen = Boolean(active);
  const dotStart = Math.max(0, Math.min(index - 3, unlocked.length - 7));

  useEffect(() => {
    if (!isOpen) return;
    const element = preview.current;
    element?.focus({ preventScroll: true });
    if (element && element.getBoundingClientRect().top < 0) {
      element.scrollIntoView({ block: "start" });
    }
  }, [isOpen]);

  function close() {
    select(null);
    trigger.current?.focus({ preventScroll: true });
  }
  function move(direction: -1 | 1) {
    if (unlocked.length <= 1) return;
    const next = unlocked[(index + direction + unlocked.length) % unlocked.length];
    select({ id: next.id, direction });
  }

  return <div className={s.root}
    onKeyDown={e => {
      if (!active || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      if (preview.current?.contains(e.target as Node) && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault(); move(e.key === "ArrowLeft" ? -1 : 1);
      }
    }}>
    <header className={s.heading}>
      <h2 id="progress-area-heading">Smajlíky</h2>
      <p className={s.count}><strong>{unlocked.length}/{ALL_SMILEYS.length}</strong> smajlíkov</p>
    </header>
    {active && <article className={s.detail} ref={preview} tabIndex={-1} aria-labelledby={titleId}
      id={detailId} data-smiley-tone={active.tone}>
      <div aria-live="polite" aria-atomic="true">
        <div className={s.slide} key={active.id} data-direction={selection?.direction}>
          <SmileyArt id={active.id} emoji={active.emoji} />
          <div className={s.summary}>
            <span className={s.category}>{details?.category ?? active.category}</span>
            <h3 id={titleId}>{active.name}</h3>
            <p>{details?.desc ?? active.desc}</p>
            <span className={s.srOnly}>{index + 1} z {unlocked.length} odomknutých smajlíkov</span>
          </div>
        </div>
      </div>
      <FloatingButton className={s.close} size="compact" variant="tinted" label="Zavrieť náhľad"
        icon={<Icon name="close" />} onClick={close} />
      {unlocked.length > 1 && <div className={s.controls}>
        <FloatingButton className={s.prev} size="compact" variant="tinted" label="Predchádzajúci odomknutý smajlík"
          icon={<Icon name="chevron" />} onClick={() => move(-1)} />
        <div className={s.dots} aria-hidden="true">
          {unlocked.slice(dotStart, dotStart + 7)
            .map(item => <span key={item.id} data-active={item.id === active.id || undefined} />)}
        </div>
        <FloatingButton size="compact" variant="tinted" label="Nasledujúci odomknutý smajlík"
          icon={<Icon name="chevron" />} onClick={() => move(1)} />
      </div>}
    </article>}
    <ul className={s.grid} aria-label="Miesta v zbierke">
      {ALL_SMILEYS.map((item, slot) => <li key={item.id} data-smiley-tone={unlockedIds.has(item.id) ? item.tone : undefined}>
        {unlockedIds.has(item.id)
          ? <Button className={`${s.tile} ${s.unlocked}`} variant="quiet" aria-current={active?.id === item.id || undefined}
            aria-controls={isOpen ? detailId : undefined}
            onClick={event => {
              if (active?.id === item.id) { close(); return; }
              trigger.current = event.currentTarget;
              select({ id: item.id, direction: 0 });
            }}>
            <SmileyArt id={item.id} emoji={item.emoji} /><span>{item.name}</span>
          </Button>
          : <div className={s.tile}>
            <span className={s.lock}><Icon name="lock" size="m" /></span>
            <span><span className={s.srOnly}>Zamknuté miesto </span>{slot + 1}</span>
          </div>}
      </li>)}
    </ul>
  </div>;
}

