import { useState } from "react";
import { Button, Card, Typography } from "../../components/glass/atoms";
import { GameCard } from "../../components/glass/molecules/GameCard";
import { GameArtwork } from "../GameArtwork";
import { games, type Category } from "../../features/prototype/catalog";
import type { PreviewProgress } from "../../features/prototype/previewProgress";
import style from "./GamesPage.module.scss";

export function GamesPage({ category, results, onPlay }: { category: Category; results: PreviewProgress; onPlay: (route: string) => void }) {
  const [words, setWords] = useState(false);
  return <section className={style.root} aria-labelledby="games-heading">
    <h1 className={style.heading} id="games-heading">Objavuj a trénuj</h1>
    {words && category !== "math" && <Card id="vybrane-skupiny">
      <Typography as="h2" variant="heading">Vybrané slová podľa písmena</Typography>
      <div className={style.wordLinks}>
        {["B", "M", "P", "R", "S", "V", "Z"].map(letter =>
          <Button key={letter} variant="quiet" onClick={() => onPlay("/vybrane-" + letter.toLowerCase())}>Po {letter}</Button>)}
        <Button variant="quiet" onClick={() => onPlay("/vybrane-opakovanie")}>Opakovanie</Button>
        <Button variant="quiet" onClick={() => setWords(false)}>Zavrieť výber</Button>
      </div>
    </Card>}
    <div className={style.grid}>
      {games.filter(game => category === "all" || game.subject === category).map(game => {
        const value = results[game.id];
        const state = game.total && value >= game.total ? "completed" : value ? "inProgress" : "new";
        return <GameCard key={game.id} state={state} subject={game.subject} title={game.title} description={game.description}
          tone={game.id === "plus" ? "counting" : game.id === "flowers" ? "flowers" : undefined}
          artwork={<GameArtwork type={game.art} />} progress={game.total ? { value, total: game.total } : undefined}
          onPlay={() => {
            if (game.id !== "words") { onPlay(game.route); return; }
            setWords(true);
            window.requestAnimationFrame(() => document.getElementById("vybrane-skupiny")?.scrollIntoView({ block: "center" }));
          }} />;
      })}
    </div>
  </section>;
}
