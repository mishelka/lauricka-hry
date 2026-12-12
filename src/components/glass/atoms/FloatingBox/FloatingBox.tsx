import type { HTMLAttributes } from "react";
import { join } from "../join";
import s from "./FloatingBox.module.scss";

type Props = HTMLAttributes<HTMLDivElement> & { variant?: "frosted" | "solid" | "pill" };

export function FloatingBox({ className, variant = "frosted", ...props }: Props) {
  return <div {...props} className={join(s.root, className)} data-variant={variant} />;
}
