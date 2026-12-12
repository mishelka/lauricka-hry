import { Button, FloatingButton, Icon, Menu } from "../../atoms";
import { MainMenu } from "../MainMenu";
import { GameNavigation, type GameNavigationProps } from "./GameNavigation";
import { useCompactHeader } from "./useCompactHeader";
import s from "./GameMainMenu.module.scss";

type Props = GameNavigationProps & {
  title?: string;
  onGames: () => void;
  onProfile?: () => void;
  playerName?: string;
  playerProgressLabel?: string;
  onParentMode?: () => void;
  parentMode?: boolean;
  muted: boolean;
  onMutedChange: (muted: boolean) => void;
  sticky?: boolean;
};

export function GameMainMenu({
  title = "Čo si dnes zahráme?", onGames, onProfile, playerName, playerProgressLabel, onParentMode, parentMode = false,
  muted, onMutedChange, sticky = true, ...navigation
}: Props) {
  const { marker, compact } = useCompactHeader(sticky);
  const profileLabel = playerName ? `Profil: ${playerName}` : "Profil";

  return <>
    {sticky && <div ref={marker} className={s.marker} aria-hidden="true" />}
    <MainMenu variant="toolbar" compact={compact} className={sticky ? s.sticky : undefined}
      left={<>
        <FloatingButton className={s.mobileOnly} label="Hry" icon={<Icon name="game" />} onClick={onGames} />
        <a className={s.brand} href={navigation.hrefs.home} onClick={navigation.onNavigate ? event => {
          if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
          event.preventDefault();
          navigation.onNavigate?.("home");
        } : undefined}>
          <span className={s.brandMark}><Icon name="book" size="l" /><span><Icon name="star" size="s" /></span></span>
          <span>Lauričkine <small>hry</small></span>
        </a>
      </>}
      center={<>
        <p className={s.title}>{title}</p>
        <Menu label="Hlavná navigácia" className={s.tabletNavigation} animateActive><GameNavigation {...navigation} /></Menu>
      </>}
      right={<>
        {onProfile && <FloatingButton className={s.mobileOnly} label={profileLabel} icon={<Icon name="user" />} onClick={onProfile} />}
        <div className={s.tools}>
          {onParentMode && <FloatingButton className={s.parentButton} label="Rodičovský mód" icon={<Icon name="lock" />} aria-pressed={parentMode} onClick={onParentMode} />}
          <FloatingButton label="Stlmiť zvuk" icon={<Icon name={muted ? "mute" : "volume"} />}
            aria-pressed={muted} onClick={() => onMutedChange(!muted)} />
          {onProfile && <Button variant="quiet" className={s.profile} aria-label={profileLabel} onClick={onProfile}>
            <span className={s.avatar} aria-hidden="true">{playerName?.slice(0, 1).toLocaleUpperCase("sk") ?? <Icon name="user" />}</span>
            <span className={s.profileText}><b>{playerName ?? "Profil"}</b>{playerProgressLabel && <span>{playerProgressLabel}</span>}</span>
            <span className={s.profileChevron}><Icon name="chevron" size="s" /></span>
          </Button>}
        </div>
      </>} />
  </>;
}
