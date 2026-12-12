import type { ComponentPropsWithoutRef } from "react";
type Props = Omit<ComponentPropsWithoutRef<"nav">, "aria-label"> & { label: string; variant?: "bar" | "stacked" };
import { join } from "../join";
import s from "./Menu.module.scss";

export function Menu({ children, label, className, variant = "bar", ...props }: Props) {
  return <nav {...props} aria-label={label} data-variant={variant} className={join(s.root, className)}><ul className={s.list}>{children}</ul></nav>;
}
