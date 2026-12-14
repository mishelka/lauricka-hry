import type { ButtonHTMLAttributes, ReactNode } from "react";
type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & { label: string; icon: ReactNode; size?: "default" | "compact"; variant?: "glass" | "tinted" };
import { join } from "../join";
import s from "./FloatingButton.module.scss";

export function FloatingButton({ label, icon, type = "button", className, size = "default", variant = "glass", ...props }: Props) {
  return <button {...props} type={type} aria-label={label} data-size={size} data-variant={variant} className={join(s.root, className)}><span aria-hidden="true">{icon}</span></button>;
}
