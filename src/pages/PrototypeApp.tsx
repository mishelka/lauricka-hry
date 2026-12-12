import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Badge, Button, Card, Selector, Typography } from "../components/glass/atoms";
import { BottomMenu } from "../components/glass/molecules/BottomMenu";
import { GameMainMenu, type GamePage } from "../components/glass/molecules/GameMainMenu";
import { MobileFilterDock } from "../components/glass/molecules/MobileFilterDock/MobileFilterDock";
import { categories, type Category } from "../features/prototype/catalog";
import { readValue, storeValue, usePreviewProgress } from "../features/prototype/previewProgress";
import { GamesPage } from "./Games/GamesPage";
import { HomePage } from "./Home/HomePage";
import { ProfilePage, themes, type Theme } from "./Profile/ProfilePage";
import { ProgressPage } from "./Progress/ProgressPage";
import style from "./PrototypeApp.module.scss";

const GamePlayer = lazy(() => import("../games").then(module => ({ default: module.GamePlayer })));
const pages = {
  home: { href: "#domov", title: "Čo si dnes zahráme?" },
  games: { href: "#hry", title: "Objavuj a trénuj" },
  progress: { href: "#pokroky", title: "Moje pokroky" },
  profile: { href: "#profil", title: "Môj profil" },
} satisfies Record<GamePage, { href: string; title: string }>;
const hrefs = { home: pages.home.href, games: pages.games.href, progress: pages.progress.href, profile: pages.profile.href };

function readRoute(): { page: GamePage; game?: string } {
  const hash = window.location.hash;
  if (hash.startsWith("#hra/")) {
    const slug = hash.slice(5);
    if (/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(slug)) return { page: "games", game: "/" + slug };
  }
  const visible = (Object.keys(pages) as GamePage[]).find(page => pages[page].href === hash);
  return { page: visible ?? "home" };
}

export function PrototypeApp() {
  const scene = useRef<HTMLDivElement>(null);
  const [route, setRoute] = useState(readRoute);
  const [category, setCategory] = useState<Category>("all");
  const [theme, setTheme] = useState<Theme>(() => {
    const value = readValue("glass-prototype-theme", "lavender");
    return themes.find(entry => entry.value === value)?.value ?? "lavender";
  });
  const [playerName, setPlayerName] = useState(() => {
    const saved = readValue<unknown>("glass-prototype-name", "");
    return typeof saved === "string" && saved.trim() ? saved.slice(0, 24) : "Hráč";
  });
  const [muted, setMuted] = useState(() => readValue("glass-prototype-muted", false));
  const [parentMode, setParentMode] = useState(false);
  const results = usePreviewProgress();

  useEffect(() => {
    const sync = () => { setRoute(readRoute()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const onNavigate = (page: GamePage) => { window.location.hash = hrefs[page]; };
  const play = (game: string) => {
    if (parentMode) { onNavigate("profile"); return; }
    window.location.hash = "hra" + game;
  };
  const updateMuted = (next: boolean) => { setMuted(next); storeValue("glass-prototype-muted", next); };
  const navigation = { current: route.page, hrefs, onNavigate };

  return <div ref={scene} className={style.root} data-theme={theme}>
    {route.game ? <main className={style.player}>
      <Suspense fallback={<Card role="status">Načítavam hru…</Card>}>
        <GamePlayer key={route.game} route={route.game} onExit={() => onNavigate("games")}
          soundEnabled={!muted} onSoundToggle={() => updateMuted(!muted)} />
      </Suspense>
    </main> : <>
      <GameMainMenu key={route.page} {...navigation} title={pages[route.page].title}
        muted={muted} onMutedChange={updateMuted} playerName={playerName} playerProgressLabel="Testovací profil"
        onHome={() => onNavigate("home")} onProfile={() => onNavigate("profile")}
        onParentMode={() => onNavigate("profile")} parentMode={parentMode} />
      {route.page === "games" && <MobileFilterDock scene={scene} mobileOnly>
        <Selector tone="accent" options={categories} label="Predmet" value={category} onChange={setCategory} />
      </MobileFilterDock>}
      <main className={style.content} id="obsah">
        {parentMode && <div className={style.parentNotice}><Badge tone="violet">Rodičovský mód</Badge>
          <Typography>V ukážke je hranie pozastavené.</Typography>
          <Button variant="quiet" onClick={() => setParentMode(false)}>Vrátiť sa k hraniu</Button>
        </div>}
        {route.page === "home" && <HomePage results={results} onPlay={play} onGames={() => onNavigate("games")} />}
        {route.page === "games" && <GamesPage category={category} results={results} onPlay={play} />}
        {route.page === "progress" && <ProgressPage results={results} />}
        {route.page === "profile" && <ProfilePage playerName={playerName} theme={theme} muted={muted} parentMode={parentMode}
          onNameChange={next => { setPlayerName(next); storeValue("glass-prototype-name", next); }}
          onThemeChange={next => { setTheme(next); storeValue("glass-prototype-theme", next); }} onMutedChange={updateMuted}
          onParentMode={() => setParentMode(value => !value)} />}
      </main>
      <footer className={style.footer}>Súkromný prototyp · bez prepojenia na živý účet</footer>
      <div className={style.bottom}><BottomMenu {...navigation} compact /></div>
    </>}
  </div>;
}
