import { ContinueGameCard } from "../../components/glass/molecules/ContinueGameCard";
import { Button, Typography } from "../../components/glass/atoms";
import type { PreviewProgress } from "../../features/prototype/previewProgress";
import { HomeWeek } from "./HomeWeek";
import style from "./HomePage.module.scss";

const artworkPosition = { multiply: "50% 0%", words: "100% 50%", flowers: "100% 0%" } as const;

// Match the Figma Make sample on the local dev screen; never seed saved progress.
const figmaProgress = {
  multiply: { value: 35 },
  words: { letter: "P", level: 3, completed: 2, total: 9 },
  flowers: { value: 6, max: 30, text: "6 / 30 kvietkov" },
} as const;

const cards = [
  { title: "Násobenie a delenie", description: "Precvičuj malú násobilku", id: "multiply", tone: "math", route: "/adaptivne-opakovanie", art: "multiply", total: 100 },
  { title: "Vybrané slová", description: "Precvičuj slová, v ktorých píšeme y", id: "words", tone: "words", route: "/vybrane-b", art: "words", total: 63 },
  { title: "Kvietky", description: "Vypestuj si kvietky s násobilkou", id: "flowers", tone: "flowers", route: "/kvietkova-pyramida", art: "flowers", total: 30 },
] as const;

type Props = {
  results: PreviewProgress;
  title: string;
  playerName?: string;
  onPlay: (route: string) => void;
  onGames: () => void;
};

export function HomePage({ results, title, playerName, onPlay, onGames }: Props) {
  return <section className={style.root} aria-labelledby="home-heading">
    <header className={style.intro}>
      <Typography variant="eyebrow" className={style.greeting}>
        {playerName ? ("Pekný deň, " + playerName + "!") : "Pekný deň!"}
      </Typography>
      <h1 id="home-heading" className={style.title}>{title}</h1>
    </header>
    <div className={style.cards}>
      {cards.map(({ title, description, id, tone, route, art, total }) => {
        if (id === "words") {
          const actual = results.wordsResume;
          const display = import.meta.env.DEV && !actual.started ? figmaProgress.words : actual;
          return <ContinueGameCard key={id} title={`Vybrané slová po ${display.letter}`}
            description={`Level ${display.level}`} tone={tone} layout="home"
            progress={display.completed} progressMax={display.total}
            progressText={`${display.completed} / ${display.total} levelov`}
            artwork={<span className={style.artwork} style={{ backgroundPosition: artworkPosition[art] }} />}
            onContinue={() => onPlay(actual.route)} />;
        }
        const sample = import.meta.env.DEV ? figmaProgress[id] : undefined;
        return <ContinueGameCard key={id} title={title} description={description} tone={tone} layout="home"
          progress={sample?.value ?? Math.round(100 * results[id] / total)}
          progressMax={sample && "max" in sample ? sample.max : undefined}
          progressText={sample && "text" in sample ? sample.text : undefined}
          artwork={<span className={style.artwork} style={{ backgroundPosition: artworkPosition[art] }} />}
          onContinue={() => onPlay(route)} />;
      })}
    </div>
    <div className={style.finish}><Typography>Chceš skúsiť niečo iné?</Typography><Button variant="quiet" onClick={onGames}>Všetky hry</Button></div>
    <HomeWeek />
  </section>;
}
