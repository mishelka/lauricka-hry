import type { ReactNode } from "react";
import { join } from "../../atoms/join";
import s from "./MainMenu.module.scss";

type Props = {
  left: ReactNode;
  center: ReactNode;
  right: ReactNode;
  variant?: "default" | "toolbar";
  compact?: boolean;
  forceMobile?: boolean;
  className?: string;
};

export function MainMenu({ left, center, right, variant = "default", compact = false, forceMobile = false, className }: Props) {
  return <header className={join(s.root, className)} data-variant={variant} data-compact={compact || undefined} data-mobile-layout={forceMobile || undefined}>
    <div className={s.grid} data-layout="main-menu">
      <div className={s.left} data-zone="left">{left}</div>
      <div className={s.center} data-zone="center">{center}</div>
      <div className={s.right} data-zone="right">{right}</div>
    </div>
  </header>;
}
