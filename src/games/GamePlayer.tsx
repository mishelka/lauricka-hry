import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type Context, type ReactNode } from "react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { FloatingButton, FloatingBox, Icon, Typography } from "../components/glass/atoms";
import { GameLayoutContext as legacyLayoutContext } from "../../react/src/atomic/GameLayout.jsx";
import { getSoundPreferences, setSoundPreferences, subscribeSoundPreferences } from "../../react/src/utils/learningSounds.js";
import { gameRoutes, getPlayableRoute } from "./gameRoutes";
import { PreschoolLetters } from "./PreschoolLetters";
import s from "./GamePlayer.module.scss";

type Slot = HTMLDivElement | null;
type LegacyLayout = { titleSlot: Slot; backSlot: Slot; actionSlot: Slot; statusSlot: Slot; setRightAction: (action: ReactNode) => void };
const LayoutContext = legacyLayoutContext as unknown as Context<LegacyLayout>;

type Props = {
  route: string;
  onExit: () => void;
  exitLabel?: string;
  soundEnabled?: boolean;
  onSoundToggle?: () => void;
};

export function GamePlayer({ route, ...props }: Props) {
  const path = route.startsWith("/") ? route : `/${route}`;
  return <MemoryRouter key={path} initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <GameScene {...props} />
  </MemoryRouter>;
}

function GameScene({ onExit, exitLabel = "Späť na hry", soundEnabled, onSoundToggle }: Omit<Props, "route">) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const playable = getPlayableRoute(pathname);
  const game = gameRoutes.find(entry => entry.route === playable);
  const [titleSlot, setTitleSlot] = useState<Slot>(null);
  const [backSlot, setBackSlot] = useState<Slot>(null);
  const [actionSlot, setActionSlot] = useState<Slot>(null);
  const [statusSlot, setStatusSlot] = useState<Slot>(null);
  const [rightAction, setRightAction] = useState<ReactNode>(null);
  const toolbar = useRef<HTMLElement>(null);
  const exitRef = useRef(onExit);
  exitRef.current = onExit;
  const { muted } = useSyncExternalStore(subscribeSoundPreferences, getSoundPreferences) as { muted: boolean };
  const audible = soundEnabled ?? !muted;
  useEffect(() => {
    if (soundEnabled !== undefined && getSoundPreferences().muted === soundEnabled) {
      setSoundPreferences({ muted: !soundEnabled });
    }
  }, [soundEnabled]);

  const toggleSound = () => {
    setSoundPreferences({ muted: audible });
    onSoundToggle?.();
  };

  useEffect(() => {
    if (pathname === "/") { exitRef.current(); return; }
    if (playable !== pathname) navigate(playable, { replace: true });
    window.scrollTo(0, 0);
  }, [navigate, pathname, playable]);

  useEffect(() => {
    const header = toolbar.current;
    if (!header) return;
    const scene = header.parentElement;
    if (!scene) return;
    const measure = () => {
      // Block Out's authored board uses a viewport-pinned playfield below the chrome.
      const status = statusSlot?.querySelector(".game-status-blockout");
      const statusBottom = status && getComputedStyle(status).position !== "fixed" ? status.getBoundingClientRect().bottom : 0;
      const bottom = Math.max(header.getBoundingClientRect().bottom, statusBottom);
      scene.style.setProperty("--game-chrome-height", `${Math.ceil(bottom) + 8}px`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    if (statusSlot) observer.observe(statusSlot);
    measure();
    return () => observer.disconnect();
  }, [statusSlot]);

  const context = useMemo(() => ({ titleSlot, backSlot, actionSlot, statusSlot, setRightAction }), [titleSlot, backSlot, actionSlot, statusSlot]);
  const Engine = game?.component;
  const parent = pathname.startsWith("/doplnovacky/") ? "/doplnovacky" : undefined;

  return <LayoutContext.Provider value={context}>
    <section className={s.root} data-game-route={game?.route}>
      <header ref={toolbar} className={s.toolbar} aria-label="Ovládanie hry">
        <div className={s.navigation}>
          <FloatingButton label={exitLabel} icon={<Icon name="arrow" />} onClick={() => parent ? navigate(parent) : onExit()} />
          <div className={s.back} ref={setBackSlot} />
        </div>
        <FloatingBox className={s.titleBox}>
          <div className={s.title} ref={setTitleSlot}><Typography as="h1" variant="heading">{game?.title ?? "Hry"}</Typography></div>
        </FloatingBox>
        <div className={s.controls}>
          <FloatingButton label={audible ? "Vypnúť zvuk" : "Zapnúť zvuk"}
            icon={<Icon name={audible ? "volume" : "mute"} />} aria-pressed={audible} onClick={toggleSound} />
        </div>
        <div className={s.actions} ref={setActionSlot}>{rightAction}</div>
      </header>
      <div className={s.legacy}>
        <div className={s.status} ref={setStatusSlot} />
        {playable === "/predskolske-pismenka" ? <PreschoolLetters soundEnabled={audible} />
          : Engine ? <Engine key={playable} /> : pathname !== "/" && <p role="status">Táto hra nie je dostupná.</p>}
      </div>
    </section>
  </LayoutContext.Provider>;
}
