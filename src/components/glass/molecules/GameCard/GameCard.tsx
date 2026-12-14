import { useId, type ReactNode } from "react";
import { Badge, Button, Card, Icon, ProgressBar, Typography } from "../../atoms";
import s from "./GameCard.module.scss";

type GameProgress = { value: number; total: number };
type CatalogPalette = "orange" | "violet" | "green" | "blue" | "lime" | "pink" | "teal";
type CatalogPreview = { detail: string; detailContent?: ReactNode; caption?: string; endless?: boolean; progressValue?: number; artwork?: ReactNode; palette?: CatalogPalette };

type GameState =
  | { state: "new" | "inProgress" | "completed"; onPlay: () => void; progress?: GameProgress }
  | { state: "locked" | "comingSoon"; onPlay?: never; progress?: never };

export type GameCardProps = {
  title: string;
  description?: string;
  subject: "math" | "slovak";
  artwork?: ReactNode;
  tone?: "counting" | "flowers" | "consonants";
  catalogPreview?: CatalogPreview;
} & GameState;

const actions = {
  new: "Začať hrať",
  inProgress: "Pokračovať",
  completed: "Zahrať znova",
  locked: "Zamknuté",
  comingSoon: "Pripravuje sa",
} as const;

export function GameCard({ title, description, subject, artwork, tone, state, onPlay, progress, catalogPreview }: GameCardProps) {
  const titleId = useId();
  const descriptionId = useId();
  const playable = typeof onPlay === "function";
  const label = actions[state];
  const subjectName = subject === "math" ? "Matematika" : "Slovenčina";

  return <Card className={s.root} data-subject={subject} data-art-tone={tone} data-state={state} data-catalog-preview={!!catalogPreview || undefined} data-catalog-palette={catalogPreview?.palette} aria-labelledby={titleId}>
    <div className={s.hero}>
      <Badge className={s.subject} tone={subject === "math" ? "violet" : "green"}>{subjectName}</Badge>
      <div className={s.art} aria-hidden="true">
        {artwork ?? <span className={s.fallback}><Icon name={subject === "math" ? "calculator" : "book"} size="xl" /></span>}
      </div>
      {catalogPreview?.artwork && <div className={s.catalogArtwork} aria-hidden="true">{catalogPreview.artwork}</div>}
    </div>
    <div className={s.details}>
      <div className={s.content}>
        <div className={s.text}>
          <div className={s.titleRow}>
            <h3 id={titleId} className={s.title} title={title}>{title}</h3>
            {catalogPreview?.endless && <span className={s.endless} role="img" aria-label="Nekonečný mód"><Icon name="infinity" size="m" /></span>}
          </div>
          {description && <span id={descriptionId} className={s.description} title={description}>{description}</span>}
        </div>
        <div className={s.progressSlot}>
          {progress && <ProgressBar label={`Pokrok: ${title}`} value={progress.value} max={progress.total} />}
        </div>
        {catalogPreview && <div className={s.catalogDetail} data-custom-detail={!!catalogPreview.detailContent || undefined}>
          {catalogPreview.detailContent}
          {progress ? <ProgressBar className={s.catalogProgress} label={`Pokrok: ${title}`}
            value={catalogPreview.progressValue ?? progress.value} max={progress.total} valueText={catalogPreview.detail} />
            : <span>{catalogPreview.detail}</span>}
        </div>}
      </div>
      <div className={s.footer}>
        <Typography as="span" className={s.caption}>{state === "completed" ? "Dokončené" : label}</Typography>
        {catalogPreview?.caption && <span className={s.catalogCaption}>{catalogPreview.caption}</span>}
        <span className={playable ? s.action : s.lock} aria-hidden="true">
          <Icon name={!playable ? "lock" : state === "completed" ? (catalogPreview ? "check" : "refresh") : "play"} size="m" />
          {playable && state !== "completed" && catalogPreview && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.25" strokeLinejoin="round" className={s.catalogPlay}><path d="M9 6.5 17 12 9 17.5Z" /></svg>}
        </span>
      </div>
    </div>
    {playable && <Button className={s.hitArea} variant="quiet" aria-label={`${label}: ${title}`}
      aria-describedby={description ? descriptionId : undefined} onClick={onPlay} />}
  </Card>;
}
