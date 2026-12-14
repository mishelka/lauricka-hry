import { useId, type ReactNode } from "react";
import { Button, Card, Icon, ProgressBar, Typography } from "../../atoms";
import s from "./ContinueGameCard.module.scss";

export type ContinueGameCardProps = {
  title: string;
  description: string;
  progress: number;
  progressMax?: number;
  progressText?: string;
  artwork: ReactNode;
  onContinue: () => void;
  layout?: "auto" | "mobile" | "home";
  tone?: "math" | "words" | "flowers";
};

export function ContinueGameCard({ title, description, progress, progressMax, progressText, artwork, onContinue, layout = "auto", tone = "math" }: ContinueGameCardProps) {
  const titleId = useId();
  return <Card className={s.root} data-layout={layout} data-tone={tone} aria-labelledby={titleId}>
    <div className={s.grid}>
      <div className={s.art} aria-hidden="true">{artwork}</div>
      <div className={s.content}>
        <Typography variant="eyebrow" className={s.eyebrow}>Pokračuj v hre</Typography>
        <h3 id={titleId} className={s.title}>{title}</h3>
        <Typography className={s.description}>{description}</Typography>
        <ProgressBar className={s.progress} label={`Pokrok: ${title}`} value={progress} max={progressMax} valueText={progressText}
          percentSuffix="zvládnutých" />
      </div>
      <div className={s.action}>
        <Button className={s.button} aria-label={`Hrať ďalej: ${title}`} onClick={onContinue}>
          <span className={s.play}>{layout === "home"
            ? <svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinejoin="round"><path d="M9 6.5 17 12 9 17.5Z" /></svg>
            : <Icon name="play" />}</span><span>Hrať ďalej</span>
        </Button>
      </div>
    </div>
  </Card>;
}
