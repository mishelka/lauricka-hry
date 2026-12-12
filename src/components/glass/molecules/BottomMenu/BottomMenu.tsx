import { Menu } from "../../atoms";
import { GameNavigation, type GameNavigationProps } from "../GameMainMenu/GameNavigation";
import s from "./BottomMenu.module.scss";

type Props = GameNavigationProps & { sticky?: boolean; compact?: boolean };

export function BottomMenu({ sticky = false, compact = false, ...navigation }: Props) {
  return <div className={s.root} data-sticky={sticky || undefined} data-compact={compact || undefined}>
    <Menu className={s.menu} label="Spodné menu" width="fill" animateActive>
      <GameNavigation {...navigation} includeProfile />
    </Menu>
  </div>;
}
