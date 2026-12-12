import type { HTMLAttributes } from "react";
type Props = HTMLAttributes<HTMLSpanElement> & { tone?: "violet" | "green" | "neutral" };
import { join } from "../join";
import s from "./Badge.module.scss";

export function Badge({ className, tone = "violet", ...props }: Props) {
  return <span {...props} className={join(s.root, s[tone], className)} />;
}
