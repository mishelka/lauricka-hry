import { Button, Card, Icon } from "../../components/glass/atoms";
import { WordGroupCard, type WordGroupTone } from "../../components/glass/molecules/WordGroupCard/WordGroupCard";
import type { PreviewProgress } from "../../features/prototype/previewProgress";
import s from "./GrammarProgress.module.scss";

const tones: readonly WordGroupTone[] = ["blue", "violet", "pink", "orange", "teal", "indigo", "lime"];

export function GrammarProgress({ results, onPlay }: { results: PreviewProgress; onPlay: (route: string) => void }) {
  const groups = results.wordProgress;
  const complete = groups.filter(group => group.completed === group.total).length;
  const current = groups.findIndex(group => group.completed < group.total);
  const games = [
    { title: "Mäkké či tvrdé?", result: import.meta.env.DEV ? "72 %" : `${100 * results.yi} %`, tone: "blue" },
    { title: "Roztrieď spoluhlásky", result: import.meta.env.DEV ? "48 %" : `${100 * results.obojake} %`, tone: "lime" },
    { title: "Doplň i/y", result: import.meta.env.DEV ? "0 z 8" : `${results.slova} z 8`, tone: "violet" },
    { title: "Cudzie slová", result: import.meta.env.DEV ? "0" : `${100 * results.cudzie} %`, tone: "orange" },
    { title: "i/y po spoluhláskach", result: import.meta.env.DEV ? "0 z 22" : `${results.doplnovacky} z 22`, tone: "teal" },
  ];
  return <div className={s.root}>
    <section className={s.words} aria-labelledby="progress-words">
      <header className={s.heading}><h3 id="progress-words">Vybrané slová</h3><p className={s.groupCount}><strong>{complete}/{groups.length}</strong> skupín</p></header>
      <div className={s.groups}>
        {groups.map((group, index) => <WordGroupCard key={group.id} letter={group.letter} tone={tones[index]}
          levels={group.levels} state={group.completed === group.total ? "complete" : index === current ? "current" : "locked"}
          artwork={<span className={s.mascot} style={{ backgroundPosition: `${(index % 4) * 100 / 3}% ${index < 4 ? 0 : 100}%` }} aria-hidden="true" />}
          onResume={() => onPlay(group.route)} />)}
      </div>
      <Button className={s.review} variant="quiet" onClick={() => onPlay("/vybrane-opakovanie")}>
        <Icon name="refresh" size="m" /><span><b>Opakovanie</b><small>Nekonečný mód · 10 slov v každom kole</small></span><span className={s.reviewPlay}><Icon name="play" size="s" /></span>
      </Button>
    </section>
    <section className={s.words} aria-labelledby="progress-grammar-games">
      <header className={s.heading}><h3 id="progress-grammar-games">Ďalšie hry zo slovenčiny</h3></header>
      <ul className={s.games}>
        {games.map(game => <li key={game.title}><Card hoverable={false} className={s.game} data-grammar-tone={game.tone}><h4>{game.title}</h4><strong>{game.result}</strong></Card></li>)}
      </ul>
    </section>
  </div>;
}
