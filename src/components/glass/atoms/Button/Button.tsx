import type { ButtonHTMLAttributes, ReactNode } from "react";
import { join } from "../join";
import s from "./Button.module.scss";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet";
  icon?: ReactNode;
  iconPosition?: "start" | "end";
};

export function Button({ variant = "primary", type = "button", className, children, icon, iconPosition = "start", ...props }: Props) {
  const visual = icon ? <span className={s.icon} aria-hidden="true">{icon}</span> : null;
  return <button {...props} type={type} className={join(s.root, s[variant], icon ? s.withIcon : undefined, className)}>
    {iconPosition === "start" && visual}{children}{iconPosition === "end" && visual}
  </button>;
}
