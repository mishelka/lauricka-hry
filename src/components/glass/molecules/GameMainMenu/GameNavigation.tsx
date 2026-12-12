import { Icon, MenuItem } from "../../atoms";

export const gamePages = [
  { id: "home", label: "Domov", icon: "home" },
  { id: "games", label: "Hry", icon: "game" },
  { id: "progress", label: "Pokroky", icon: "trophy" },
] as const;
const profilePage = { id: "profile", label: "Profil", icon: "user" } as const;
export type GamePage = typeof gamePages[number]["id"] | typeof profilePage.id;
export type GameNavigationProps = {
  current: GamePage;
  hrefs: Record<GamePage, string>;
  onNavigate?: (page: GamePage) => void;
};

export function GameNavigation({ current, hrefs, onNavigate, includeProfile = false }: GameNavigationProps & { includeProfile?: boolean }) {
  const links = includeProfile ? [...gamePages, profilePage] : gamePages;
  return <>{links.map(({ id, label, icon }) =>
    <MenuItem key={id} href={hrefs[id]} active={id === current} label={label} icon={<Icon name={icon} />}
      onClick={onNavigate ? event => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        onNavigate(id);
      } : undefined} />)}</>;
}
