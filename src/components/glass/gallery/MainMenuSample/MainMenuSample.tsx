import { useRef, useState } from "react";
import { Button, FloatingButton, Icon, Selector } from "../../atoms";
import { BottomMenu } from "../../molecules/BottomMenu";
import { GameCard } from "../../molecules/GameCard";
import { GameMainMenu, type GamePage } from "../../molecules/GameMainMenu";
import { MobileFilterDock } from "../../molecules/MobileFilterDock/MobileFilterDock";
import { ContinueGameArtwork, ContinueGamePreview } from "../ContinueGameSample/ContinueGameSample";
import { previewHrefs, previewPageNames } from "./previewNavigation";
import s from "./MainMenuSample.module.scss";

export const headerModes = ["Domov na mobile", "Hry na mobile", "Tablet"] as const;
type Mode = typeof headerModes[number];

const filters = [
  { value: "all", label: "Všetko" }, { value: "math", label: "Matematika" }, { value: "slovak", label: "Slovenčina" },
] as const;
type Filter = typeof filters[number]["value"];
const games = [
  { title: "Plus a mínus", subject: "math", description: "Sčítanie a odčítanie", art: "addition" },
  { title: "Krát a deleno", subject: "math", description: "Precvičuj malú násobilku", art: "multiply" },
  { title: "Kvietky", subject: "math", description: "Vypestuj si vlastnú záhradku" },
  { title: "Doplň i/y", subject: "slovak", description: "Precvičuj písanie i a y" },
  { title: "Vybrané slová", subject: "slovak", description: "Nájdi správne slovo", art: "words" },
  { title: "Mäkké či tvrdé?", subject: "slovak", description: "Roztrieď spoluhlásky" },
  { title: "Block Out", subject: "math", description: "Nájdi cestu von" },
  { title: "Cudzie slová", subject: "slovak", description: "Objav nové slová" },
] as const;

function HeaderScene({ mode, announce }: { mode: Mode; announce: (message: string) => void }) {
  const gamesMode = mode === "Hry na mobile";
  const mobile = mode !== "Tablet";
  const scene = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<GamePage>(gamesMode ? "games" : "home");
  const [muted, setMuted] = useState(false);
  const [parentMode, setParentMode] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  function navigate(page: GamePage) {
    setCurrent(page);
    announce(previewPageNames[page]);
  }

  return <div className={s.scrollSample} role="region" aria-label="Skrolovateľná ukážka hlavného menu" tabIndex={0}>
    <div className={s.scene} ref={scene}>
      <GameMainMenu current={current} hrefs={previewHrefs} onNavigate={navigate} onHome={() => navigate("home")}
        title={gamesMode ? "Objavuj a trénuj" : "Čo si dnes zahráme?"} forceMobile={mobile}
        playerName="Laura" playerProgressLabel="12. úroveň" onProfile={() => navigate("profile")}
        onParentMode={() => { setParentMode(value => !value); announce("Rodičovský mód"); }}
        parentMode={parentMode} muted={muted} onMutedChange={setMuted} />
      {gamesMode && <MobileFilterDock scene={scene}>
        <Selector label="Predmet hry" tone="accent" options={filters} value={filter} onChange={setFilter} />
      </MobileFilterDock>}
      {gamesMode ? <div className={s.gameGrid}>
        {games.filter(game => filter === "all" || game.subject === filter).map(game =>
          <GameCard key={game.title} title={game.title} subject={game.subject} description={game.description}
            artwork={"art" in game ? <ContinueGameArtwork game={game.art} /> : undefined}
            state="new" onPlay={() => announce(game.title)} />)}
      </div> : <div className={s.homeCards}>
        <ContinueGamePreview game="multiply" onContinue={announce} layout={mobile ? "mobile" : "auto"} />
        <ContinueGamePreview game="words" onContinue={announce} layout={mobile ? "mobile" : "auto"} />
        <ContinueGamePreview game="addition" onContinue={announce} layout={mobile ? "mobile" : "auto"} />
      </div>}
      {mobile && <div className={s.contextBottom}><BottomMenu current={current} hrefs={previewHrefs} onNavigate={navigate} compact /></div>}
    </div>
  </div>;
}

export function MainMenuSample({ mode }: { mode: Mode }) {
  const [selected, setSelected] = useState("");
  const [fullOpen, setFullOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const status = selected ? `Otvorené v ukážke: ${selected}` : "Posuň obsah ukážky nadol.";
  return <div className={s.root}>
    <Button variant="quiet" onClick={() => {
      dialog.current?.showModal();
      setFullOpen(true);
    }}>Pozrieť menu v celej šírke</Button>
    <HeaderScene mode={mode} announce={setSelected} />
    <p className={s.note} role="status">{status}</p>
    <dialog ref={dialog} className={s.dialog} aria-label="Náhľad hlavného menu v celej šírke"
      onClose={() => setFullOpen(false)}>
      <div className={s.dialogBar}>
        <p className={s.note} role="status">{status}</p>
        <FloatingButton icon={<Icon name="close" />} label="Zavrieť náhľad" onClick={() => dialog.current?.close()} />
      </div>
      {fullOpen && <HeaderScene mode={mode} announce={setSelected} />}
    </dialog>
  </div>;
}
