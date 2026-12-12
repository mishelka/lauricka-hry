import { useId, type ReactNode } from "react";
import { Badge, Button, Card, Icon, ProgressBar, Typography } from "../../atoms";
import s from "./GameCard.module.scss";

type GameProgress = { value: number; total: number };

type GameState =
  | { state: "new" | "inProgress" | "completed"; onPlay: () => void; progress?: GameProgress }
  | { state: "locked" | "comingSoon"; onPlay?: never; progress?: never };

export type GameCardProps = {
  title: string;
  description?: string;
  subject: "math" | "slovak";
  artwork?: ReactNode;
  tone?: "counting" | "flowers";
} & GameState;

const actions = {
  new: "Začať hrať",
  inProgress: "Pokračovať",
  completed: "Zahrať znova",
  locked: "Zamknuté",
  comingSoon: "Pripravuje sa",
} as const;

export function GameCard({ title, description, subject, artwork, tone, state, onPlay, progress }: GameCardProps) {
  const titleId = useId();
  const descriptionId = useId();
  const playable = typeof onPlay === "function";
  const label = actions[state];
  const subjectName = subject === "math" ? "Matematika" : "Slovenčina";

  return <Card className={s.root} data-subject={subject} data-art-tone={tone} data-state={state} aria-labelledby={titleId}>
    <div className={s.hero}>
      <Badge className={s.subject} tone={subject === "math" ? "violet" : "green"}>{subjectName}</Badge>
      <div className={s.art} aria-hidden="true">
        {artwork ?? <span className={s.fallback}><Icon name={subject === "math" ? "calculator" : "book"} size="xl" /></span>}
      </div>
    </div>
    <div className={s.content}>
      <div className={s.text}>
        <h3 id={titleId} className={s.title} title={title}>{title}</h3>
        {description && <span id={descriptionId} className={s.description} title={description}>{description}</span>}
      </div>
      <div className={s.progressSlot}>
        {progress && <ProgressBar label={`Pokrok: ${title}`} value={progress.value} max={progress.total} />}
      </div>
    </div>
    <div className={s.footer}>
      <Typography as="span" className={s.caption}>{state === "completed" ? "Dokončené" : label}</Typography>
      <span className={playable ? s.action : s.lock} aria-hidden="true">
        <Icon name={!playable ? "lock" : state === "completed" ? "refresh" : "play"} size="m" />
      </span>
    </div>
    {playable && <Button className={s.hitArea} variant="quiet" aria-label={`${label}: ${title}`}
      aria-describedby={description ? descriptionId : undefined} onClick={onPlay} />}
  </Card>;
}
