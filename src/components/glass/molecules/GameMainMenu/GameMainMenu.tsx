import { FloatingButton, Icon, Menu } from "../../atoms";
import { MainMenu } from "../MainMenu";
import { GameNavigation, type GameNavigationProps } from "./GameNavigation";
import s from "./GameMainMenu.module.scss";

type Props = GameNavigationProps & {
  title?: string;
  profileHref?: string;
  playerName?: string;
  muted: boolean;
  onMutedChange: (muted: boolean) => void;
};

export function GameMainMenu({ title = "Lauričkine hry", profileHref, playerName, muted, onMutedChange, ...navigation }: Props) {
  return <MainMenu
    left={<a href={navigation.hrefs.home} className={s.brand} onClick={navigation.onNavigate ? event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      navigation.onNavigate?.("home");
    } : undefined}><Icon name="star" /><span>{title}</span></a>}
    center={<Menu label="Hlavné menu"><GameNavigation {...navigation} /></Menu>}
    right={<>
      <FloatingButton label="Stlmiť zvuk" icon={<Icon name={muted ? "mute" : "volume"} />}
        aria-pressed={muted} onClick={() => onMutedChange(!muted)} />
      {profileHref && <a className={s.profile} href={profileHref} aria-label={playerName ? `Profil: ${playerName}` : "Profil"}>
        <Icon name="user" />{playerName && <span>{playerName}</span>}
      </a>}
    </>}
  />;
}
