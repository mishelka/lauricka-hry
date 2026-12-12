import { ContinueGameCard } from "../../components/glass/molecules/ContinueGameCard";
import { Button, Typography } from "../../components/glass/atoms";
import { GameArtwork } from "../GameArtwork";
import type { PreviewProgress } from "../../features/prototype/previewProgress";
import style from "./HomePage.module.scss";

const cards = [
  { title: "Násobenie a delenie", description: "Precvičuj malú násobilku", id: "multiply", tone: "math", route: "/adaptivne-opakovanie", art: "multiply", total: 100 },
  { title: "Vybrané slová", description: "Precvičuj slová, v ktorých píšeme y", id: "words", tone: "words", route: "/vybrane-b", art: "words", total: 63 },
  { title: "Kvietky", description: "Vypestuj si kvietky s násobilkou", id: "flowers", tone: "flowers", route: "/kvietkova-pyramida", art: "flowers", total: 30 },
] as const;

export function HomePage({ results, onPlay, onGames }: { results: PreviewProgress; onPlay: (route: string) => void; onGames: () => void }) {
  return <section className={style.root} aria-labelledby="home-heading">
    <h1 className={style.hidden} id="home-heading">Čo si dnes zahráme?</h1>
    {cards.map(({ title, description, id, tone, route, art, total }) =>
      <ContinueGameCard key={id} title={title} description={description} tone={tone}
        progress={Math.round(100 * results[id] / total)} artwork={<GameArtwork type={art} />} onContinue={() => onPlay(route)} />)}
    <div className={style.finish}><Typography>Chceš skúsiť niečo iné?</Typography><Button variant="quiet" onClick={onGames}>Všetky hry</Button></div>
  </section>;
}
