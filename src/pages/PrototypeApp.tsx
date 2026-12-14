import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Badge, Button, Card, Icon, Selector, Typography } from "../components/glass/atoms";
import { BottomMenu } from "../components/glass/molecules/BottomMenu";
import { GameMainMenu, type GamePage } from "../components/glass/molecules/GameMainMenu";
import { MobileFilterDock } from "../components/glass/molecules/MobileFilterDock/MobileFilterDock";
import { categories, type Category } from "../features/prototype/catalog";
import { readValue, storeValue, usePreviewProgress } from "../features/prototype/previewProgress";
import { usePrototypeScroll } from "../features/prototype/usePrototypeScroll";
import { GamesPage } from "./Games/GamesPage";
import { HomePage } from "./Home/HomePage";
import { ProfilePage, themes, type Theme } from "./Profile/ProfilePage";
import { ProgressPage, progressAreas, type ProgressArea } from "./Progress/ProgressPage";
import { buildMathTables } from "../features/prototype/mathProgress";
import { MathTableDropdown, MathTableStepper } from "./Progress/MathTablePicker";
import style from "./PrototypeApp.module.scss";

const defaultPlayerName = "Hráč";
const localPrototype = import.meta.env.DEV && ["localhost", "127.0.0.1"].includes(window.location.hostname);
const gardenPreview = localPrototype ? new URLSearchParams(window.location.search).get("ukazka") : null;
const gardenPreviewCount = !localPrototype || gardenPreview === "skutocny"
  ? undefined : gardenPreview === "rastlinky-vsetky" ? Number.POSITIVE_INFINITY : 8;
const GamePlayer = lazy(() => import("../games").then(module => ({ default: module.GamePlayer })));
const pages = {
  home: { href: "#domov", title: "Čo si dnes zahráme?" },
  games: { href: "#hry", title: "Objavuj a trénuj" },
  progress: { href: "#pokroky", title: "Moje pokroky" },
  profile: { href: "#profil", title: "Môj profil" },
} satisfies Record<GamePage, { href: string; title: string }>;
const hrefs = { home: pages.home.href, games: pages.games.href, progress: pages.progress.href, profile: pages.profile.href };
const menuKey = "glass-prototype-menu";
const categoryKey = "glass-prototype-category";
const progressKey = "glass-prototype-progress-area";
const tableKey = "glass-prototype-math-table";
const navigationCompactQuery = `(max-width: ${style.navigationCompactMax})`;
const mathPhoneQuery = "(max-width: 640px)"; // Keep in sync with $progress-two-column-max.
const mathDockQuery = "(width < 1024px)"; // Keep in sync with $screen-tablet.
const progressOptions = progressAreas.map(option => ({ ...option, icon: <Icon name={option.icon} size="s" /> }));

function readRoute(): { page: GamePage; game?: string } {
  const hash = window.location.hash;
  if (hash.startsWith("#hra/")) {
    const [slug, query] = hash.slice(5).split("?", 2);
    if (/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(slug)) {
      return { page: query === "spat=pokroky" ? "progress" : "games", game: "/" + slug };
    }
  }
  const visible = (Object.keys(pages) as GamePage[]).find(page => pages[page].href === hash);
  const last = !hash ? readValue<unknown>(menuKey, null) : null;
  const saved = (Object.keys(pages) as GamePage[]).find(page => page === last);
  return { page: visible ?? saved ?? "home" };
}

