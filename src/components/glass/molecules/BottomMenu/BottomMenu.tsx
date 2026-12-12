import { Menu } from "../../atoms";
import { GameNavigation, type GameNavigationProps } from "../GameMainMenu/GameNavigation";
import s from "./BottomMenu.module.scss";

type Props = GameNavigationProps & { sticky?: boolean };

export function BottomMenu({ sticky = false, ...navigation }: Props) {
  return <div className={s.root} data-sticky={sticky || undefined}>
    <Menu className={s.menu} label="Spodné menu" width="fill" animateActive>
      <GameNavigation {...navigation} />
    </Menu>
  </div>;
}
