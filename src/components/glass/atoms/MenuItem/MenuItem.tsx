import type { ReactNode } from "react";
type Props = { href: string; label: string; icon?: ReactNode; active?: boolean; previewState?: "hover" | "focus" };
import s from "./MenuItem.module.scss";

export function MenuItem({ href, label, icon, active, previewState }: Props) {
  return <li className={s.root}><a href={href} data-demo-state={previewState} className={s.link} aria-current={active ? "page" : undefined}>
    {icon && <span aria-hidden="true" className={s.icon}>{icon}</span>}<span className={s.label}>{label}</span>
  </a></li>;
}
