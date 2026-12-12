import type { MouseEventHandler, ReactNode } from "react";
type Props = { href: string; label: string; icon?: ReactNode; active?: boolean; onClick?: MouseEventHandler<HTMLAnchorElement>; previewState?: "hover" | "focus" };
import s from "./MenuItem.module.scss";

export function MenuItem({ href, label, icon, active, previewState, onClick }: Props) {
  return <li className={s.root}><a href={href} onClick={onClick} data-demo-state={previewState} className={s.link} aria-current={active ? "page" : undefined}>
    {icon && <span aria-hidden="true" className={s.icon}>{icon}</span>}<span className={s.label}>{label}</span>
  </a></li>;
}
