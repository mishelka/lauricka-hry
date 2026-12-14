import { Fragment, useState } from "react";
import { Button, Card, Typography } from "../../components/glass/atoms";
import { GameCard } from "../../components/glass/molecules/GameCard";
import { GameArtwork } from "../GameArtwork";
import { games, type Category, type Game } from "../../features/prototype/catalog";
import { wordSections } from "../../features/prototype/wordsResume";
import type { PreviewProgress } from "../../features/prototype/previewProgress";
import style from "./GamesPage.module.scss";

const figmaTiles: Partial<Record<Game["id"], string>> = {
  yi: "0% 50%", obojake: "50% 50%", slova: "0% 50%",
  cudzie: "100% 100%", doplnovacky: "0% 100%",
};

const palettes = {
  plus: "orange", multiply: "violet", flowers: "green", yi: "blue", obojake: "lime",
  slova: "violet", cudzie: "orange", doplnovacky: "teal", words: "pink",
} as const;

const preschoolGames = [
  { title: "Plus a mínus do 10", description: "Najprv pripočítaj, potom odpočítaj", subject: "math", route: "/predskolske-ratanie", art: "addition", palette: "orange" },
  { title: "Písmenká", description: "Počúvaj a vyber správne písmenko", subject: "slovak", route: "/predskolske-pismenka", art: "letters", palette: "green" },
] as const;

const multipleChoiceDescription = "Vyber správny výsledok zo štyroch možností.";

const listedGames = [
  ...games.filter(game => game.id !== "words" && game.id !== "block"),
  ...games.filter(game => game.id === "words"),
];

function ConsonantArtwork() {
  return <div className={style.consonants}>
    <span><b>Mäkké</b>ď ť ň ľ<br />č š ž c<br />dz dž j</span>
    <span><b>Tvrdé</b>d t n l<br />h ch k g</span>
  </div>;
}

export function GamesPage({ category, results, onPlay }: { category: Category; results: PreviewProgress; onPlay: (route: string) => void }) {
  const [words, setWords] = useState(false);
  const preschool = preschoolGames.filter(game => category === "all" || game.subject === category);
  return <section className={style.root} aria-labelledby="games-heading">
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
      {preschool.map(game => <GameCard key={game.route} state="new" subject={game.subject}
        title={game.title} description={game.description}
        catalogPreview={{ detail: game.description, palette: game.palette }}
        artwork={<GameArtwork type={game.art} />} onPlay={() => onPlay(game.route)} />)}
      {listedGames.filter(game => category === "all" || game.subject === category).map(game => {
        const value = results[game.id];
        const sample = import.meta.env.DEV && !value;
        const displayValue = sample ? ({ multiply: 35, flowers: 6, yi: .72, obojake: .48, words: 18 } as Partial<Record<Game["id"], number>>)[game.id] ?? value : value;
        const percent = game.total ? Math.round(displayValue / game.total * 100) : 0;
        const activeLetter = sample ? "P" : results.wordsResume.letter;
        const currentWordGroup = wordSections.findIndex(group => group.letter === activeLetter);
        const showLetters = game.id === "words";
        const title = game.id === "obojake" ? "Roztrieď spoluhlásky" : game.title;
        const detail = game.id === "plus" ? `${value} z ${game.total} úrovní`
          : game.id === "flowers" ? `${displayValue} z ${game.total} kvietkov`
          : game.id === "multiply" ? `${displayValue} % z malej násobilky`
          : game.id === "yi" || game.id === "obojake" ? "5 cvičení"
          : game.id === "cudzie" ? game.description
          : game.id === "doplnovacky" ? `${value} z ${game.total} úloh`
          : showLetters ? wordSections.map(({ letter }, index) => `${letter}: ${index < currentWordGroup || percent === 100 ? "zvládnuté" : index === currentWordGroup ? "aktuálne" : "zamknuté"}`).join(", ")
          : `${value} z ${game.total} úrovní`;
        const state = game.total && value >= game.total ? "completed" : value ? "inProgress" : "new";
        const card = <GameCard key={game.id} state={state} subject={game.subject} title={title} description={game.description}
          tone={game.id === "plus" ? "counting" : game.id === "flowers" ? "flowers" : game.id === "yi" ? "consonants" : undefined}
          catalogPreview={{ detail, progressValue: displayValue, endless: game.id === "multiply",
            palette: palettes[game.id],
            detailContent: showLetters ? <span className={style.letters} aria-hidden="true">
              {wordSections.map(({ letter }, index) => <span key={letter}
                data-status={index < currentWordGroup || percent === 100 ? "done" : index === currentWordGroup ? "current" : "locked"}>{letter}</span>)}
            </span> : undefined,
            caption: game.id === "multiply" ? "Adaptívny nekonečný mód" : percent > 0 && percent < 100 ? `${percent}% hotovo` : undefined,
            artwork: game.id === "yi" ? <ConsonantArtwork /> : undefined }}
          artwork={<GameArtwork type={game.art} tile={figmaTiles[game.id]} lower={game.id === "doplnovacky"} />} progress={game.total ? { value, total: game.total } : undefined}
          onPlay={() => {
            if (game.id !== "words") { onPlay(game.route); return; }
            setWords(true);
            window.requestAnimationFrame(() => document.getElementById("vybrane-skupiny")?.scrollIntoView({ block: "center" }));
          }} />;
        if (game.id !== "multiply") return card;

        return <Fragment key={game.id}>
          <GameCard state="comingSoon" subject="math" title="Násobenie a delenie"
            description={multipleChoiceDescription}
            catalogPreview={{ detail: multipleChoiceDescription, palette: "violet" }}
            artwork={<GameArtwork type="multiply" />} />
          {card}
        </Fragment>;
      })}
    </div>
  </section>;
}