export function PrototypeApp() {
  const scene = useRef<HTMLDivElement>(null);
  const [route, setRoute] = useState(readRoute);
  const [navigationCompact, setNavigationCompact] = useState(() => window.matchMedia(navigationCompactQuery).matches);
  const readMathDock = () => window.matchMedia(mathPhoneQuery).matches ? "dropdown" :
    window.matchMedia(mathDockQuery).matches ? "stepper" : null;
  const [mathDock, setMathDock] = useState(readMathDock);
  useEffect(() => {
    const queries = [window.matchMedia(mathPhoneQuery), window.matchMedia(mathDockQuery)];
    const sync = () => setMathDock(readMathDock());
    sync();
    queries.forEach(query => query.addEventListener("change", sync));
    return () => queries.forEach(query => query.removeEventListener("change", sync));
  }, []);
  useEffect(() => {
    const query = window.matchMedia(navigationCompactQuery);
    const sync = () => setNavigationCompact(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  const [category, setCategory] = useState<Category>(() => {
    const saved = readValue<unknown>(categoryKey, null);
    return categories.find(option => option.value === saved)?.value ?? "all";
  });
  const [progressArea, setProgressArea] = useState<ProgressArea>(() => {
    if (gardenPreview === "rastlinky" || gardenPreview === "rastlinky-vsetky") return "plants";
    const saved = readValue<unknown>(progressKey, null);
    return progressAreas.find(option => option.value === saved)?.value ?? "words";
  });
  const [theme, setTheme] = useState<Theme>(() => {
    const value = readValue("glass-prototype-theme", "lavender");
    return themes.find(entry => entry.value === value)?.value ?? "lavender";
  });
  const [playerName, setPlayerName] = useState(() => {
    const saved = readValue<unknown>("glass-prototype-name", "");
    return typeof saved === "string" && saved.trim() ? saved.slice(0, 24) : defaultPlayerName;
  });
  const [muted, setMuted] = useState(() => readValue("glass-prototype-muted", false));
  const [parentMode, setParentMode] = useState(false);
  const results = usePreviewProgress();
  const [table, setTable] = useState(() => {
    const saved = readValue<unknown>(tableKey, null);
    return typeof saved === "number" && Number.isInteger(saved) && saved >= 1 && saved <= 10 ? saved : 3;
  });
  const chooseTable = (next: number) => {
    setTable(next);
    storeValue(tableKey, next);
  };
  const practice = results.mathPractice;
  const mathTables = useMemo(() => buildMathTables(practice, import.meta.env.DEV && Object.keys(practice).length === 0), [practice]);
  usePrototypeScroll(route.page, route.game);

  useEffect(() => {
    if (!route.game) storeValue(menuKey, route.page);
  }, [route.page, route.game]);

  const updateCategory = (next: Category) => {
    setCategory(next);
    storeValue(categoryKey, next);
  };

  useEffect(() => {
    const sync = () => setRoute(readRoute());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const onNavigate = (page: GamePage) => { window.location.hash = hrefs[page]; };
  const play = (game: string) => {
    if (parentMode) { onNavigate("profile"); return; }
    window.location.hash = "hra" + game + (route.page === "progress" ? "?spat=pokroky" : "");
  };
  const updateMuted = (next: boolean) => { setMuted(next); storeValue("glass-prototype-muted", next); };
  const navigation = { current: route.page, hrefs, onNavigate };

  return <div ref={scene} className={style.root} data-theme={theme}>
    {route.game ? <main className={style.player}>
      <Suspense fallback={<Card role="status">Načítavam hru…</Card>}>
        <GamePlayer key={route.game} route={route.game} onExit={() => onNavigate(route.page)}
          exitLabel={route.page === "progress" ? "Späť na pokroky" : undefined}
          soundEnabled={!muted} onSoundToggle={() => updateMuted(!muted)} />
      </Suspense>
    </main> : <>
      <div className={style.frame} data-page={route.page}>
        <GameMainMenu className={style.header} forceMobile={navigationCompact} {...navigation} title={pages[route.page].title}
          muted={muted} onMutedChange={updateMuted} playerName={playerName}
          playerProgressLabel={import.meta.env.DEV && playerName.trim() === "Laura" ? "12. úroveň" : undefined}
          onHome={() => onNavigate("home")} onProfile={() => onNavigate("profile")}
          onParentMode={() => onNavigate("profile")} parentMode={parentMode} />
        {route.page === "games" && <h1 className={style.catalogHeading} id="games-heading"><span>{pages.games.title}</span></h1>}
        {route.page === "games" && <MobileFilterDock scene={scene} mobileOnly appearance="catalog">
          <Selector tone="accent" followTrack={navigationCompact ? true : "compact"} options={categories} label="Predmet" value={category} onChange={updateCategory} />
        </MobileFilterDock>}
        {route.page === "progress" && <>
          <h1 className={style.srOnly}>{pages.progress.title}</h1>
          <MobileFilterDock scene={scene} mobileOnly appearance="progress" accessory={progressArea === "math" && mathDock ? (
            mathDock === "dropdown" ? <MathTableDropdown tables={mathTables} table={table} onTableChange={chooseTable} /> :
              <MathTableStepper tables={mathTables} table={table} onTableChange={chooseTable} />
          ) : undefined}>
            <Selector followTrack={navigationCompact ? true : "compact"} options={progressOptions} label="Oblasť pokroku" value={progressArea}
              onChange={next => { setProgressArea(next); storeValue(progressKey, next); window.scrollTo(0, 0); }} />
          </MobileFilterDock>
        </>}
        <main className={style.content} id="obsah">
          {parentMode && <div className={style.parentNotice}><Badge tone="violet">Rodičovský mód</Badge>
            <Typography>V ukážke je hranie pozastavené.</Typography>
            <Button variant="quiet" onClick={() => setParentMode(false)}>Vrátiť sa k hraniu</Button>
          </div>}
          {route.page === "home" && <HomePage results={results} playerName={playerName === defaultPlayerName ? undefined : playerName.trim()} title={pages.home.title} onPlay={play} onGames={() => onNavigate("games")} />}
          {route.page === "games" && <GamesPage category={category} results={results} onPlay={play} />}
          {route.page === "progress" && <ProgressPage results={results} area={progressArea} gardenPreviewCount={gardenPreviewCount} onPlay={play} tables={mathTables} table={table} onTableChange={chooseTable} />}
          {route.page === "profile" && <ProfilePage playerName={playerName} theme={theme} muted={muted} parentMode={parentMode}
            onNameChange={next => { setPlayerName(next); storeValue("glass-prototype-name", next); }}
            onThemeChange={next => { setTheme(next); storeValue("glass-prototype-theme", next); }} onMutedChange={updateMuted}
            onParentMode={() => setParentMode(value => !value)} />}
        </main>
        <footer className={style.footer}>Súkromný prototyp · bez prepojenia na živý účet</footer>
      </div>
      <div className={style.bottom}><BottomMenu {...navigation} compact /></div>
    </>}
  </div>;
}
