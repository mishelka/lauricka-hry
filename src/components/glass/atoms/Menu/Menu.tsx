import type { ComponentPropsWithoutRef } from "react";
import { join } from "../join";
import s from "./Menu.module.scss";

type Props = Omit<ComponentPropsWithoutRef<"nav">, "aria-label"> & {
  label: string;
  variant?: "bar" | "stacked";
  width?: "content" | "fill";
};

export function Menu({ children, label, className, variant = "bar", width = "content", ...props }: Props) {
  return <nav {...props} aria-label={label} data-variant={variant} data-width={width}
    className={join(s.root, className)}><ul className={s.list}>{children}</ul></nav>;
}
