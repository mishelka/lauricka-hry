import type { ReactNode } from "react";
import s from "./MainMenu.module.scss";

type Props = { left: ReactNode; center: ReactNode; right: ReactNode };

export function MainMenu({ left, center, right }: Props) {
  return <header className={s.root}>
    <div className={s.grid} data-layout="main-menu">
      <div className={s.left} data-zone="left">{left}</div>
      <div className={s.center} data-zone="center">{center}</div>
      <div className={s.right} data-zone="right">{right}</div>
    </div>
  </header>;
}
