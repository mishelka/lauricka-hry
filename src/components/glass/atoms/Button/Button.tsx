import type { ButtonHTMLAttributes } from "react";
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "quiet" };
import { join } from "../join";
import s from "./Button.module.scss";

export function Button({ variant = "primary", type = "button", className, ...props }: Props) {
  return <button {...props} type={type} className={join(s.root, s[variant], className)} />;
}
