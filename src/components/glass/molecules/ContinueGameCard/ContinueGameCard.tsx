import { useId, type ReactNode } from "react";
import { Button, Card, Icon, ProgressBar, Typography } from "../../atoms";
import s from "./ContinueGameCard.module.scss";

export type ContinueGameCardProps = {
  title: string;
  description: string;
  progress: number;
  artwork: ReactNode;
  onContinue: () => void;
  layout?: "auto" | "mobile";
  tone?: "math" | "words" | "flowers";
};

export function ContinueGameCard({ title, description, progress, artwork, onContinue, layout = "auto", tone = "math" }: ContinueGameCardProps) {
  const titleId = useId();
  return <Card className={s.root} data-layout={layout} data-tone={tone} aria-labelledby={titleId}>
    <div className={s.grid}>
      <div className={s.art} aria-hidden="true">{artwork}</div>
      <div className={s.content}>
        <Typography variant="eyebrow" className={s.eyebrow}>Pokračuj v hre</Typography>
        <h3 id={titleId} className={s.title}>{title}</h3>
        <Typography className={s.description}>{description}</Typography>
        <ProgressBar className={s.progress} label={`Pokrok: ${title}`} value={progress}
          percentSuffix="zvládnutých" percentSuffixClassName={s.progressSuffix} />
      </div>
      <div className={s.action}>
        <Button className={s.button} aria-label={`Hrať ďalej: ${title}`} onClick={onContinue}>
          <span className={s.play}><Icon name="play" /></span><span>Hrať ďalej</span>
        </Button>
      </div>
    </div>
  </Card>;
}
