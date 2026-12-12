import { Badge, Card, MasteryProgress, ProgressBar, Typography } from "../../components/glass/atoms";
import { GameArtwork } from "../GameArtwork";
import type { PreviewProgress } from "../../features/prototype/previewProgress";
import style from "./ProgressPage.module.scss";

export function ProgressPage({ results }: { results: PreviewProgress }) {
  return <section className={style.root} aria-labelledby="progress-heading">
    <header className={style.intro} id="progress-heading">
      <Badge tone="violet">Tvoje úspechy</Badge>
      <Typography as="h1" variant="title">Moje pokroky</Typography>
      <Typography>Pozri sa, čo už vieš a čo si ešte môžeš precvičiť.</Typography>
    </header>
    <div className={style.grid}>
      <Card><GameArtwork type="flowers" /><Typography as="h2" variant="heading">Vypestované kvietky</Typography><ProgressBar label="Vypestované kvietky" value={results.flowers} max={30} /></Card>
      <Card><GameArtwork type="words" /><Typography as="h2" variant="heading">Vybrané slová</Typography><ProgressBar label="Dokončené úrovne Vybraných slov" value={results.words} max={63} /></Card>
      <Card><GameArtwork type="addition" /><Typography as="h2" variant="heading">Plus a mínus</Typography><ProgressBar label="Dokončené úrovne Plus a mínus" value={results.plus} max={10} /></Card>
    </div>
    <Card><Typography as="h2" variant="heading">Malá násobilka</Typography><MasteryProgress label="Násobenie a delenie" {...results.mastery} /></Card>
  </section>;
}
