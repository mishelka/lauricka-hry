import { useId, type ReactNode } from "react";
import { Button, Card, Icon } from "../../atoms";
import { LevelProgress } from "../../atoms/LevelProgress/LevelProgress";
import s from "./WordGroupCard.module.scss";

export type WordGroupTone = "blue" | "violet" | "pink" | "orange" | "teal" | "indigo" | "lime";
export function WordGroupCard({ letter, tone, levels, artwork, state, onResume }: {
  letter: string; tone: WordGroupTone; levels: readonly boolean[]; artwork: ReactNode;
  state: "complete" | "current" | "locked"; onResume?: () => void;
}) {
  const id = useId();
  const completed = levels.filter(Boolean).length;
  return <Card className={s.root} data-word-group={letter} data-tone={tone} data-group-state={state} aria-labelledby={id}>
    <div className={s.art}>
      <h3 id={id}><span className={s.srOnly}>Slová po </span>{letter}</h3>
      <div className={s.illustration}>{artwork}</div>
    </div>
    <div className={s.body}>
      <span className={s.count} aria-hidden="true">{completed} z {levels.length} levelov</span>
      <LevelProgress levels={levels} label={`Slová po ${letter}`} />
      <div className={s.footer}>
        {state === "current" && onResume && <Button className={s.resume} onClick={onResume} aria-label={`Učiť sa ďalej: Slová po ${letter}`}><span>Učiť sa ďalej</span><Icon name="play" size="s" /></Button>}
        {state === "complete" && <span className={s.complete}><Icon name="check" size="s" /> Zvládnuté</span>}
        {state === "locked" && <span className={s.locked}>{completed ? "Zamknuté" : "Ešte nehrané"}</span>}
      </div>
    </div>
  </Card>;
}
